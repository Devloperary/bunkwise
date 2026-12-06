import { NextResponse } from "next/server";

export const maxDuration = 60;

// ─── Config ────────────────────────────────────────────────────────────────
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.6-flash";
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const MAX_BYTES = 4 * 1024 * 1024; // Vercel caps request bodies at ~4.5 MB
const ALLOWED = ["application/pdf", "image/png", "image/jpeg", "image/webp"];

// ─── Basic per-IP rate limit (no login = public endpoint) ─────────────────
const hits = new Map<string, number[]>();
function rateLimited(ip: string, limit = 8, windowMs = 10 * 60_000) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > limit;
}

// ─── Shared schema pieces ─────────────────────────────────────────────────
const DATE = { type: "STRING", description: "Date as YYYY-MM-DD" };
const WEEKDAY = { type: "INTEGER", description: "0=Sunday, 1=Monday ... 6=Saturday" };

// ─── Calendar schema (supports a full academic year with many semesters) ──
const calendarSchema = {
  type: "OBJECT",
  properties: {
    terms: {
      type: "ARRAY",
      description: "Every semester/term in the calendar, in date order",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING", description: 'e.g. "Odd Semester 2026-27" or "Semester III"' },
          start: { ...DATE, description: "First day of classes for this term, YYYY-MM-DD" },
          end: { ...DATE, description: "Last instructional day before this term's end-semester exams, YYYY-MM-DD" },
        },
        required: ["name", "start", "end"],
      },
    },
    holidays: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { date: DATE, name: { type: "STRING" } },
        required: ["date", "name"],
      },
    },
    noClassRanges: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { from: DATE, to: DATE, name: { type: "STRING" } },
        required: ["from", "to", "name"],
      },
    },
    dayOverrides: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { date: DATE, followsDay: WEEKDAY, note: { type: "STRING" } },
        required: ["date", "followsDay"],
      },
    },
  },
  required: ["terms", "holidays", "noClassRanges", "dayOverrides"],
};

// ─── Timetable schema ─────────────────────────────────────────────────────
const timetableSchema = {
  type: "OBJECT",
  properties: {
    subjects: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { name: { type: "STRING" }, code: { type: "STRING" } },
        required: ["name"],
      },
    },
    slots: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          subject: { type: "STRING", description: "Must exactly match one of subjects[].name" },
          day: WEEKDAY,
          start: { type: "STRING", description: "24-hour HH:MM" },
          end: { type: "STRING", description: "24-hour HH:MM" },
          kind: { type: "STRING", enum: ["lecture", "lab", "tutorial"] },
        },
        required: ["subject", "day", "start", "end", "kind"],
      },
    },
  },
  required: ["subjects", "slots"],
};

// ─── Prompts ──────────────────────────────────────────────────────────────
const calendarPrompt = (today: string, note: string) => `Read this college academic calendar and return it as JSON.
Today's date is ${today}.
- terms: EVERY semester/term the calendar covers, in date order. If it covers a whole academic year, return each semester separately (e.g. odd semester Jul–Nov and even semester Jan–May). Do not merge them.
  start = first day of classes for that term; end = last instructional day before that term's end-semester exams.
- holidays: single days with no classes, across all terms (public or college holidays).
- noClassRanges: mid-sem and end-sem exams, the break between semesters (winter/summer vacation), fests, study leave, or any multi-day stretch without regular classes.
- dayOverrides: days that follow another weekday's timetable (e.g. "Saturday — Monday timetable"). followsDay: 0=Sunday ... 6=Saturday.
- Use YYYY-MM-DD. If a year is missing, infer it from the term (an academic year usually spans two calendar years).
- If the calendar covers several programmes or years of study, keep only what applies to the student below; if unclear, keep common entries.
Student note: ${note || "none"}`;

const timetablePrompt = (note: string) => `Read this weekly class timetable and return it as JSON.
- subjects: one entry per distinct course. Use the full course name when a legend maps codes to names; put the code in "code".
- slots: one entry per class. day: 0=Sunday ... 6=Saturday. Times in 24-hour HH:MM.
- A lab spanning consecutive periods is ONE slot covering the full time, kind "lab".
- Skip breaks, lunch, library and free periods.
- If classes are split by batch/section, keep only the student's batch from the note; if no note, keep all.
Student note: ${note || "none"}`;

// ─── Gemini response shape ────────────────────────────────────────────────
interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  error?: { message?: string };
}

// ─── Route handler ────────────────────────────────────────────────────────
export async function POST(req: Request) {
  if (!API_KEY) {
    return NextResponse.json({ error: "Server is missing GEMINI_API_KEY." }, { status: 500 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "Too many uploads. Try again in a few minutes." }, { status: 429 });
  }

  const form = await req.formData();
  const file = form.get("file");
  const kind = form.get("kind");
  const note = String(form.get("note") ?? "").slice(0, 300);

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
  }
  if (kind !== "calendar" && kind !== "timetable") {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "File is larger than 4 MB. Try a compressed PDF or a photo." }, { status: 413 });
  }
  if (!ALLOWED.includes(file.type)) {
    return NextResponse.json({ error: "Upload a PDF, PNG, JPG or WebP." }, { status: 415 });
  }

  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  const prompt =
    kind === "calendar"
      ? calendarPrompt(new Date().toISOString().slice(0, 10), note)
      : timetablePrompt(note);

  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            // File first, instructions after it
            parts: [{ inlineData: { mimeType: file.type, data } }, { text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
          responseSchema: kind === "calendar" ? calendarSchema : timetableSchema,
        },
      }),
    });

    const json = (await res.json()) as GeminiResponse;

    if (!res.ok) {
      console.error("Gemini error", res.status, json.error?.message);
      return NextResponse.json({ error: `AI service error (${res.status})` }, { status: 502 });
    }
    if (json.promptFeedback?.blockReason) {
      return NextResponse.json({ error: "The file was rejected by the AI service." }, { status: 422 });
    }

    const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    if (!text) {
      return NextResponse.json({ error: "Couldn't read that file. Try a clearer scan." }, { status: 422 });
    }

    return NextResponse.json({ data: JSON.parse(text) });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Couldn't read that file. Try again or enter details manually." },
      { status: 502 },
    );
  }
}