"use client";
import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { useAttendance } from "@/lib/store";
import { addMinutes, DAYS } from "@/lib/dates";
import { SUBJECT_COLORS } from "@/lib/colors";
import { DEFAULT_PERIODS, type Period, type Slot, type Weekday } from "@/lib/types";
import { Button, field } from "@/components/ui";
import { cn } from "@/lib/utils";
import { SlotDialog, type SlotDraft } from "./slot-dialog";

interface Group { day: Weekday; row: number; end: number; slots: Slot[] }
const ALL_DAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 0];

export function TimetableGrid({ termId }: { termId: string }) {
  const terms = useAttendance((s) => s.calendar.terms);
  const allSubjects = useAttendance((s) => s.subjects);
  const allSlots = useAttendance((s) => s.slots);
  const addSubject = useAttendance((s) => s.addSubject);
  const removeSubject = useAttendance((s) => s.removeSubject);
  const updateTerm = useAttendance((s) => s.updateTerm);
  const copyDay = useAttendance((s) => s.copyDay);
  const clearDay = useAttendance((s) => s.clearDay);

  const term = terms.find((t) => t.id === termId);
  const subjects = useMemo(() => allSubjects.filter((s) => s.termId === termId), [allSubjects, termId]);
  const slots = useMemo(() => {
    const ids = new Set(subjects.map((s) => s.id));
    return allSlots.filter((s) => ids.has(s.subjectId));
  }, [allSlots, subjects]);

  const rawPeriods = term?.periods?.length ? term.periods : DEFAULT_PERIODS;
  const periods = useMemo(() => [...rawPeriods].sort((a, b) => a.start.localeCompare(b.start)), [rawPeriods]);
  const hasSunday = slots.some((s) => s.day === 0);
  const days = useMemo<Weekday[]>(() => (hasSunday ? ALL_DAYS : ALL_DAYS.slice(0, 6)), [hasSunday]);

  const [draft, setDraft] = useState<SlotDraft | null>(null);
  const [newSub, setNewSub] = useState("");

  const colorOf = (id: string) =>
    SUBJECT_COLORS[Math.max(0, subjects.findIndex((s) => s.id === id)) % SUBJECT_COLORS.length];
  const nameOf = (id: string) => subjects.find((s) => s.id === id)?.name ?? "?";

  // Place classes on the grid; overlapping ones (e.g. two batches) share a cell
  const { groups, covered, outside } = useMemo(() => {
    const groups: Group[] = [];
    const covered = new Set<string>();
    const outside: Slot[] = [];
    for (const day of days) {
      const placed = slots
        .filter((s) => s.day === day)
        .map((s) => {
          const rows = periods.map((p, i) => (p.start < s.end && p.end > s.start ? i : -1)).filter((i) => i >= 0);
          return { s, row: rows[0] ?? -1, end: (rows.at(-1) ?? -1) + 1 };
        });
      placed.filter((p) => p.row < 0).forEach((p) => outside.push(p.s));
      let cur: Group | null = null;
      for (const p of placed.filter((x) => x.row >= 0).sort((a, b) => a.row - b.row || a.s.start.localeCompare(b.s.start))) {
        if (cur && p.row < cur.end) {
          cur.slots.push(p.s);
          cur.end = Math.max(cur.end, p.end);
        } else {
          cur = { day, row: p.row, end: p.end, slots: [p.s] };
          groups.push(cur);
        }
      }
    }
    for (const g of groups) for (let r = g.row; r < g.end; r++) covered.add(`${g.day}-${r}`);
    return { groups, covered, outside };
  }, [slots, periods, days]);

  if (!term) return null;

  const openNew = (day: Weekday, i: number) =>
    setDraft({
      subjectId: subjects[0]?.id ?? "__new", newSubject: "", days: [day],
      start: periods[i].start, end: periods[i].end, kind: "lecture", weight: 1,
    });
  const openEdit = (s: Slot) =>
    setDraft({
      id: s.id, subjectId: s.subjectId, newSubject: "", days: [s.day],
      start: s.start, end: s.end, kind: s.kind, weight: s.weight,
    });

  const onDayAction = (d: Weekday, v: string) => {
    if (v === "clear") {
      if (confirm(`Remove all ${DAYS[d]} classes?`)) clearDay(termId, d);
    } else if (v.startsWith("copy:")) {
      const to = Number(v.slice(5)) as Weekday;
      const has = slots.some((s) => s.day === to);
      if (!has || confirm(`Replace ${DAYS[to]}'s classes with ${DAYS[d]}'s?`)) copyDay(termId, d, to);
    }
  };

  return (
    <div className="space-y-4">
      {/* Subjects */}
      <div className="flex flex-wrap items-center gap-2">
        {subjects.map((s) => (
          <span key={s.id} className={cn("flex items-center gap-1 rounded-full border px-3 py-1 text-xs", colorOf(s.id))}>
            {s.name}
            <button aria-label={`Remove ${s.name}`} className="opacity-60 hover:opacity-100"
              onClick={() => confirm(`Remove ${s.name} and all its classes?`) && removeSubject(s.id)}>
              <X className="size-3" />
            </button>
          </span>
        ))}
        <form className="flex gap-1" onSubmit={(e) => {
          e.preventDefault();
          if (!newSub.trim()) return;
          addSubject(termId, newSub.trim());
          setNewSub("");
        }}>
          <input value={newSub} onChange={(e) => setNewSub(e.target.value)} placeholder="Add subject" className={cn(field, "py-1 text-xs")} />
          <Button type="submit" variant="ghost" className="px-2 py-1" aria-label="Add subject"><Plus className="size-3.5" /></Button>
        </form>
      </div>

      <PeriodEditor periods={rawPeriods} onChange={(p) => updateTerm(termId, { periods: p })} />

      <p className="text-xs text-neutral-500">
        Click an empty cell to add a class, or click a class to edit it. Use the ⋯ menu on a day to copy it to another day.
      </p>

      {/* Grid */}
      <div className="overflow-x-auto pb-2">
        <div
          className="grid min-w-[720px] gap-1"
          style={{
            gridTemplateColumns: `64px repeat(${days.length}, minmax(0, 1fr))`,
            gridTemplateRows: `auto repeat(${periods.length}, minmax(56px, auto))`,
          }}
        >
          {days.map((d, ci) => (
            <div key={`h${d}`} style={{ gridColumn: ci + 2, gridRow: 1 }} className="flex items-center justify-between px-1 pb-1 text-sm font-medium">
              {DAYS[d]}
              <select aria-label={`${DAYS[d]} actions`} value="" onChange={(e) => onDayAction(d, e.target.value)}
                className="w-7 cursor-pointer appearance-none rounded bg-transparent text-center text-neutral-500 hover:bg-white/5 hover:text-white">
                <option value="">⋯</option>
                {ALL_DAYS.filter((x) => x !== d).map((x) => <option key={x} value={`copy:${x}`}>Copy to {DAYS[x]}</option>)}
                <option value="clear">Clear {DAYS[d]}</option>
              </select>
            </div>
          ))}

          {periods.map((p, i) => (
            <div key={`t${i}`} style={{ gridColumn: 1, gridRow: i + 2 }}
              className="flex flex-col justify-center pr-2 text-right font-mono text-[11px] text-neutral-500">
              <span>{p.start}</span><span>{p.end}</span>
            </div>
          ))}

          {days.map((d, ci) =>
            periods.map((p, i) =>
              covered.has(`${d}-${i}`) ? null : (
                <button key={`e${d}-${i}`} style={{ gridColumn: ci + 2, gridRow: i + 2 }} onClick={() => openNew(d, i)}
                  aria-label={`Add class on ${DAYS[d]} at ${p.start}`}
                  className="group grid place-items-center rounded-lg border border-dashed border-white/5 text-neutral-600 transition-colors hover:border-violet-400/50 hover:bg-violet-500/5 hover:text-violet-300">
                  <Plus className="size-4 opacity-0 transition-opacity group-hover:opacity-100" />
                </button>
              ),
            ),
          )}

          {groups.map((g) => (
            <div key={`g${g.day}-${g.row}`} className="flex gap-1"
              style={{ gridColumn: days.indexOf(g.day) + 2, gridRow: `${g.row + 2} / ${g.end + 2}` }}>
              {g.slots.map((s) => (
                <button key={s.id} onClick={() => openEdit(s)}
                  className={cn("flex min-w-0 flex-1 flex-col items-start rounded-lg border p-2 text-left text-xs transition hover:brightness-125", colorOf(s.subjectId))}>
                  <span className="line-clamp-2 font-medium">{nameOf(s.subjectId)}</span>
                  <span className="mt-auto pt-1 opacity-70">
                    {s.start}–{s.end}{s.kind !== "lecture" ? ` · ${s.kind}` : ""}{s.weight > 1 ? ` · ×${s.weight}` : ""}
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {outside.length > 0 && (
        <div className="space-y-1 text-sm">
          <p className="text-xs text-amber-300">These classes don&apos;t fit your periods. Edit them or add matching periods.</p>
          <div className="flex flex-wrap gap-2">
            {outside.map((s) => (
              <button key={s.id} onClick={() => openEdit(s)} className={cn("rounded-lg border px-2 py-1 text-xs", colorOf(s.subjectId))}>
                {DAYS[s.day]} {s.start}–{s.end} · {nameOf(s.subjectId)}
              </button>
            ))}
          </div>
        </div>
      )}

      {draft && <SlotDialog termId={termId} periods={periods} draft={draft} onClose={() => setDraft(null)} />}
    </div>
  );
}

function PeriodEditor({ periods, onChange }: { periods: Period[]; onChange: (p: Period[]) => void }) {
  const set = (i: number, patch: Partial<Period>) => onChange(periods.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <details className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
      <summary className="cursor-pointer text-sm font-medium">
        Periods ({periods.length}) <span className="text-xs font-normal text-neutral-500">· your college&apos;s bell timings</span>
      </summary>
      <div className="mt-3 flex flex-wrap gap-2">
        {periods.map((p, i) => (
          <div key={i} className="flex items-center gap-1 rounded-lg border border-white/10 p-1">
            <input type="time" value={p.start} onChange={(e) => set(i, { start: e.target.value })} className={cn(field, "px-1.5 py-1")} aria-label="Period start" />
            <span className="text-neutral-500">–</span>
            <input type="time" value={p.end} onChange={(e) => set(i, { end: e.target.value })} className={cn(field, "px-1.5 py-1")} aria-label="Period end" />
            <button aria-label="Remove period" onClick={() => onChange(periods.filter((_, j) => j !== i))} className="text-neutral-500 hover:text-red-400">
              <X className="size-4" />
            </button>
          </div>
        ))}
        <Button variant="ghost" onClick={() => {
          const start = [...periods].sort((a, b) => a.end.localeCompare(b.end)).at(-1)?.end ?? "09:00";
          onChange([...periods, { start, end: addMinutes(start, 60) }]);
        }}>
          <Plus className="size-4" /> Add period
        </Button>
      </div>
    </details>
  );
}