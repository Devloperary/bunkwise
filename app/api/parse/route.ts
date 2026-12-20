import { NextResponse } from "next/server";

export const maxDuration = 60;

// ─── Config ────────────────────────────────────────────────────────────────
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.6-flash";
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const MAX_BYTES = 4 * 1024 * 1024; // Vercel caps request bodies at ~4.5 MB
const ALLOWED = ["application/pdf", "image/png", "image/jpeg", "image/webp"];

/** Blocks other websites from using this endpoint through a visitor's browser. */
function isSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** The browser-supplied type can be faked, so check the file's first bytes. */
function matchesType(b: Buffer, type: string) {
  switch (type) {
    case "application/pdf":
      return b.subarray(0, 1024).includes("%PDF-");
    case "image/png":
      return b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case "image/jpeg":
      return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case "image/webp":
      return b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP";
    default:
      return false;
  }
}

// ─── Basic per-IP rate limit (no login = public endpoint) ─────────────────
// TODO: The in-memory limiter isn't shared between server instances.
const hits = new Map<string, number[]>();
function rateLimited(ip: string, limit = 30, windowMs = 10 * 60_000) {
  const now = Date.now();
  if (hits.size > 5000) {
    for (const [key, times] of hits) {
      if (times.every((t) => now - t >= windowMs)) hits.delete(key);
    }
  }
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) return true;
  recent.push(now);
  hits.set(ip, recent);
  return false;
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
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: "Request not allowed." }, { status: 403 });
  }
  if (!API_KEY) {
    console.error("GEMINI_API_KEY is not set");
    return NextResponse.json({ error: "Uploads are unavailable right now." }, { status: 503 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "Too many uploads. Try again in a few minutes." }, { status: 429 });
  }

  // Reject oversized requests before reading them; 64 KB covers the form fields
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES + 64 * 1024) {
    return NextResponse.json({ error: "File is larger than 4 MB." }, { status: 413 });
  }

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Bad upload." }, { status: 400 });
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

  const bytes = Buffer.from(await file.arrayBuffer());
  if (!matchesType(bytes, file.type)) {
    return NextResponse.json({ error: "That file isn't a valid PDF, PNG, JPG or WebP." }, { status: 415 });
  }
  const data = bytes.toString("base64");
  const prompt =
    kind === "calendar"
      ? calendarPrompt(new Date().toISOString().slice(0, 10), note)
      : timetablePrompt(note);

  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
      signal: AbortSignal.timeout(55_000),
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            // File first, instructions after it
            parts: [{ inlineData: { mimeType: file.type, data } }, { text: prompt }],
          },
        ],
        generationConfig: {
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