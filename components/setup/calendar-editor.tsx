"use client";
import { useState, type ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { useAttendance } from "@/lib/store";
import { DAYS, formatDate } from "@/lib/dates";
import { sortTerms } from "@/lib/terms";
import type { Weekday } from "@/lib/types";
import { Button, field } from "@/components/ui";
import { cn } from "@/lib/utils";

export function CalendarEditor() {
  const cal = useAttendance((s) => s.calendar);
  const subjects = useAttendance((s) => s.subjects);
  const patch = useAttendance((s) => s.patchCalendar);
  const addTerm = useAttendance((s) => s.addTerm);
  const updateTerm = useAttendance((s) => s.updateTerm);
  const removeTerm = useAttendance((s) => s.removeTerm);
  const [h, setH] = useState({ date: "", name: "" });
  const [r, setR] = useState({ from: "", to: "", name: "" });
  const [o, setO] = useState<{ date: string; followsDay: Weekday }>({ date: "", followsDay: 1 });

  return (
    <div className="grid min-w-0 gap-5 md:grid-cols-2">
      <Block title="Semesters" className="md:col-span-2"
        hint="First and last day of classes for each semester. A full-year calendar fills in all of them.">
        {sortTerms(cal.terms).map((t) => (
          <div key={t.id} className="flex flex-wrap items-center gap-2 rounded-lg px-1 py-1 hover:bg-white/5">
            <input value={t.name} onChange={(e) => updateTerm(t.id, { name: e.target.value })}
              className={cn(field, "min-w-0 flex-1")} aria-label="Semester name" />
            <input type="date" value={t.start} onChange={(e) => updateTerm(t.id, { start: e.target.value })}
              className={field} aria-label="First day of classes" />
            <span className="text-neutral-500">→</span>
            <input type="date" value={t.end} min={t.start} onChange={(e) => updateTerm(t.id, { end: e.target.value })}
              className={field} aria-label="Last day of classes" />
            <button aria-label={`Remove ${t.name}`} className="text-neutral-500 hover:text-red-400"
              onClick={() => {
                const has = subjects.some((s) => s.termId === t.id);
                if (!has || confirm(`Remove ${t.name} and its timetable and attendance?`)) removeTerm(t.id);
              }}>
              <X className="size-4" />
            </button>
          </div>
        ))}
        <Button variant="ghost" onClick={() => addTerm()}><Plus className="size-4" /> Add semester</Button>
      </Block>

      <Block title="Holidays">
        {cal.holidays.map((x, i) => (
          <Row key={x.date + i} left={formatDate(x.date)} right={x.name}
            onRemove={() => patch({ holidays: cal.holidays.filter((_, j) => j !== i) })} />
        ))}
        <form className="flex flex-wrap gap-2" onSubmit={(e) => {
          e.preventDefault();
          if (!h.date) return;
          patch({ holidays: [...cal.holidays, { date: h.date, name: h.name || "Holiday" }].sort((a, b) => a.date.localeCompare(b.date)) });
          setH({ date: "", name: "" });
        }}>
          <input type="date" value={h.date} onChange={(e) => setH({ ...h, date: e.target.value })} className={field} />
          <input value={h.name} onChange={(e) => setH({ ...h, name: e.target.value })} placeholder="Name" className={cn(field, "min-w-0 flex-1")} />
          <Button type="submit" variant="ghost" aria-label="Add holiday"><Plus className="size-4" /></Button>
        </form>
      </Block>

      <Block title="Exams, vacations & breaks">
        {cal.noClassRanges.map((x, i) => (
          <Row key={x.from + i} left={`${formatDate(x.from)} → ${formatDate(x.to)}`} right={x.name}
            onRemove={() => patch({ noClassRanges: cal.noClassRanges.filter((_, j) => j !== i) })} />
        ))}
        <form className="flex flex-wrap gap-2" onSubmit={(e) => {
          e.preventDefault();
          if (!r.from || !r.to) return;
          patch({ noClassRanges: [...cal.noClassRanges, { ...r, name: r.name || "No classes" }].sort((a, b) => a.from.localeCompare(b.from)) });
          setR({ from: "", to: "", name: "" });
        }}>
          <input type="date" value={r.from} onChange={(e) => setR({ ...r, from: e.target.value })} className={field} />
          <input type="date" value={r.to} min={r.from} onChange={(e) => setR({ ...r, to: e.target.value })} className={field} />
          <input value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} placeholder="e.g. Mid-sems" className={cn(field, "min-w-0 flex-1")} />
          <Button type="submit" variant="ghost" aria-label="Add break"><Plus className="size-4" /></Button>
        </form>
      </Block>

      <Block title="Swapped working days" hint="e.g. a Saturday that follows the Monday timetable" className="md:col-span-2">
        {cal.dayOverrides.map((x, i) => (
          <Row key={x.date + i} left={formatDate(x.date)} right={x.note || `Follows ${DAYS[x.followsDay]}`}
            onRemove={() => patch({ dayOverrides: cal.dayOverrides.filter((_, j) => j !== i) })} />
        ))}
        <form className="flex flex-wrap gap-2" onSubmit={(e) => {
          e.preventDefault();
          if (!o.date) return;
          patch({ dayOverrides: [...cal.dayOverrides, o].sort((a, b) => a.date.localeCompare(b.date)) });
          setO({ date: "", followsDay: 1 });
        }}>
          <input type="date" value={o.date} onChange={(e) => setO({ ...o, date: e.target.value })} className={field} />
          <select value={o.followsDay} onChange={(e) => setO({ ...o, followsDay: Number(e.target.value) as Weekday })} className={field}>
            {DAYS.map((d, i) => <option key={d} value={i}>follows {d}</option>)}
          </select>
          <Button type="submit" variant="ghost" aria-label="Add swapped day"><Plus className="size-4" /></Button>
        </form>
      </Block>
    </div>
  );
}

function Block({ title, hint, className, children }: { title: string; hint?: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("min-w-0 space-y-2 rounded-xl border border-white/5 bg-white/[0.02] p-4", className)}>
      <p className="text-sm font-medium">{title}</p>
      {hint && <p className="text-xs text-neutral-500">{hint}</p>}
      <div className="max-h-72 min-w-0 space-y-1 overflow-y-auto">{children}</div>
    </div>
  );
}

function Row({ left, right, onRemove }: { left: string; right: string; onRemove: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-sm hover:bg-white/5">
      <span className="shrink-0 text-neutral-400">{left}</span>
      <span className="truncate">{right}</span>
      <button onClick={onRemove} aria-label="Remove" className="text-neutral-500 hover:text-red-400">
        <X className="size-4" />
      </button>
    </div>
  );
}