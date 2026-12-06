import Link from "next/link";
import { CalendarDays, Calculator, CheckSquare, Share2, ShieldCheck, Sparkles, Table2 } from "lucide-react";
import { HeroDemo } from "@/components/landing/hero-demo";
import { ReminderBanner, ReminderCard } from "@/components/dashboard/reminder";

const FEATURES = [
  { icon: Sparkles, title: "Reads your calendar", body: "Upload the college calendar PDF. Holidays, exams, breaks and swapped Saturdays are picked up for you." },
  { icon: Table2, title: "Timetable to schedule", body: "Snap a photo of the timetable. Every lecture and lab, including your own batch, becomes a weekly schedule." },
  { icon: Calculator, title: "Exact bunk maths", body: "See how many classes you can skip, how many you must attend, and the best % you can still reach." },
  { icon: CalendarDays, title: "Bunk planner", body: "Pick a day off and see the effect on every subject before you take it." },
  { icon: CheckSquare, title: "One-tap tracking", body: "Mark present, absent or cancelled after class. Missed a few days? Go back and fill them in." },
  { icon: Share2, title: "Share with your class", body: "One person sets it up and exports a file. Classmates import it in seconds." },
  { icon: ShieldCheck, title: "No login", body: "Attendance data stays in your browser. Uploads are read once and not stored." },
];

const STEPS = [
  { title: "Upload the academic calendar", body: "PDF or photo. Check the dates it found and fix anything.", img: "https://picsum.photos/seed/bw-step1/800/500" },
  { title: "Upload your timetable", body: "Add your batch (e.g. B2) so only your labs are counted.", img: "https://picsum.photos/seed/bw-step2/800/500" },
  { title: "Enter today's numbers", body: "Copy attended / conducted from the college portal once. Then just tap after each class.", img: "https://picsum.photos/seed/bw-step3/800/500" },
];

const FAQS = [
  { q: "How is the safe-to-skip number calculated?", a: "It counts every class left in the semester from your timetable, removes holidays, exams and breaks, applies swapped days, and works out how many you can miss while ending at or above your target." },
  { q: "My college counts a lab as 2 classes.", a: "In Setup, set that slot to count as ×2 (or ×3). Every calculation uses the weight." },
  { q: "Is my data stored anywhere?", a: "Attendance and settings live in your browser's local storage. Uploaded files are sent once to be read and are not saved." },
  { q: "What if the AI reads something wrong?", a: "Everything it extracts appears in editable lists. Fix, add or delete entries before using the dashboard." },
  { q: "I switched phones. Can I move my data?", a: "Use Export on the setup page, then Import on the new device." },
];

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-4">
      <section id="home" className="grid scroll-mt-28 items-center gap-10 py-20 md:grid-cols-2">
        <div>
          <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs text-violet-300">
            No login · free · works with any college
          </span>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight md:text-5xl">
            Know exactly how many classes you can skip.
          </h1>
          <p className="mt-4 text-neutral-400">
            Upload your academic calendar and timetable. BunkWise counts every remaining class, holiday and exam
            and tells you where you stand, subject by subject.
          </p>
          <div className="mt-8 flex gap-3">
            <Link href="/setup" className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-200">
              Set up in 2 minutes
            </Link>
            <Link href="/#how" className="rounded-lg border border-white/10 px-4 py-2 text-sm hover:bg-white/5">
              How it works
            </Link>
          </div>
        </div>
        <HeroDemo />
      </section>

      <section id="features" className="scroll-mt-28 py-20">
        <h2 className="text-3xl font-semibold tracking-tight">Everything a 75% survivor needs</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-2xl border border-white/10 bg-neutral-900/50 p-5 transition-colors hover:border-violet-500/40">
              <Icon className="size-5 text-violet-400" />
              <h3 className="mt-3 font-medium">{title}</h3>
              <p className="mt-1 text-sm text-neutral-400">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="scroll-mt-28 py-20">
        <h2 className="text-3xl font-semibold tracking-tight">How it works</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.title} className="overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.img} alt="" className="aspect-[8/5] w-full object-cover opacity-80" />
              <div className="p-5">
                <span className="text-xs text-violet-400">Step {i + 1}</span>
                <h3 className="mt-1 font-medium">{s.title}</h3>
                <p className="mt-1 text-sm text-neutral-400">{s.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="faq" className="scroll-mt-28 py-20">
        <h2 className="text-3xl font-semibold tracking-tight">FAQ</h2>
        <div className="mt-8 divide-y divide-white/10 rounded-2xl border border-white/10">
          {FAQS.map((f) => (
            <details key={f.q} className="group p-5">
              <summary className="cursor-pointer list-none font-medium marker:hidden">
                {f.q}
                <span className="float-right text-neutral-500 transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-sm text-neutral-400">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t border-white/10 py-10 text-center text-sm text-neutral-500">
        BunkWise · built by students, for students
      </footer>
    </main>
  );
}