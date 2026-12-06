"use client";
import { useState } from "react";
import { useAttendance } from "@/lib/store";
import type { Stats } from "@/lib/attendance";
import type { Subject } from "@/lib/types";
import { Button, Card, field } from "@/components/ui";
import { cn } from "@/lib/utils";

const TEXT = { safe: "text-emerald-400", warning: "text-amber-300", danger: "text-red-400", lost: "text-red-500" };
const BAR = { safe: "bg-emerald-400", warning: "bg-amber-300", danger: "bg-red-400", lost: "bg-red-500" };

export function SubjectCard({ subject, stats, target }: { subject: Subject; stats: Stats; target: number }) {
  const update = useAttendance((s) => s.updateSubject);
  const [editing, setEditing] = useState(false);
  const plural = (n: number) => (n === 1 ? "class" : "classes");

  const advice =
    subject.conducted === 0 ? "No classes counted yet."
    : stats.status === "lost" ? `Even attending everything, you'll finish at ${stats.maxPct.toFixed(1)}%.`
    : stats.needNow > 0 ? `Attend the next ${stats.needNow} ${plural(stats.needNow)} in a row to get back to ${target}%.`
    : stats.canSkipNow > 0 ? `You can skip the next ${stats.canSkipNow} ${plural(stats.canSkipNow)} and stay at ${target}%+.`
    : "You're right at the line. Don't skip the next one.";

  return (
    <Card className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-medium">{subject.name}</h3>
          {subject.code && <p className="text-xs text-neutral-500">{subject.code}</p>}
        </div>
        <span className={cn("font-mono text-2xl font-semibold", TEXT[stats.status])}>
          {subject.conducted ? `${stats.pct.toFixed(1)}%` : "—"}
        </span>
      </div>

      <div className="relative h-2 rounded-full bg-neutral-800">
        <div className={cn("h-full rounded-full", BAR[stats.status])} style={{ width: `${Math.min(100, stats.pct)}%` }} />
        <span className="absolute -top-1 h-4 w-0.5 bg-white/70" style={{ left: `${target}%` }} title={`Target ${target}%`} />
      </div>

      {editing ? (
        <div className="flex items-center gap-2 text-sm">
          <input type="number" min={0} value={subject.attended} aria-label="Attended"
            onChange={(e) => update(subject.id, { attended: Math.max(0, Number(e.target.value) || 0) })} className={cn(field, "w-20")} />
          <span>/</span>
          <input type="number" min={0} value={subject.conducted} aria-label="Conducted"
            onChange={(e) => update(subject.id, { conducted: Math.max(0, Number(e.target.value) || 0) })} className={cn(field, "w-20")} />
          <Button variant="ghost" onClick={() => setEditing(false)}>Done</Button>
        </div>
      ) : (
        <p className="text-xs text-neutral-500">
          {subject.attended}/{subject.conducted} attended ·{" "}
          <button className="underline hover:text-neutral-300" onClick={() => setEditing(true)}>edit</button>
        </p>
      )}

      <p className="text-sm">{advice}</p>
      <p className="text-xs text-neutral-500">
        {stats.remaining} {plural(stats.remaining)} left · can skip {stats.canSkipTotal} of them · best possible {stats.maxPct.toFixed(1)}%
      </p>
    </Card>
  );
}