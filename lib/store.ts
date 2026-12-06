"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { derivePeriods } from "./terms";
import {
  DEFAULT_PERIODS, emptyCalendar, logKey,
  type AcademicCalendar, type LogMap, type MarkStatus, type ParsedCalendar, type ParsedTimetable,
  type Slot, type Subject, type Term, type Weekday,
} from "./types";

const uid = () => crypto.randomUUID();

export interface SetupFile {
  version: 2;
  calendar: AcademicCalendar;
  subjects: Omit<Subject, "attended" | "conducted">[];
  slots: Slot[];
}

interface State {
  calendar: AcademicCalendar;
  subjects: Subject[];
  slots: Slot[];
  log: LogMap;
  target: number;
  reminder: { enabled: boolean; time: string };
  setReminder: (p: Partial<{ enabled: boolean; time: string }>) => void;
  selectedTermId: string | null;

  setTarget: (n: number) => void;
  selectTerm: (id: string | null) => void;

  applyParsedCalendar: (p: ParsedCalendar) => void;
  patchCalendar: (p: Partial<Omit<AcademicCalendar, "terms">>) => void;
  addTerm: () => string;
  updateTerm: (id: string, patch: Partial<Omit<Term, "id">>) => void;
  removeTerm: (id: string) => void;

  importTimetable: (termId: string, t: ParsedTimetable) => void;
  addSubject: (termId: string, name: string) => string;
  updateSubject: (id: string, patch: Partial<Subject>) => void;
  removeSubject: (id: string) => void;

  addSlots: (slots: Omit<Slot, "id">[]) => void;
  updateSlot: (id: string, patch: Partial<Slot>) => void;
  removeSlot: (id: string) => void;
  copyDay: (termId: string, from: Weekday, to: Weekday) => void;
  clearDay: (termId: string, day: Weekday) => void;

  mark: (date: string, slot: Slot, status: MarkStatus | null) => void;
  exportSetup: () => SetupFile;
  importSetup: (f: SetupFile) => void;
  resetAll: () => void;
}

const delta = (st: MarkStatus | undefined, w: number): [number, number] =>
  st === "present" ? [w, w] : st === "absent" ? [0, w] : [0, 0];

const subjectIdsOf = (subjects: Subject[], termId: string) =>
  new Set(subjects.filter((x) => x.termId === termId).map((x) => x.id));

export const useAttendance = create<State>()(
  persist(
    (set, get) => ({
      calendar: emptyCalendar,
      subjects: [],
      slots: [],
      log: {},
      target: 75,
      selectedTermId: null,
      reminder: { enabled: false, time: "18:00" },
      setReminder: (p) => set((s) => ({ reminder: { ...s.reminder, ...p } })),
      setTarget: (target) => set({ target }),
      selectTerm: (selectedTermId) => set({ selectedTermId }),

      applyParsedCalendar: (p) =>
        set((s) => {
          const used = new Set<string>();
          const terms: Term[] = p.terms.map((t, i) => {
            const byName = s.calendar.terms.find((x) => !used.has(x.id) && x.name.toLowerCase() === t.name.toLowerCase());
            const byIndex = s.calendar.terms[i] && !used.has(s.calendar.terms[i].id) ? s.calendar.terms[i] : undefined;
            const match = byName ?? byIndex;
            if (match) {
              used.add(match.id);
              return { ...match, name: t.name, start: t.start, end: t.end };
            }
            return { id: uid(), name: t.name, start: t.start, end: t.end, periods: DEFAULT_PERIODS };
          });
          // Never silently drop a semester that already has classes in it
          const leftovers = s.calendar.terms.filter(
            (x) => !used.has(x.id) && s.subjects.some((sub) => sub.termId === x.id),
          );
          return {
            calendar: {
              terms: [...terms, ...leftovers].sort((a, b) => (a.start || "9999").localeCompare(b.start || "9999")),
              holidays: p.holidays,
              noClassRanges: p.noClassRanges,
              dayOverrides: p.dayOverrides,
            },
            selectedTermId: null,
          };
        }),

      patchCalendar: (p) => set((s) => ({ calendar: { ...s.calendar, ...p } })),

      addTerm: () => {
        const id = uid();
        set((s) => ({
          calendar: {
            ...s.calendar,
            terms: [...s.calendar.terms, { id, name: `Semester ${s.calendar.terms.length + 1}`, start: "", end: "", periods: DEFAULT_PERIODS }],
          },
          selectedTermId: id,
        }));
        return id;
      },
      updateTerm: (id, patch) =>
        set((s) => ({ calendar: { ...s.calendar, terms: s.calendar.terms.map((t) => (t.id === id ? { ...t, ...patch } : t)) } })),
      removeTerm: (id) =>
        set((s) => {
          const ids = subjectIdsOf(s.subjects, id);
          return {
            calendar: { ...s.calendar, terms: s.calendar.terms.filter((t) => t.id !== id) },
            subjects: s.subjects.filter((x) => x.termId !== id),
            slots: s.slots.filter((x) => !ids.has(x.subjectId)),
            selectedTermId: s.selectedTermId === id ? null : s.selectedTermId,
          };
        }),

      importTimetable: (termId, t) =>
        set((s) => {
          const mine = s.subjects.filter((x) => x.termId === termId);
          const oldIds = new Set(mine.map((x) => x.id));
          const byName = new Map(mine.map((x) => [x.name.toLowerCase(), x]));
          const idFor = (name: string, code?: string) => {
            const key = name.trim().toLowerCase();
            let sub = byName.get(key);
            if (!sub) {
              sub = { id: uid(), termId, name: name.trim(), code, attended: 0, conducted: 0 };
              byName.set(key, sub);
              mine.push(sub);
            }
            return sub.id;
          };
          t.subjects.forEach((x) => idFor(x.name, x.code));
          const newSlots: Slot[] = t.slots.map((x) => ({
            id: uid(), subjectId: idFor(x.subject), day: x.day, start: x.start, end: x.end, kind: x.kind, weight: 1,
          }));
          return {
            subjects: [...s.subjects.filter((x) => x.termId !== termId), ...mine],
            slots: [...s.slots.filter((x) => !oldIds.has(x.subjectId)), ...newSlots],
            calendar: {
              ...s.calendar,
              terms: s.calendar.terms.map((x) => (x.id === termId ? { ...x, periods: derivePeriods(newSlots) } : x)),
            },
          };
        }),

      addSubject: (termId, name) => {
        const id = uid();
        set((s) => ({ subjects: [...s.subjects, { id, termId, name, attended: 0, conducted: 0 }] }));
        return id;
      },
      updateSubject: (id, patch) =>
        set((s) => ({ subjects: s.subjects.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
      removeSubject: (id) =>
        set((s) => ({
          subjects: s.subjects.filter((x) => x.id !== id),
          slots: s.slots.filter((x) => x.subjectId !== id),
        })),

      addSlots: (slots) => set((s) => ({ slots: [...s.slots, ...slots.map((x) => ({ ...x, id: uid() }))] })),
      updateSlot: (id, patch) =>
        set((s) => ({ slots: s.slots.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
      removeSlot: (id) => set((s) => ({ slots: s.slots.filter((x) => x.id !== id) })),
      copyDay: (termId, from, to) =>
        set((s) => {
          const ids = subjectIdsOf(s.subjects, termId);
          const kept = s.slots.filter((x) => !(ids.has(x.subjectId) && x.day === to));
          const copies = s.slots
            .filter((x) => ids.has(x.subjectId) && x.day === from)
            .map((x) => ({ ...x, id: uid(), day: to }));
          return { slots: [...kept, ...copies] };
        }),
      clearDay: (termId, day) =>
        set((s) => {
          const ids = subjectIdsOf(s.subjects, termId);
          return { slots: s.slots.filter((x) => !(ids.has(x.subjectId) && x.day === day)) };
        }),

      mark: (date, slot, status) =>
        set((s) => {
          const key = logKey(date, slot.id);
          const [pa, pc] = delta(s.log[key], slot.weight);
          const [na, nc] = delta(status ?? undefined, slot.weight);
          const subjects = s.subjects.map((x) =>
            x.id === slot.subjectId
              ? { ...x, attended: Math.max(0, x.attended - pa + na), conducted: Math.max(0, x.conducted - pc + nc) }
              : x,
          );
          const log = { ...s.log };
          if (status) log[key] = status;
          else delete log[key];
          return { subjects, log };
        }),

      exportSetup: () => {
        const s = get();
        return {
          version: 2,
          calendar: s.calendar,
          subjects: s.subjects.map(({ id, termId, name, code }) => ({ id, termId, name, code })),
          slots: s.slots,
        };
      },
      importSetup: (f) =>
        set({
          calendar: f.calendar,
          subjects: f.subjects.map((x) => ({ ...x, attended: 0, conducted: 0 })),
          slots: f.slots,
          log: {},
          selectedTermId: null,
        }),
      resetAll: () =>
        set({ calendar: emptyCalendar, subjects: [], slots: [], log: {}, target: 75, selectedTermId: null }),
    }),
    {
      name: "bunkwise-v1",
      version: 2,
      // Move single-semester data from the first version into one term
      migrate: (persisted, version) => {
        const p = (persisted ?? {}) as Record<string, unknown>;
        if (version >= 2) return p as unknown as State;
        const old = (p.calendar ?? {}) as Partial<AcademicCalendar> & { semesterStart?: string; semesterEnd?: string };
        const subjects = (p.subjects as Omit<Subject, "termId">[] | undefined) ?? [];
        const slots = (p.slots as Slot[] | undefined) ?? [];
        const termId = uid();
        const hasData = Boolean(old.semesterStart || subjects.length);
        return {
          ...p,
          calendar: {
            terms: hasData
              ? [{ id: termId, name: "Current semester", start: old.semesterStart ?? "", end: old.semesterEnd ?? "", periods: derivePeriods(slots) }]
              : [],
            holidays: old.holidays ?? [],
            noClassRanges: old.noClassRanges ?? [],
            dayOverrides: old.dayOverrides ?? [],
          },
          subjects: subjects.map((x) => ({ ...x, termId })),
          slots,
          selectedTermId: null,
        } as unknown as State;
      },
    },
  ),
);