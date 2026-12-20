import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...p }: ComponentProps<"div">) {
  return <div className={cn("rounded-2xl border border-white/10 bg-neutral-900/60 p-5", className)} {...p} />;
}

export function Button({
  className, variant = "primary", ...p
}: ComponentProps<"button"> & { variant?: "primary" | "ghost" | "danger" }) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50",
        variant === "primary" && "bg-violet-500 text-neutral-950 hover:bg-violet-400",
        variant === "ghost" && "border border-white/10 text-neutral-300 hover:bg-white/5",
        variant === "danger" && "text-red-400 hover:bg-red-500/10",
        className,
      )}
      {...p}
    />
  );
}

export const field =
  "rounded-lg border border-white/10 bg-neutral-950 px-2.5 py-1.5 text-sm outline-none focus:border-violet-500 [color-scheme:dark]";