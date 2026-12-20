"use client";
import { useRef, type ReactNode } from "react";
import { useInView } from "motion/react";

export function InView({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  return <div ref={ref} data-in={seen}>{children}</div>;
}
