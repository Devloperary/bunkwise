"use client";
import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { useAttendance } from "@/lib/store";
import { projectedPct, safeBunkDays, weightsOnDates } from "@/lib/attendance";
import { formatDate, todayISO } from "@/lib/dates";
import { Button, Card, field } from "@/components/ui";
import { useTermView } from "@/lib/use-term-view";
import { cn } from "@/lib/utils";

export function BunkPlanner({ remaining }: { remaining: Record<string, number> }) {
  const { cal, slots, subjects } = useTermView();
  const log = useAttendance((s) => s.log);
  const target = useAttendance((s) => s.target);
  const today = todayISO();

  const [dates, setDates] = useState<string[]>([]);
  const [pick, setPick] = useState("");
  const add = (d: string) => d && !dates.includes(d) && setDates([...dates, d].sort());

  const skip = weightsOnDates(cal, slots, log, dates);
  const rows = subjects
    .filter((s) => skip[s.id])
    .map((s) => {
      const p = projectedPct(s.attended, s.conducted, remaining[s.id] ?? 0, skip[s.id]);
      return { s, n: skip[s.id], p, ok: p >= target };
    });
  const allOk = rows.every((r) => r.ok);
  const safeDays = useMemo(
    () => safeBunkDays(cal, slots, log, subjects, target, today),
    [cal, slots, log, subjects, target, today],
  );

  return (
    <Card className="space-y-4">
      <h2 className="font-semibold">Bunk planner</h2>

      <div className="flex gap-2">
        <input type="date" value={pick} min={today} max={cal.semesterEnd} onChange={(e) => setPick(e.target.value)} className={cn(field, "flex-1")} />
        <Button variant="ghost" onClick={() => { add(pick); setPick(""); }} disabled={!pick}><Plus className="size-4" /> Add day</Button>
      </div>

      {dates.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {dates.map((d) => (
            <span key={d} className="flex items-center gap-1 rounded-full bg-violet-500/15 px-3 py-1 text-xs text-violet-200">
              {formatDate(d)}
              <button aria-label="Remove day" onClick={() => setDates(dates.filter((x) => x !== d))}><X className="size-3" /></button>
            </span>
          ))}
        </div>
      )}

      {dates.length > 0 && (rows.length === 0 ? (
        <p className="text-sm text-neutral-500">No classes on those days. Go ahead.</p>
      ) : (
        <div className="space-y-2">
          <p className={cn("text-sm font-medium", allOk ? "text-emerald-400" : "text-red-400")}>
            {allOk ? "Safe. Every subject stays at target." : "Risky. Some subjects drop below target."}
          </p>
          <ul className="space-y-1 text-sm">
            {rows.map(({ s, n, p, ok }) => (
              <li key={s.id} className="flex justify-between rounded-lg bg-white/[0.03] px-3 py-1.5">
                <span>{s.name} <span className="text-neutral-500">(−{n})</span></span>
                <span className={cn("font-mono", ok ? "text-emerald-400" : "text-red-400")}>{p.toFixed(1)}% at sem end</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-neutral-500">Assumes you attend every other remaining class.</p>
        </div>
      ))}

      <div>
        <p className="mb-2 text-xs uppercase tracking-wide text-neutral-500">Days you can skip on their own (next 3 weeks)</p>
        {safeDays.length === 0 ? (
          <p className="text-sm text-neutral-500">None right now. Time to attend.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {safeDays.map((d) => (
              <button key={d.date} onClick={() => add(d.date)}
                className="rounded-full border border-emerald-500/30 px-3 py-1 text-xs text-emerald-300 hover:bg-emerald-500/10">
                {formatDate(d.date)} · {d.classes} {d.classes === 1 ? "class" : "classes"}
              </button>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}