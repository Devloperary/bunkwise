"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useAttendance } from "@/lib/store";
import { useHydrated } from "@/lib/use-hydrated";
import { useTermView } from "@/lib/use-term-view";
import {
  computeStats,
  hasCalendar,
  remainingWeights,
  slotsOn,
  teachingDaysLeft,
  upcomingBreaks,
} from "@/lib/attendance";
import { addDays, formatDate, todayISO } from "@/lib/dates";
import { TARGET_STOPS } from "@/lib/slider-stops";
import { Card } from "@/components/ui";
import { PreviewSlider } from "@/components/preview-slider";
import { TermTabs } from "@/components/term-tabs";
import { TodayPanel } from "@/components/dashboard/today-panel";
import { SubjectCard } from "@/components/dashboard/subject-card";
import { BunkPlanner } from "@/components/dashboard/bunk-planner";
import { ReminderBanner, ReminderCard } from "@/components/dashboard/reminder";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const ready = useHydrated();
  const { term, cal, subjects, slots } = useTermView();
  const log = useAttendance((s) => s.log);
  const rawSubjects = useAttendance((s) => s.subjects);
  const [pastDate, setPastDate] = useState<string>();
  const target = useAttendance((s) => s.target);
  const setTarget = useAttendance((s) => s.setTarget);
  const today = ready ? todayISO() : "9999-12-31";

  const remaining = useMemo(
    () => remainingWeights(cal, slots, log, today),
    [cal, slots, log, today],
  );

  if (!ready)
    return (
      <main className="mx-auto max-w-5xl px-4 py-16 text-neutral-500">
        Loading…
      </main>
    );

  if (!term) {
    return (
      <main className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-semibold">Nothing to calculate yet</h1>
        <p className="mt-2 text-neutral-400">
          Upload your academic calendar and timetable first.
        </p>
        <Link
          href="/setup"
          className="mt-6 inline-block rounded-lg bg-white px-4 py-2 text-sm font-medium text-neutral-900"
        >
          Go to setup
        </Link>
      </main>
    );
  }

  const ready2 = hasCalendar(cal) && slots.length > 0;
  const notStarted = term.start && today < term.start;
  const ended = term.end && today > term.end;

  const totals = subjects.reduce(
    (t, s) => ({
      a: t.a + s.attended,
      c: t.c + s.conducted,
      r: t.r + (remaining[s.id] ?? 0),
    }),
    { a: 0, c: 0, r: 0 },
  );
  const overall = computeStats(totals.a, totals.c, totals.r, target);
  const ORDER = { danger: 0, lost: 1, warning: 2, safe: 3 } as const;
  const ranked = subjects
    .map((s) => ({ s, stats: computeStats(s.attended, s.conducted, remaining[s.id] ?? 0, target) }))
    .sort((a, b) => ORDER[a.stats.status] - ORDER[b.stats.status] || a.stats.pct - b.stats.pct);
  const breaks = upcomingBreaks(
    cal,
    today < cal.semesterStart ? cal.semesterStart : today,
  ).filter((b) => b.from <= cal.semesterEnd);

  const cutoffStart = cal.countedUpTo
    ? addDays(cal.countedUpTo, 1)
    : rawSubjects.filter((s) => s.termId === term.id).every((s) => s.attended === 0 && s.conducted === 0)
      ? cal.semesterStart
      : "";
  let pastCount = 0;
  let oldestPast = "";
  if (cutoffStart) {
    for (let d = cutoffStart; d < today; d = addDays(d, 1)) {
      const unmarked = slotsOn(cal, slots, d).filter((s) => !log[`${d}|${s.id}`]);
      if (unmarked.length && !oldestPast) oldestPast = d;
      pastCount += unmarked.length;
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-12">
      <TermTabs />
      <ReminderBanner />

      {notStarted && (
        <p className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2 text-sm text-sky-200">
          {term.name} starts {formatDate(term.start)}. Numbers below cover the
          whole semester ahead.
        </p>
      )}
      {ended && (
        <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-neutral-300">
          {term.name} ended on {formatDate(term.end)}. These are your final
          numbers.
        </p>
      )}

      {!ready2 ? (
        <Card className="text-center">
          <p className="font-medium">Finish setting up {term.name}</p>
          <p className="mt-1 text-sm text-neutral-400">
            It needs start and end dates and at least one class.
          </p>
          <Link
            href="/setup"
            className="mt-4 inline-block rounded-lg bg-white px-4 py-2 text-sm font-medium text-neutral-900"
          >
            Go to setup
          </Link>
        </Card>
      ) : (
        <>
          {pastCount > 0 && (
            <Card className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">{pastCount} past {pastCount === 1 ? "class" : "classes"} unmarked</p>
              <button
                className="rounded-lg border border-amber-500/30 px-3 py-1.5 text-sm text-amber-300 hover:bg-amber-500/10"
                onClick={() => setPastDate(oldestPast)}
              >
                Open oldest day
              </button>
            </Card>
          )}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <p className="text-sm text-neutral-400">Overall · {term.name}</p>
              <p
                className={cn(
                  "mt-1 font-mono text-4xl font-semibold",
                  overall.pct >= target ? "text-emerald-400" : "text-red-400",
                )}
              >
                {totals.c ? `${overall.pct.toFixed(1)}%` : "—"}
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                {totals.a}/{totals.c} classes attended
              </p>
            </Card>
            <Card>
              <p className="text-sm text-neutral-400">Semester left</p>
              <p className="mt-1 font-mono text-4xl font-semibold">
                {teachingDaysLeft(cal, slots, today)}
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                teaching days · ends {formatDate(cal.semesterEnd)}
              </p>
            </Card>
            <Card>
              <PreviewSlider
                value={target}
                onChange={setTarget}
                stops={TARGET_STOPS}
              />
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <TodayPanel key={`${term.id}-${pastDate ?? ""}`} initialDate={pastDate} />
            <BunkPlanner key={`bp-${term.id}`} remaining={remaining} />
          </div>

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ranked.map(({ s, stats }) => (
              <SubjectCard key={s.id} subject={s} target={target} stats={stats} />
            ))}
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <ReminderCard />
            {breaks.length > 0 && (
              <Card>
                <h2 className="mb-3 font-semibold">Coming up</h2>
                <ul className="space-y-1 text-sm">
                  {breaks.map((b, i) => (
                    <li key={b.from + i} className="flex justify-between">
                      <span>{b.name}</span>
                      <span className="text-neutral-400">
                        {b.from === b.to
                          ? formatDate(b.from)
                          : `${formatDate(b.from)} → ${formatDate(b.to)}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
        </>
      )}
    </main>
  );
}
