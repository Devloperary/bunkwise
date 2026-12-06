"use client";
import { useMemo } from "react";
import { useAttendance } from "./store";
import { currentTerm, resolveCalendar } from "./terms";

/** The semester being viewed, with its calendar, subjects and classes. */
export function useTermView() {
  const calendar = useAttendance((s) => s.calendar);
  const allSubjects = useAttendance((s) => s.subjects);
  const allSlots = useAttendance((s) => s.slots);
  const selectedId = useAttendance((s) =>
    (s as typeof s & { selectedTermId?: string }).selectedTermId,
  );

  return useMemo(() => {
    const terms = (calendar as typeof calendar & { terms?: Parameters<typeof currentTerm>[0] }).terms ?? [];
    const term = terms.find((t) => t.id === selectedId) ?? currentTerm(terms);
    const subjects = term ? allSubjects.filter((s) => s.termId === term.id) : [];
    const ids = new Set(subjects.map((s) => s.id));
    const slots = allSlots.filter((s) => ids.has(s.subjectId));
    return { term, cal: resolveCalendar(calendar as unknown as Parameters<typeof resolveCalendar>[0], term), subjects, slots };
  }, [calendar, allSubjects, allSlots, selectedId]);
}