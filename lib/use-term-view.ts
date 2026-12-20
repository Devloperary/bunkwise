"use client";
import { useMemo } from "react";
import { useAttendance } from "./store";
import { currentTerm, resolveCalendar } from "./terms";
import { marksBySubject } from "./attendance";
import { useHydrated } from "./use-hydrated";
import { todayISO } from "./dates";

/** The semester being viewed, with its calendar, subjects and classes. */
export function useTermView() {
  const ready = useHydrated();
  const calendar = useAttendance((s) => s.calendar);
  const allSubjects = useAttendance((s) => s.subjects);
  const allSlots = useAttendance((s) => s.slots);
  const selectedId = useAttendance((s) =>
    (s as typeof s & { selectedTermId?: string }).selectedTermId,
  );
  const log = useAttendance((s) => s.log);

  return useMemo(() => {
    const terms = (calendar as typeof calendar & { terms?: Parameters<typeof currentTerm>[0] }).terms ?? [];
    const term = terms.find((t) => t.id === selectedId) ?? currentTerm(terms, ready ? todayISO() : "9999-12-31");
    const subjectRows = term ? allSubjects.filter((s) => s.termId === term.id) : [];
    const cal = resolveCalendar(calendar as unknown as Parameters<typeof resolveCalendar>[0], term);
    const marks = marksBySubject(log, cal.countedUpTo ?? "");
    const subjects = subjectRows.map((s) => ({
      ...s,
      attended: s.attended + (marks[s.id]?.[0] ?? 0),
      conducted: s.conducted + (marks[s.id]?.[1] ?? 0),
    }));
    const ids = new Set(subjects.map((s) => s.id));
    const slots = allSlots.filter((s) => ids.has(s.subjectId));
    return { term, cal, subjects, slots };
  }, [calendar, allSubjects, allSlots, selectedId, log, ready]);
}