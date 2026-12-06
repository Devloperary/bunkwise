"use client";
import { useState } from "react";
import { PreviewSlider } from "@/components/preview-slider";
import { TARGET_STOPS } from "@/lib/slider-stops";
import { computeStats } from "@/lib/attendance";
import { cn } from "@/lib/utils";

const DEMO = [
  { name: "DBMS", attended: 34, conducted: 42, remaining: 18 },
  { name: "Operating Systems", attended: 27, conducted: 38, remaining: 20 },
  { name: "Networks Lab", attended: 10, conducted: 12, remaining: 8 },
];

export function HeroDemo() {
  const [target, setTarget] = useState(75);
  return (
    <div className="rounded-3xl border border-white/10 bg-neutral-900/70 p-6 shadow-2xl shadow-violet-500/10">
      <PreviewSlider value={target} onChange={setTarget} stops={TARGET_STOPS} />
      <ul className="mt-4 space-y-2">
        {DEMO.map((d) => {
          const s = computeStats(d.attended, d.conducted, d.remaining, target);
          return (
            <li key={d.name} className="flex items-center justify-between rounded-xl bg-white/[0.03] px-4 py-3">
              <div>
                <p className="text-sm font-medium">{d.name}</p>
                <p className="text-xs text-neutral-500">
                  {s.status === "lost" ? `Max reachable ${s.maxPct.toFixed(1)}%`
                    : s.needNow > 0 ? `Attend the next ${s.needNow}`
                    : `Skip ${s.canSkipNow} now · ${s.canSkipTotal} this sem`}
                </p>
              </div>
              <span className={cn("font-mono text-sm", s.pct >= target ? "text-emerald-400" : "text-red-400")}>
                {s.pct.toFixed(1)}%
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-center text-xs text-neutral-500">Hover or drag the slider — sample numbers</p>
    </div>
  );
}