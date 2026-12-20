import { addDays, DAYS, fromISO, todayISO } from "./dates";
import { logKey, type CalendarData, type LogMap, type Slot, type Subject, type Weekday } from "./types";
import { clamp } from "./utils";

export const hasCalendar = (cal: CalendarData) =>
  Boolean(cal.semesterStart && cal.semesterEnd && cal.semesterStart <= cal.semesterEnd);

export interface DayInfo { teaching: boolean; weekday: Weekday; note?: string }

export function dayInfo(cal: CalendarData, date: string): DayInfo {
  const weekday = fromISO(date).getDay() as Weekday;
  if (!hasCalendar(cal) || date < cal.semesterStart || date > cal.semesterEnd)
    return { teaching: false, weekday, note: "Outside the semester" };
  const holiday = cal.holidays.find((h) => h.date === date);
  if (holiday) return { teaching: false, weekday, note: holiday.name };
  const range = cal.noClassRanges.find((r) => date >= r.from && date <= r.to);
  if (range) return { teaching: false, weekday, note: range.name };
  const o = cal.dayOverrides.find((x) => x.date === date);
  if (o) return { teaching: true, weekday: o.followsDay, note: o.note || `Follows ${DAYS[o.followsDay]} timetable` };
  return { teaching: true, weekday };
}

export function slotsOn(cal: CalendarData, slots: Slot[], date: string) {
  const info = dayInfo(cal, date);
  if (!info.teaching) return [];
  return slots.filter((s) => s.day === info.weekday).sort((a, b) => a.start.localeCompare(b.start));
}

function eachDay(from: string, to: string, fn: (d: string) => void) {
  for (let d = from, i = 0; d <= to && i < 500; d = addDays(d, 1), i++) fn(d);
}

/** Unmarked class weight per subject from `from` until the last day of classes. */
export function remainingWeights(cal: CalendarData, slots: Slot[], log: LogMap, from = todayISO()) {
  const out: Record<string, number> = {};
  if (!hasCalendar(cal)) return out;
  const cutoffStart = cal.countedUpTo ? addDays(cal.countedUpTo, 1) : cal.semesterStart;
  const start = [from, cal.semesterStart, cutoffStart].sort().at(-1) ?? cal.semesterStart;
  eachDay(start, cal.semesterEnd, (d) => {
    for (const s of slotsOn(cal, slots, d))
      if (!log[logKey(d, s.id)]) out[s.subjectId] = (out[s.subjectId] ?? 0) + s.weight;
  });
  return out;
}

export function weightsOnDates(cal: CalendarData, slots: Slot[], log: LogMap, dates: string[]) {
  const out: Record<string, number> = {};
  for (const d of dates) {
    if (cal.countedUpTo && d <= cal.countedUpTo) continue;
    for (const s of slotsOn(cal, slots, d))
      if (!log[logKey(d, s.id)]) out[s.subjectId] = (out[s.subjectId] ?? 0) + s.weight;
  }
  return out;
}

export function teachingDaysLeft(cal: CalendarData, slots: Slot[], from = todayISO()) {
  let n = 0;
  if (!hasCalendar(cal)) return 0;
  const cutoffStart = cal.countedUpTo ? addDays(cal.countedUpTo, 1) : cal.semesterStart;
  const start = [from, cal.semesterStart, cutoffStart].sort().at(-1) ?? cal.semesterStart;
  eachDay(start, cal.semesterEnd, (d) => {
    if (slotsOn(cal, slots, d).length) n++;
  });
  return n;
}

export type Status = "safe" | "warning" | "danger" | "lost";
export interface Stats {
  pct: number; maxPct: number; remaining: number;
  canSkipNow: number; needNow: number; canSkipTotal: number; status: Status;
}

export function computeStats(attended: number, conducted: number, remaining: number, target: number): Stats {
  const t = Math.min(target, 99) / 100;
  const a = attended, c = conducted, R = remaining;
  const pct = c > 0 ? (a / c) * 100 : 100;
  const maxPct = c + R > 0 ? ((a + R) / (c + R)) * 100 : 100;
  const canSkipTotal = clamp(Math.floor(a + R - t * (c + R) + 1e-9), 0, R);
  const canSkipNow = pct >= target ? clamp(Math.floor((a - t * c) / t + 1e-9), 0, R) : 0;
  const needNow = pct >= target ? 0 : Math.max(0, Math.ceil((t * c - a) / (1 - t) - 1e-9));
  const status: Status =
    maxPct + 1e-9 < target ? "lost" : pct < target ? "danger" : pct < target + 5 ? "warning" : "safe";
  return { pct, maxPct, remaining: R, canSkipNow, needNow, canSkipTotal, status };
}

/** End-of-semester % if you skip `skip` classes and attend everything else. */
export const projectedPct = (a: number, c: number, R: number, skip: number) =>
  c + R > 0 ? ((a + R - skip) / (c + R)) * 100 : 100;

export function safeBunkDays(
  cal: CalendarData, slots: Slot[], log: LogMap, subjects: Subject[], target: number,
  from = todayISO(), lookahead = 21,
) {
  const out: { date: string; classes: number }[] = [];
  if (!hasCalendar(cal)) return out;
  const remaining = remainingWeights(cal, slots, log, from);
  const byId = new Map(subjects.map((s) => [s.id, s]));
  const cutoffStart = cal.countedUpTo ? addDays(cal.countedUpTo, 1) : cal.semesterStart;
  const effectiveFrom = [from, cutoffStart].sort().at(-1) ?? from;
  eachDay(effectiveFrom, addDays(effectiveFrom, lookahead), (d) => {
    if (d > cal.semesterEnd) return;
    const skip = weightsOnDates(cal, slots, log, [d]);
    const ids = Object.keys(skip);
    if (!ids.length) return;
    const ok = ids.every((id) => {
      const s = byId.get(id);
      return !s || projectedPct(s.attended, s.conducted, remaining[id] ?? 0, skip[id]) >= target;
    });
    if (ok) out.push({ date: d, classes: ids.reduce((n, id) => n + skip[id], 0) });
  });
  return out.slice(0, 8);
}

export function upcomingBreaks(cal: CalendarData, from = todayISO(), n = 5) {
  return [
    ...cal.holidays.map((h) => ({ from: h.date, to: h.date, name: h.name })),
    ...cal.noClassRanges,
  ]
    .filter((b) => b.to >= from)
    .sort((a, b) => a.from.localeCompare(b.from))
    .slice(0, n);
}

export function marksBySubject(log: LogMap, after = "") {
  const out: Record<string, [number, number]> = {};
  for (const [key, e] of Object.entries(log)) {
    if (key.slice(0, 10) <= after || e.status === "cancelled") continue;
    const t = (out[e.subjectId] ??= [0, 0]);
    if (e.status === "present") t[0] += e.weight;
    t[1] += e.weight;
  }
  return out;
}