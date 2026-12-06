"use client";
import {
  AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity,
} from "motion/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/utils";

export interface SliderStop { at: number; label: string; img: string }

interface Props {
  value: number;
  onChange: (v: number) => void;
  stops: SliderStop[];
  min?: number; max?: number; step?: number;
  label?: string; suffix?: string; className?: string;
}

export function PreviewSlider({
  value, onChange, stops, min = 50, max = 95, step = 5,
  label = "Target attendance", suffix = "%", className,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const gooId = "goo" + useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [focused, setFocused] = useState(false);
  const active = hover || dragging || focused;

  // Thumb position + swing driven by drag speed
  const x = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 600, damping: 45 });
  const velocity = useVelocity(sx);
  const swing = useSpring(useTransform(velocity, [-1200, 0, 1200], [22, 0, -22], { clamp: true }), {
    stiffness: 250, damping: 14,
  });

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => { x.set(((value - min) / (max - min)) * width); }, [value, min, max, width, x]);

  const fromClientX = (clientX: number) => {
    const r = trackRef.current?.getBoundingClientRect();
    if (!r) return value;
    const raw = min + ((clientX - r.left) / r.width) * (max - min);
    return Math.min(max, Math.max(min, min + Math.round((raw - min) / step) * step));
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    onChange(fromClientX(e.clientX));
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const v = fromClientX(e.clientX);
    if (v !== value) onChange(v);
  };
  const endDrag = () => setDragging(false);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step };
    if (e.key in moves) onChange(Math.min(max, Math.max(min, value + moves[e.key])));
    else if (e.key === "Home") onChange(min);
    else if (e.key === "End") onChange(max);
    else return;
    e.preventDefault();
  };

  const sorted = [...stops].sort((a, b) => a.at - b.at);
  const stop = sorted.filter((s) => s.at <= value).pop() ?? sorted[0];
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step);
  const bubble = { y: active ? -60 : 0, scale: active ? 1 : 0.25 };
  const spring = { type: "spring", stiffness: 380, damping: 22 } as const;
  const rotate = reduce ? 0 : swing;

  return (
    <div className={cn("select-none", className)}>
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-neutral-400">{label}</span>
        <span className="font-mono text-lg font-semibold tabular-nums">{value}{suffix}</span>
      </div>

      <svg className="absolute size-0" aria-hidden>
        <defs>
          <filter id={gooId}>
            <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" result="goo" />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <div
        ref={trackRef}
        role="slider" tabIndex={0} aria-label={label}
        aria-valuemin={min} aria-valuemax={max} aria-valuenow={value}
        aria-valuetext={`${value}${suffix}, ${stop?.label ?? ""}`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={endDrag} onPointerCancel={endDrag}
        onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        onKeyDown={onKeyDown}
        className="relative h-28 cursor-grab touch-none rounded-md outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 active:cursor-grabbing"
      >
        {/* track */}
        <div className="absolute inset-x-0 top-[93px] h-1.5 rounded-full bg-neutral-800" />
        <motion.div className="absolute left-0 top-[93px] h-1.5 rounded-full bg-violet-500" style={{ width: sx }} />
        <div className="pointer-events-none absolute inset-x-0 top-[104px] flex justify-between">
          {ticks.map((t) => (
            <span key={t} className={cn("h-2 w-px", t <= value ? "bg-violet-400" : "bg-neutral-700")} />
          ))}
        </div>

        {/* gooey layer: thumb + bubble blob */}
        <div className="pointer-events-none absolute inset-0" style={{ filter: `url(#${gooId})` }}>
          <motion.div className="absolute left-0 top-[84px]" style={{ x: sx }}>
            <div className="-ml-3 size-6 rounded-full bg-violet-500" />
          </motion.div>
          <motion.div className="absolute left-0 top-[68px]" style={{ x: sx }}>
            <motion.div
              className="-ml-7 size-14 rounded-full bg-violet-500"
              animate={bubble} transition={spring}
              style={{ rotate, transformOrigin: "50% 100%" }}
            />
          </motion.div>
        </div>

        {/* image inside the bubble */}
        <motion.div className="pointer-events-none absolute left-0 top-[68px]" style={{ x: sx }}>
          <motion.div
            className="relative -ml-7 size-14"
            animate={{ ...bubble, opacity: active ? 1 : 0 }} transition={spring}
            style={{ rotate, transformOrigin: "50% 100%" }}
          >
            <AnimatePresence initial={false}>
              {stop && (
                // eslint-disable-next-line @next/next/no-img-element
                <motion.img
                  key={stop.img} src={stop.img} alt="" draggable={false}
                  className="absolute inset-[3px] rounded-full object-cover"
                  style={{ width: "calc(100% - 6px)", height: "calc(100% - 6px)" }}
                  initial={{ opacity: 0, scale: 1.3 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                />
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>

        {/* white thumb dot */}
        <motion.div className="pointer-events-none absolute left-0 top-[90px]" style={{ x: sx }}>
          <div className="-ml-1.5 size-3 rounded-full bg-white" />
        </motion.div>
      </div>

      {/* rolling label */}
      <div className="relative h-6 overflow-hidden text-center text-sm">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={stop?.label}
            className="block font-medium text-violet-300"
            initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
          >
            {stop?.label}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}