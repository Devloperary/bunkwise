"use client";
import { useAttendance } from "@/lib/store";
import { useTermView } from "@/lib/use-term-view";
import { cn } from "@/lib/utils";
import { field } from "@/components/ui";

export function BaselineEditor() {
  const { subjects } = useTermView();
  const update = useAttendance((s) => s.updateSubject);
  const target = useAttendance((s) => s.target);
  if (!subjects.length) return <p className="text-sm text-neutral-500">Add this semester&apos;s timetable first.</p>;

  const num = (v: string) => Math.max(0, Math.floor(Number(v) || 0));

  return (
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
                <td><input type="number" min={0} value={s.attended} onChange={(e) => update(s.id, { attended: num(e.target.value) })} className={cn(field, "w-20")} /></td>
                <td><input type="number" min={0} value={s.conducted} onChange={(e) => update(s.id, { conducted: num(e.target.value) })} className={cn(field, "w-20")} /></td>
                <td className={cn("text-right font-mono", pct === null ? "text-neutral-600" : pct >= target ? "text-emerald-400" : "text-red-400")}>
                  {pct === null ? "—" : `${pct.toFixed(1)}%`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}