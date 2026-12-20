export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday
export type SlotKind = "lecture" | "lab" | "tutorial";
export type MarkStatus = "present" | "absent" | "cancelled";

export interface Period { start: string; end: string }
export interface Term { id: string; name: string; start: string; end: string; periods: Period[]; countedUpTo?: string }

export interface Subject { id: string; termId: string; name: string; code?: string; attended: number; conducted: number }
export interface Slot { id: string; subjectId: string; day: Weekday; start: string; end: string; kind: SlotKind; weight: number }

export interface Holiday { date: string; name: string }
export interface NoClassRange { from: string; to: string; name: string }
export interface DayOverride { date: string; followsDay: Weekday; note?: string }

/** What's stored: the whole academic year. */
export interface AcademicCalendar {
  terms: Term[];
  holidays: Holiday[];
  noClassRanges: NoClassRange[];
  dayOverrides: DayOverride[];
}

/** One semester's view of the calendar — what lib/attendance.ts works with. */
export interface CalendarData {
  semesterStart: string;
  semesterEnd: string;
  countedUpTo?: string;
  holidays: Holiday[];
  noClassRanges: NoClassRange[];
  dayOverrides: DayOverride[];
}

export interface ParsedCalendar extends Omit<AcademicCalendar, "terms"> {
  terms: { name: string; start: string; end: string }[];
}

export interface ParsedTimetable {
  subjects: { name: string; code?: string }[];
  slots: { subject: string; day: Weekday; start: string; end: string; kind: SlotKind }[];
}

export interface LogEntry { status: MarkStatus; weight: number; subjectId: string }
export type LogMap = Record<string, LogEntry>;
export const logKey = (date: string, slotId: string) => `${date}|${slotId}`;

export const emptyCalendar: AcademicCalendar = { terms: [], holidays: [], noClassRanges: [], dayOverrides: [] };

export const DEFAULT_PERIODS: Period[] = [
  { start: "09:00", end: "10:00" }, { start: "10:00", end: "11:00" }, { start: "11:00", end: "12:00" },
  { start: "12:00", end: "13:00" }, { start: "14:00", end: "15:00" }, { start: "15:00", end: "16:00" },
  { start: "16:00", end: "17:00" },
];