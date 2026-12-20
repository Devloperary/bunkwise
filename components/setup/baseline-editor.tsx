"use client";
import { useAttendance } from "@/lib/store";
import { useTermView } from "@/lib/use-term-view";
import { cn } from "@/lib/utils";
import { field } from "@/components/ui";

import { addDays, todayISO } from "@/lib/dates";

export function BaselineEditor() {
  const { term } = useTermView();
  const allSubjects = useAttendance((s) => s.subjects);
  const log = useAttendance((s) => s.log);
  const update = useAttendance((s) => s.updateSubject);
  const updateTerm = useAttendance((s) => s.updateTerm);
  const target = useAttendance((s) => s.target);
  const subjects = term ? allSubjects.filter((s) => s.termId === term.id) : [];
  if (!subjects.length) return <p className="text-sm text-neutral-500">Add this semester&apos;s timetable first.</p>;

  const num = (v: string) => Math.max(0, Math.floor(Number(v) || 0));
  const hasMarks = subjects.some((s) => Object.values(log).some((e) => e.subjectId === s.id));
  const setPortalNumber = (subjectId: string, patch: Partial<{ attended: number; conducted: number }>) => {
    if (!term?.countedUpTo && !hasMarks) {
      const yesterday = addDays(todayISO(), -1);
      const cutoff = term?.start && yesterday < term.start ? term.start : yesterday;
      updateTerm(term!.id, { countedUpTo: cutoff });
    }
    update(subjectId, patch);
  };

  return (
    <div className="space-y-3">
      {term && (
        <div className="space-y-1">
          <label className="text-sm text-neutral-400" htmlFor="portal-cutoff">Portal numbers are correct up to</label>
          <input id="portal-cutoff" type="date" max={todayISO()} min={term.start || undefined} value={term.countedUpTo ?? ""}
            onChange={(e) => updateTerm(term.id, { countedUpTo: e.target.value || undefined })}
            className={cn(field, "block")} />
          {term.countedUpTo && (
            <p className="text-xs text-amber-300">Re-enter every subject&apos;s numbers as of this date.</p>
          )}
        </div>
      )}
      <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-neutral-500">
          <tr><th className="py-2 font-normal">Subject</th><th className="font-normal">Attended</th><th className="font-normal">Conducted</th><th className="text-right font-normal">Now</th></tr>
        </thead>
        <tbody>
          {subjects.map((s) => {
            const pct = s.conducted ? (s.attended / s.conducted) * 100 : null;
            return (
              <tr key={s.id} className="border-t border-white/5">
                <td className="py-2 pr-3">{s.name}</td>
                <td><input type="number" min={0} value={s.attended} onChange={(e) => setPortalNumber(s.id, { attended: num(e.target.value) })} className={cn(field, "w-20")} /></td>
                <td><input type="number" min={0} value={s.conducted} onChange={(e) => setPortalNumber(s.id, { conducted: num(e.target.value) })} className={cn(field, "w-20")} /></td>
                <td className={cn("text-right font-mono", pct === null ? "text-neutral-600" : pct >= target ? "text-emerald-400" : "text-red-400")}>
                  {pct === null ? "—" : `${pct.toFixed(1)}%`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
    </div>
  );
}