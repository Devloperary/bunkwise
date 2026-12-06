import {
  DEFAULT_PERIODS,
  type AcademicCalendar, type ParsedCalendar, type ParsedTimetable, type Period, type SlotKind, type Weekday,
} from "./types";

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" ? (v as Obj) : {});
const arr = (v: unknown): Obj[] => (Array.isArray(v) ? v.map(obj) : []);
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isDay = (v: unknown): v is Weekday => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 6;
const time = (v: unknown) => {
  const m = str(v).match(/^(\d{1,2}):(\d{2})/);
  return m ? `${m[1].padStart(2, "0")}:${m[2]}` : "";
};
const KINDS: SlotKind[] = ["lecture", "lab", "tutorial"];

function lists(r: Obj) {
  return {
    holidays: arr(r.holidays)
      .filter((h) => isDate(h.date))
      .map((h) => ({ date: h.date as string, name: str(h.name) || "Holiday" }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    noClassRanges: arr(r.noClassRanges)
      .filter((x) => isDate(x.from) && isDate(x.to))
      .map((x) => ({ from: x.from as string, to: x.to as string, name: str(x.name) || "No classes" }))
      .sort((a, b) => a.from.localeCompare(b.from)),
    dayOverrides: arr(r.dayOverrides)
      .filter((x) => isDate(x.date) && isDay(x.followsDay))
      .map((x) => ({ date: x.date as string, followsDay: x.followsDay as Weekday, note: str(x.note) || undefined }))
      .sort((a, b) => a.date.localeCompare(b.date)),
  };
}

function toPeriods(v: unknown): Period[] {
  const ps = arr(v)
    .map((p) => ({ start: time(p.start), end: time(p.end) }))
    .filter((p) => p.start && p.end && p.start < p.end);
  return ps.length ? ps : DEFAULT_PERIODS;
}

/** From the AI: one or many semesters. */
export function normalizeCalendar(raw: unknown): ParsedCalendar {
  const r = obj(raw);
  let terms = arr(r.terms)
    .filter((t) => isDate(t.start) && isDate(t.end) && (t.start as string) <= (t.end as string))
    .map((t, i) => ({ name: str(t.name) || `Semester ${i + 1}`, start: t.start as string, end: t.end as string }))
    .sort((a, b) => a.start.localeCompare(b.start));
  if (!terms.length && isDate(r.semesterStart) && isDate(r.semesterEnd))
    terms = [{ name: "Semester", start: r.semesterStart, end: r.semesterEnd }];
  return { terms, ...lists(r) };
}

/** From an exported setup file. */
export function normalizeAcademic(raw: unknown): AcademicCalendar {
  const r = obj(raw);
  return {
    terms: arr(r.terms).map((t, i) => ({
      id: str(t.id) || crypto.randomUUID(),
      name: str(t.name) || `Semester ${i + 1}`,
      start: isDate(t.start) ? t.start : "",
      end: isDate(t.end) ? t.end : "",
      periods: toPeriods(t.periods),
    })),
    ...lists(r),
  };
}

export function normalizeTimetable(raw: unknown): ParsedTimetable {
  const r = obj(raw);
  return {
    subjects: arr(r.subjects)
      .filter((s) => str(s.name))
      .map((s) => ({ name: str(s.name), code: str(s.code) || undefined })),
    slots: arr(r.slots)
      .filter((s) => str(s.subject) && isDay(s.day) && time(s.start) && time(s.end))
      .map((s) => ({
        subject: str(s.subject),
        day: s.day as Weekday,
        start: time(s.start),
        end: time(s.end),
        kind: KINDS.includes(s.kind as SlotKind) ? (s.kind as SlotKind) : "lecture",
      })),
  };
}