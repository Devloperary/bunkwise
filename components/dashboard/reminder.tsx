"use client";
import { useEffect, useState } from "react";
import { Bell, CalendarPlus } from "lucide-react";
import { useAttendance } from "@/lib/store";
import { useTermView } from "@/lib/use-term-view";
import { buildReminderIcs, nowHHMM, unmarkedOn } from "@/lib/reminder";
import { todayISO } from "@/lib/dates";
import { Button, Card, field } from "@/components/ui";
import { cn } from "@/lib/utils";

type Perm = NotificationPermission | "unsupported";

export function ReminderCard() {
  const reminder = useAttendance((s) => s.reminder);
  const setReminder = useAttendance((s) => s.setReminder);
  const { term, cal, slots } = useTermView();
  const [perm, setPerm] = useState<Perm>(() =>
    typeof Notification === "undefined" ? "unsupported" : Notification.permission,
  );
  const [msg, setMsg] = useState("");

  const toggle = async () => {
    if (reminder.enabled) return setReminder({ enabled: false });
    if (typeof Notification === "undefined") {
      setPerm("unsupported");
    } else {
      const permission = Notification.permission === "default"
        ? await Notification.requestPermission()
        : Notification.permission;
      setPerm(permission);
    }
    setReminder({ enabled: true });
  };

  const downloadIcs = () => {
    const { ics, count } = buildReminderIcs({
      cal, slots, time: reminder.time, termName: term?.name ?? "Semester",
      url: `${window.location.origin}/dashboard`,
    });
    if (!count) return setMsg("No class days left this semester.");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "bunkwise-reminders.ics";
    a.click();
    URL.revokeObjectURL(url);
    setMsg(`${count} reminders created. Open the file and add it to your calendar.`);
  };

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold"><Bell className="size-4 text-violet-400" /> Daily reminder</h2>
        <button
          role="switch" aria-checked={reminder.enabled} aria-label="Daily reminder" onClick={toggle}
          className={cn("relative h-6 w-11 rounded-full transition-colors", reminder.enabled ? "bg-violet-500" : "bg-neutral-700")}
        >
          <span className={cn("absolute top-0.5 size-5 rounded-full transition-all",
            reminder.enabled ? "left-[22px] bg-neutral-950" : "left-0.5 bg-white")} />
        </button>
      </div>

      <label className="flex items-center gap-3 text-sm">
        <span className="text-neutral-400">Remind me at</span>
        <input type="time" value={reminder.time} onChange={(e) => e.target.value && setReminder({ time: e.target.value })} className={field} />
        <span className="text-xs text-neutral-500">on class days</span>
      </label>

      <div className="space-y-2 rounded-xl border border-white/5 bg-white/[0.02] p-3">
        <p className="text-sm font-medium">Works even when BunkWise is closed</p>
        <p className="text-xs text-neutral-500">
          Adds one alarm per class day this semester to your phone&apos;s calendar. Holidays and exams are skipped.
          Re-download after changing the time or timetable.
        </p>
        <Button variant="ghost" onClick={downloadIcs}><CalendarPlus className="size-4" /> Add to my calendar</Button>
        {msg && <p className="text-xs text-emerald-400">{msg}</p>}
      </div>

      <p className="text-xs text-neutral-500">
        {perm === "granted" && reminder.enabled && "You'll also get a browser notification while BunkWise is open."}
        {perm === "denied" && "Browser notifications are blocked. Use the calendar option above."}
        {perm === "unsupported" && "This browser doesn't support notifications. Use the calendar option above."}
        {perm === "default" && "Turn the reminder on to also allow browser notifications."}
      </p>
    </Card>
  );
}

/** Shown on the dashboard after the reminder time if today's classes aren't marked. */
export function ReminderBanner() {
  const reminder = useAttendance((s) => s.reminder);
  const log = useAttendance((s) => s.log);
  const mark = useAttendance((s) => s.mark);
  const { cal, slots } = useTermView();
  const [now, setNow] = useState(nowHHMM);

  useEffect(() => {
    const id = setInterval(() => setNow(nowHHMM()), 60_000);
    return () => clearInterval(id);
  }, []);

  const today = todayISO();
  const pending = unmarkedOn(cal, slots, log, today);
  if (!reminder.enabled || now < reminder.time || pending.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
      <span>
        <Bell className="mr-2 inline size-4" />
        {pending.length} {pending.length === 1 ? "class" : "classes"} from today still unmarked.
      </span>
      <Button variant="ghost" onClick={() => pending.forEach((s) => mark(today, s, "present"))}>
        Mark all present
      </Button>
    </div>
  );
}