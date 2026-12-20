import { addDays, todayISO } from "./dates";
import { hasCalendar, slotsOn } from "./attendance";
import { logKey, type CalendarData, type LogMap, type Slot } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");
export const nowHHMM = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const unmarkedOn = (cal: CalendarData, slots: Slot[], log: LogMap, date = todayISO()) =>
  cal.countedUpTo && date <= cal.countedUpTo
    ? []
    : slotsOn(cal, slots, date).filter((s) => !log[logKey(date, s.id)]);

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/[,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
const fold = (line: string) => {
  if (line.length <= 74) return line;
  const parts: string[] = [];
  for (let i = 0; i < line.length; i += 74) parts.push((i ? " " : "") + line.slice(i, i + 74));
  return parts.join("\r\n");
};

/** One calendar alarm per remaining class day (holidays, exams and breaks skipped). */
export function buildReminderIcs(opts: {
  cal: CalendarData; slots: Slot[]; time: string; termName: string; url: string;
}) {
  const { cal, slots, time, termName, url } = opts;
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const hm = time.replace(":", "") + "00";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BunkWise//Attendance reminders//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${esc(`BunkWise - ${termName}`)}`,
  ];
  let count = 0;

  if (hasCalendar(cal)) {
    const today = todayISO();
    let d = today > cal.semesterStart ? today : cal.semesterStart;
    if (cal.countedUpTo && d <= cal.countedUpTo) d = addDays(cal.countedUpTo, 1);
    for (let i = 0; d <= cal.semesterEnd && i < 400; d = addDays(d, 1), i++) {
      const n = slotsOn(cal, slots, d).length;
      if (!n) continue;
      const day = d.replace(/-/g, "");
      lines.push(
        "BEGIN:VEVENT",
        `UID:bunkwise-${day}@bunkwise`, // same UID per day, so re-importing updates instead of duplicating
        `DTSTAMP:${stamp}`,
        `DTSTART:${day}T${hm}`, // floating time = the phone's local time
        "DURATION:PT10M",
        `SUMMARY:${esc(`Mark attendance - ${n} ${n === 1 ? "class" : "classes"} today`)}`,
        `DESCRIPTION:${esc(`Open BunkWise: ${url}`)}`,
        `URL:${url}`,
        "TRANSP:TRANSPARENT",
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        "DESCRIPTION:Mark today's attendance in BunkWise",
        "TRIGGER:PT0M",
        "END:VALARM",
        "END:VEVENT",
      );
      count++;
    }
  }
  lines.push("END:VCALENDAR");
  return { ics: lines.map(fold).join("\r\n"), count };
}