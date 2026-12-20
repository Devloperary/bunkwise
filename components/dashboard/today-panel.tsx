"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAttendance } from "@/lib/store";
import { useTermView } from "@/lib/use-term-view";
import { dayInfo, slotsOn } from "@/lib/attendance";
import { addDays, formatDate, todayISO } from "@/lib/dates";
import { logKey, type MarkStatus } from "@/lib/types";
import { Button, Card } from "@/components/ui";
import { cn } from "@/lib/utils";

const OPTIONS: { k: MarkStatus; label: string; on: string }[] = [
  { k: "present", label: "Present", on: "bg-emerald-500/20 text-emerald-300" },
  { k: "absent", label: "Absent", on: "bg-red-500/20 text-red-300" },
  { k: "cancelled", label: "Cancelled", on: "bg-neutral-500/20 text-neutral-200" },
];

export function TodayPanel({ initialDate }: { initialDate?: string } = {}) {
  const { cal, slots, subjects } = useTermView(); // selected semester only
  const log = useAttendance((s) => s.log);
  const mark = useAttendance((s) => s.mark);
  const today = todayISO();

  // Start on today, but stay inside this semester's dates
  const [date, setDate] = useState(() => {
    if (initialDate) return initialDate;
    if (cal.semesterEnd && today > cal.semesterEnd) return cal.semesterEnd;
    if (cal.semesterStart && today < cal.semesterStart) return cal.semesterStart;
    return today;
  });

  const info = dayInfo(cal, date);
  const list = slotsOn(cal, slots, date);
  const nameOf = (id: string) => subjects.find((s) => s.id === id)?.name ?? "?";
  const unmarked = list.filter((s) => !log[logKey(date, s.id)]);
  const isFuture = date > today;
  const blockedByCutoff = Boolean(cal.countedUpTo && date <= cal.countedUpTo);

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Classes</h2>
        <div className="flex items-center gap-1 text-sm">
          <button aria-label="Previous day" onClick={() => setDate(addDays(date, -1))} disabled={date <= cal.semesterStart}
            className="rounded p-1 hover:bg-white/5 disabled:opacity-30"><ChevronLeft className="size-4" /></button>
          <span className="w-28 text-center">{date === today ? "Today" : formatDate(date)}</span>
          <button aria-label="Next day" onClick={() => setDate(addDays(date, 1))}
            disabled={date >= today || date >= cal.semesterEnd}
            className="rounded p-1 hover:bg-white/5 disabled:opacity-30"><ChevronRight className="size-4" /></button>
        </div>
      </div>

      {info.note && <p className="text-xs text-amber-300">{info.note}</p>}
      {blockedByCutoff && (
        <p className="text-xs text-amber-300">Marking is disabled on or before the portal cutoff ({formatDate(cal.countedUpTo!)}).</p>
      )}

      {list.length === 0 ? (
        <p className="py-6 text-center text-sm text-neutral-500">No classes {date === today ? "today" : "on this day"}.</p>
      ) : (
        <>
          <ul className="space-y-2">
            {list.map((s) => {
              const st = log[logKey(date, s.id)];
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                  <div>
                    <p className="text-sm font-medium">{nameOf(s.subjectId)}</p>
                    <p className="text-xs text-neutral-500">
                      {s.start}–{s.end} · {s.kind}{s.weight > 1 ? ` · counts ×${s.weight}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    {OPTIONS.map((o) => (
                      <button key={o.k} disabled={isFuture || blockedByCutoff} onClick={() => mark(date, s, st?.status === o.k ? null : o.k)}
                        className={cn("rounded-md px-2 py-1 text-xs transition duration-150 active:scale-90 motion-reduce:active:scale-100 disabled:opacity-40",
                          st?.status === o.k ? o.on : "text-neutral-400 hover:bg-white/5")}>
                        {o.label}
                      </button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
          {unmarked.length > 0 && !isFuture && !blockedByCutoff && (
            <Button variant="ghost" className="w-full" onClick={() => unmarked.forEach((s) => mark(date, s, "present"))}>
              Mark remaining as present
            </Button>
          )}
        </>
      )}
    </Card>
  );
}