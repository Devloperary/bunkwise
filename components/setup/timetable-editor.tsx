"use client";
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { useAttendance } from "@/lib/store";
import { DAYS } from "@/lib/dates";
import type { SlotKind, Weekday } from "@/lib/types";
import { Button, field } from "@/components/ui";
import { cn } from "@/lib/utils";

export function TimetableEditor() {
  const subjects = useAttendance((s) => s.subjects);
  const slots = useAttendance((s) => s.slots);
  const addSubject = useAttendance((s) => s.addSubject);
  const removeSubject = useAttendance((s) => s.removeSubject);
  const addSlot = useAttendance((s) => s.addSlot);
  const updateSlot = useAttendance((s) => s.updateSlot);
  const removeSlot = useAttendance((s) => s.removeSlot);

  const [newSub, setNewSub] = useState("");
  const [form, setForm] = useState({
    subjectId: "", day: 1 as Weekday, start: "09:00", end: "10:00", kind: "lecture" as SlotKind, weight: 1,
  });
  const nameOf = (id: string) => subjects.find((s) => s.id === id)?.name ?? "?";
  const days: Weekday[] = slots.some((s) => s.day === 0) ? [1, 2, 3, 4, 5, 6, 0] : [1, 2, 3, 4, 5, 6];

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="text-sm font-medium">Subjects</p>
        <div className="flex flex-wrap gap-2">
          {subjects.map((s) => (
            <span key={s.id} className="flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-sm">
              {s.name}
              <button aria-label={`Remove ${s.name}`} onClick={() => removeSubject(s.id)} className="text-neutral-500 hover:text-red-400">
                <X className="size-3.5" />
              </button>
            </span>
          ))}
          <form className="flex gap-2" onSubmit={(e) => {
            e.preventDefault();
            if (!newSub.trim()) return;
            addSubject(newSub.trim());
            setNewSub("");
          }}>
            <input value={newSub} onChange={(e) => setNewSub(e.target.value)} placeholder="Add subject" className={field} />
            <Button type="submit" variant="ghost" aria-label="Add subject"><Plus className="size-4" /></Button>
          </form>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {days.map((d) => {
          const list = slots.filter((s) => s.day === d).sort((a, b) => a.start.localeCompare(b.start));
          return (
            <div key={d} className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
              <p className="mb-2 text-sm font-medium">{DAYS[d]}</p>
              {list.length === 0 && <p className="text-xs text-neutral-600">No classes</p>}
              <ul className="space-y-1">
                {list.map((s) => (
                  <li key={s.id} className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm hover:bg-white/5">
                    <span className="w-24 shrink-0 font-mono text-xs text-neutral-500">{s.start}–{s.end}</span>
                    <span className="truncate">{nameOf(s.subjectId)}</span>
                    {s.kind !== "lecture" && <span className="rounded bg-violet-500/15 px-1.5 text-[10px] uppercase text-violet-300">{s.kind}</span>}
                    <select
                      aria-label="Counts as" value={s.weight}
                      onChange={(e) => updateSlot(s.id, { weight: Number(e.target.value) })}
                      className="ml-auto rounded bg-transparent text-xs text-neutral-400"
                    >
                      {[1, 2, 3, 4].map((w) => <option key={w} value={w}>×{w}</option>)}
                    </select>
                    <button aria-label="Remove class" onClick={() => removeSlot(s.id)} className="text-neutral-500 hover:text-red-400">
                      <X className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <form
        className="flex flex-wrap items-center gap-2 rounded-xl border border-white/5 bg-white/[0.02] p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.subjectId) return;
          addSlot(form);
        }}
      >
        <span className="text-sm text-neutral-400">Add class:</span>
        <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className={field}>
          <option value="">Subject…</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select value={form.day} onChange={(e) => setForm({ ...form, day: Number(e.target.value) as Weekday })} className={field}>
          {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
        </select>
        <input type="time" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} className={field} />
        <input type="time" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} className={field} />
        <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as SlotKind })} className={field}>
          <option value="lecture">Lecture</option>
          <option value="lab">Lab</option>
          <option value="tutorial">Tutorial</option>
        </select>
        <select value={form.weight} onChange={(e) => setForm({ ...form, weight: Number(e.target.value) })} className={cn(field, "w-20")}>
          {[1, 2, 3, 4].map((w) => <option key={w} value={w}>×{w}</option>)}
        </select>
        <Button type="submit" disabled={!form.subjectId}><Plus className="size-4" /> Add</Button>
      </form>
    </div>
  );
}