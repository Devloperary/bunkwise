"use client";
import { Plus } from "lucide-react";
import { useAttendance } from "@/lib/store";
import { useTermView } from "@/lib/use-term-view";
import { sortTerms } from "@/lib/terms";
import { formatDate, todayISO } from "@/lib/dates";
import { cn } from "@/lib/utils";

export function TermTabs({ allowAdd = false }: { allowAdd?: boolean }) {
  const terms = useAttendance((s) => s.calendar.terms);
  const selectTerm = useAttendance((s) => s.selectTerm);
  const addTerm = useAttendance((s) => s.addTerm);
  const { term } = useTermView();
  const today = todayISO();

  if (!terms.length && !allowAdd) return null;

  return (
    <div role="tablist" aria-label="Semesters" className="flex flex-wrap gap-2">
      {sortTerms(terms).map((t) => {
        const on = t.id === term?.id;
        const live = t.start && t.end && today >= t.start && today <= t.end;
        return (
          <button
            key={t.id} role="tab" aria-selected={on} onClick={() => selectTerm(t.id)}
            className={cn("rounded-xl border px-3 py-2 text-left text-sm transition-colors",
              on ? "border-violet-400/60 bg-violet-500/15" : "border-white/10 hover:bg-white/5")}
          >
            <span className="flex items-center gap-2 font-medium">
              {t.name}
              {live && <span className="rounded-full bg-emerald-500/20 px-1.5 text-[10px] text-emerald-300">Now</span>}
            </span>
            <span className="block text-xs text-neutral-500">
              {t.start && t.end ? `${formatDate(t.start)} – ${formatDate(t.end)}` : "Dates not set"}
            </span>
          </button>
        );
      })}
      {allowAdd && (
        <button onClick={() => addTerm()}
          className="flex items-center gap-1 rounded-xl border border-dashed border-white/15 px-3 py-2 text-sm text-neutral-400 hover:border-violet-400/50 hover:text-white">
          <Plus className="size-4" /> Add semester
        </button>
      )}
    </div>
  );
}