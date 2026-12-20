"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import type { Stats } from "@/lib/attendance";
import type { Subject } from "@/lib/types";
import { Card } from "@/components/ui";
import { cn } from "@/lib/utils";

const TEXT = { safe: "text-emerald-400", warning: "text-amber-300", danger: "text-red-400", lost: "text-red-500" };
const BAR = { safe: "bg-emerald-400", warning: "bg-amber-300", danger: "bg-red-400", lost: "bg-red-500" };

export function SubjectCard({ subject, stats, target }: { subject: Subject; stats: Stats; target: number }) {
  const reduce = useReducedMotion();
  const plural = (n: number) => (n === 1 ? "class" : "classes");

  const advice =
    subject.conducted === 0 ? "No classes counted yet."
    : stats.remaining === 0 ? `No classes left. You finished at ${stats.pct.toFixed(1)}%.`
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
        <motion.div
          className={cn("h-full rounded-full", BAR[stats.status])}
          initial={reduce ? false : { width: 0 }}
          animate={{ width: `${Math.min(100, stats.pct)}%` }}
          transition={{ duration: reduce ? 0 : 0.6, ease: "easeOut" }}
        />
        <span className="absolute -top-1 h-4 w-0.5 bg-white/70" style={{ left: `${target}%` }} title={`Target ${target}%`} />
      </div>

      <p className="text-xs text-neutral-500">
        {subject.attended}/{subject.conducted} attended ·{" "}
        <Link className="underline hover:text-neutral-300" href="/setup">edit portal numbers</Link>
      </p>

      <p className="text-sm">{advice}</p>
      <p className="text-xs text-neutral-500">
        {stats.remaining} {plural(stats.remaining)} left · can skip {stats.canSkipTotal} of them · best possible {stats.maxPct.toFixed(1)}%
      </p>
    </Card>
  );
}