"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { useAttendance } from "@/lib/store";
import { useHydrated } from "@/lib/use-hydrated";
import { useTermView } from "@/lib/use-term-view";
import { normalizeCalendar, normalizeTimetable } from "@/lib/normalize";
import { TARGET_STOPS } from "@/lib/slider-stops";
import { Card } from "@/components/ui";
import { TermTabs } from "@/components/term-tabs";
import { FileDrop } from "@/components/setup/file-drop";
import { CalendarEditor } from "@/components/setup/calendar-editor";
import { TimetableGrid } from "@/components/setup/timetable-grid";
import { BaselineEditor } from "@/components/setup/baseline-editor";
import { ShareBar } from "@/components/setup/share-bar";
import { PreviewSlider } from "@/components/preview-slider";

export default function SetupPage() {
  const ready = useHydrated();
  const applyParsedCalendar = useAttendance((s) => s.applyParsedCalendar);
  const importTimetable = useAttendance((s) => s.importTimetable);
  const target = useAttendance((s) => s.target);
  const setTarget = useAttendance((s) => s.setTarget);
  const { term } = useTermView();

  if (!ready) return <main className="mx-auto max-w-5xl px-4 py-16 text-neutral-500">Loading…</main>;

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-16">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">Set up BunkWise</h1>
        <p className="text-neutral-400">
          Upload the academic calendar once for the whole year, then each semester&apos;s timetable when you get it.
          Everything saves automatically on this device.
        </p>
        <ShareBar />
      </header>

      <Step n={1} title="Academic calendar" desc="One semester or the whole year. Every semester, holiday, exam and swapped day is picked up.">
        <FileDrop kind="calendar" onParsed={(d) => applyParsedCalendar(normalizeCalendar(d))} />
        <CalendarEditor />
      </Step>

      <Step n={2} title="Timetable" desc="Pick a semester, then upload its timetable or build it on the grid.">
        <TermTabs allowAdd />
        {term ? (
          <>
            <p className="text-xs text-neutral-500">Uploading replaces {term.name}&apos;s timetable.</p>
            <FileDrop key={term.id} kind="timetable" onParsed={(d) => importTimetable(term.id, normalizeTimetable(d))} />
            <TimetableGrid termId={term.id} />
          </>
        ) : (
          <p className="text-sm text-neutral-500">Upload a calendar or add a semester first.</p>
        )}
      </Step>

      <Step n={3} title={`Where you stand${term ? ` in ${term.name}` : ""}`}
        desc="Copy attended / conducted from your college portal before marking today's classes. New semester? Leave 0 / 0.">
        <div className="max-w-md">
          <PreviewSlider value={target} onChange={setTarget} stops={TARGET_STOPS} />
        </div>
        <BaselineEditor />
      </Step>

      <div className="flex justify-end">
        <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-200">
          Open dashboard <ArrowRight className="size-4" />
        </Link>
      </div>
    </main>
  );
}

function Step({ n, title, desc, children }: { n: number; title: string; desc: string; children: ReactNode }) {
  return (
    <Card className="space-y-5">
      <div className="flex gap-3">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-violet-500 text-neutral-950 text-sm font-semibold">{n}</span>
        <div>
          <h2 className="font-semibold">{title}</h2>
          <p className="text-sm text-neutral-400">{desc}</p>
        </div>
      </div>
      {children}
    </Card>
  );
}