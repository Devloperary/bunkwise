import { todayISO } from "./dates";
import { DEFAULT_PERIODS, type AcademicCalendar, type CalendarData, type Period, type Term } from "./types";

export const sortTerms = (terms: Term[]) =>
  [...terms].sort((a, b) => (a.start || "9999").localeCompare(b.start || "9999"));

/** The semester running today, else the next one, else the latest. */
export function currentTerm(terms: Term[], today = todayISO()): Term | undefined {
  const dated = sortTerms(terms).filter((t) => t.start && t.end);
  return (
    dated.find((t) => today >= t.start && today <= t.end) ??
    dated.find((t) => t.start > today) ??
    dated.at(-1) ??
    terms[0]
  );
}

export function resolveCalendar(cal: AcademicCalendar, term?: Term): CalendarData {
  return {
    semesterStart: term?.start ?? "",
    semesterEnd: term?.end ?? "",
    countedUpTo: term?.countedUpTo,
    holidays: cal.holidays,
    noClassRanges: cal.noClassRanges,
    dayOverrides: cal.dayOverrides,
  };
}

/** Build bell-timing periods from imported classes (skips gaps like lunch). */
export function derivePeriods(slots: { start: string; end: string }[]): Period[] {
  if (!slots.length) return DEFAULT_PERIODS;
  const points = [...new Set(slots.flatMap((s) => [s.start, s.end]))].sort();
  const out: Period[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i], points[i + 1]];
    if (slots.some((s) => s.start < b && s.end > a)) out.push({ start: a, end: b });
  }
  return out.length ? out : DEFAULT_PERIODS;
}