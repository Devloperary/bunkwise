"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAttendance } from "@/lib/store";
import { useTermView } from "@/lib/use-term-view";
import { nowHHMM, unmarkedOn } from "@/lib/reminder";
import { todayISO } from "@/lib/dates";

const KEY = "bunkwise-last-reminder";

export function ReminderWatcher() {
  const reminder = useAttendance((s) => s.reminder);
  const log = useAttendance((s) => s.log);
  const { cal, slots } = useTermView();
  const router = useRouter();

  useEffect(() => {
    if (!reminder.enabled || typeof Notification === "undefined") return;

    const check = () => {
      if (Notification.permission !== "granted" || nowHHMM() < reminder.time) return;
      const today = todayISO();
      try {
        if (localStorage.getItem(KEY) === today) return; // once per day
      } catch { /* storage blocked */ }
      const n = unmarkedOn(cal, slots, log, today).length;
      if (!n) return;
      try {
        const note = new Notification("Mark today's attendance", {
          body: `${n} ${n === 1 ? "class" : "classes"} still unmarked in BunkWise.`,
          tag: "bunkwise-daily",
        });
        note.onclick = () => {
          window.focus();
          router.push("/dashboard");
          note.close();
        };
        localStorage.setItem(KEY, today);
      } catch {
        // Some mobile browsers only allow notifications from a service worker; the banner still shows.
      }
    };

    check();
    const id = setInterval(check, 60_000);
    return () => clearInterval(id);
  }, [reminder.enabled, reminder.time, cal, slots, log, router]);

  return null;
}