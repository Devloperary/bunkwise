"use client";
import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Trash2, X } from "lucide-react";
import { useAttendance } from "@/lib/store";
import { DAYS } from "@/lib/dates";
import type { Period, SlotKind, Weekday } from "@/lib/types";
import { Button, field } from "@/components/ui";
import { cn } from "@/lib/utils";

export interface SlotDraft {
  id?: string;
  subjectId: string; // "__new" = create a subject
  newSubject: string;
  days: Weekday[];
  start: string;
  end: string;
  kind: SlotKind;
  weight: number;
}

const WEEK: Weekday[] = [1, 2, 3, 4, 5, 6, 0];
const KINDS: SlotKind[] = ["lecture", "lab", "tutorial"];

export function SlotDialog({ termId, periods, draft: initial, onClose }: {
  termId: string; periods: Period[]; draft: SlotDraft; onClose: () => void;
}) {
  const allSubjects = useAttendance((s) => s.subjects);
  const addSubject = useAttendance((s) => s.addSubject);
  const addSlots = useAttendance((s) => s.addSlots);
  const updateSlot = useAttendance((s) => s.updateSlot);
  const removeSlot = useAttendance((s) => s.removeSlot);
  const subjects = useMemo(() => allSubjects.filter((s) => s.termId === termId), [allSubjects, termId]);
  const [d, setD] = useState(initial);
  const editing = Boolean(initial.id);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const times = useMemo(
    () => [...new Set([...periods.flatMap((p) => [p.start, p.end]), initial.start, initial.end])].sort(),
    [periods, initial.start, initial.end],
  );
  const startIdx = periods.findIndex((p) => p.start === d.start);
  const spans = [1, 2, 3].filter((n) => startIdx >= 0 && startIdx + n <= periods.length);
  const valid =
    d.start < d.end && d.days.length > 0 &&
    (d.subjectId === "__new" ? d.newSubject.trim().length > 0 : Boolean(d.subjectId));

  const save = () => {
    if (!valid) return;
    const subjectId = d.subjectId === "__new" ? addSubject(termId, d.newSubject.trim()) : d.subjectId;
    const base = { subjectId, start: d.start, end: d.end, kind: d.kind, weight: d.weight };
    if (initial.id) {
      const keep = d.days.includes(initial.days[0]) ? initial.days[0] : d.days[0];
      updateSlot(initial.id, { ...base, day: keep });
      addSlots(d.days.filter((x) => x !== keep).map((day) => ({ ...base, day })));
    } else {
      addSlots(d.days.map((day) => ({ ...base, day })));
    }
    onClose();
  };

  const toggleDay = (day: Weekday) =>
    setD({ ...d, days: d.days.includes(day) ? d.days.filter((x) => x !== day) : [...d.days, day] });

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <motion.form
        initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => { e.preventDefault(); save(); }}
        role="dialog" aria-modal="true" aria-label={editing ? "Edit class" : "Add class"}
        className="w-full max-w-md space-y-4 rounded-2xl border border-white/10 bg-neutral-900 p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">{editing ? "Edit class" : "Add class"}</h3>
          <button type="button" onClick={onClose} aria-label="Close"><X className="size-5 text-neutral-400" /></button>
        </div>

        <label className="block space-y-1 text-sm">
          <span className="text-neutral-400">Subject</span>
          <select value={d.subjectId} onChange={(e) => setD({ ...d, subjectId: e.target.value })} className={cn(field, "w-full")}>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            <option value="__new">+ New subject…</option>
          </select>
          {d.subjectId === "__new" && (
            <input autoFocus value={d.newSubject} onChange={(e) => setD({ ...d, newSubject: e.target.value })}
              placeholder="Subject name" className={cn(field, "mt-2 w-full")} />
          )}
        </label>

        <div className="space-y-1 text-sm">
          <span className="text-neutral-400">{editing ? "Days (pick more to copy it)" : "Days (pick several to repeat it)"}</span>
          <div className="flex flex-wrap gap-1">
            {WEEK.map((day) => (
              <button key={day} type="button" onClick={() => toggleDay(day)} aria-pressed={d.days.includes(day)}
                className={cn("rounded-lg px-2.5 py-1 text-xs",
                  d.days.includes(day) ? "bg-violet-500 text-neutral-950" : "border border-white/10 text-neutral-400 hover:bg-white/5")}>
                {DAYS[day]}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1 text-sm">
          <span className="text-neutral-400">Time</span>
          <div className="flex flex-wrap items-center gap-2">
            <select value={d.start} onChange={(e) => {
              const start = e.target.value;
              const next = times.find((t) => t > start);
              setD({ ...d, start, end: start >= d.end && next ? next : d.end });
            }} className={field} aria-label="Start">
              {times.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <span>–</span>
            <select value={d.end} onChange={(e) => setD({ ...d, end: e.target.value })} className={field} aria-label="End">
              {times.filter((t) => t > d.start).map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            {spans.map((n) => (
              <button key={n} type="button"
                onClick={() => setD({ ...d, end: periods[startIdx + n - 1].end, kind: n > 1 && d.kind === "lecture" ? "lab" : d.kind })}
                className={cn("rounded-md border px-2 py-1 text-xs",
                  d.end === periods[startIdx + n - 1].end ? "border-violet-400 text-violet-200" : "border-white/10 text-neutral-400 hover:bg-white/5")}>
                {n} period{n > 1 ? "s" : ""}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-6 text-sm">
          <div className="space-y-1">
            <span className="text-neutral-400">Type</span>
            <div className="flex gap-1">
              {KINDS.map((k) => (
                <button key={k} type="button" onClick={() => setD({ ...d, kind: k })}
                  className={cn("rounded-md px-2 py-1 text-xs capitalize",
                    d.kind === k ? "bg-white text-neutral-900" : "border border-white/10 text-neutral-400")}>
                  {k}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-neutral-400">Counts as</span>
            <div className="flex gap-1">
              {[1, 2, 3, 4].map((w) => (
                <button key={w} type="button" onClick={() => setD({ ...d, weight: w })}
                  className={cn("rounded-md px-2 py-1 text-xs",
                    d.weight === w ? "bg-white text-neutral-900" : "border border-white/10 text-neutral-400")}>
                  ×{w}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          {initial.id ? (
            <Button type="button" variant="danger" onClick={() => { removeSlot(initial.id!); onClose(); }}>
              <Trash2 className="size-4" /> Delete
            </Button>
          ) : <span />}
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={!valid}>Save</Button>
          </div>
        </div>
      </motion.form>
    </div>
  );
}