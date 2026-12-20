"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandMark } from "@/components/brand-mark";

const LINKS = [
  { label: "Home", href: "/#home", section: "home" },
  { label: "Features", href: "/#features", section: "features" },
  { label: "How it works", href: "/#how", section: "how" },
  { label: "FAQ", href: "/#faq", section: "faq" },
  { label: "Dashboard", href: "/dashboard" },
  { label: "Setup", href: "/setup" },
];

function useActiveSection(enabled: boolean) {
  const [active, setActive] = useState("home");
  useEffect(() => {
    if (!enabled) return;
    const els = LINKS.map((l) => (l.section ? document.getElementById(l.section) : null)).filter(
      (e): e is HTMLElement => e !== null,
    );
    const obs = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "-40% 0px -55% 0px", threshold: [0, 0.25, 0.5] },
    );
    els.forEach((e) => obs.observe(e));
    return () => obs.disconnect();
  }, [enabled]);
  return active;
}

export function NavbarUnderline() {
  const pathname = usePathname();
  const onHome = pathname === "/";
  const section = useActiveSection(onHome);
  const [open, setOpen] = useState(false);
  const isActive = (l: (typeof LINKS)[number]) => (onHome ? l.section === section : l.href === pathname);

  return (
    <header className="sticky top-4 z-50 mx-auto w-full max-w-5xl px-4">
      <nav className="flex items-center justify-between rounded-2xl border border-white/10 bg-neutral-900/80 px-4 py-3 backdrop-blur-md">
        <Link href="/" className="flex items-center gap-2 font-bold tracking-tight">
          <BrandMark className="size-8 shrink-0" />
          <span style={{ fontFamily: "var(--font-display)" }}>
            Bunk<span className="text-violet-300">Wise</span>
          </span>
        </Link>

        <ul className="hidden items-center gap-6 md:flex">
          {LINKS.map((l) => {
            const on = isActive(l);
            return (
              <li key={l.href}>
                <motion.div whileHover={{ y: -2 }} transition={{ type: "spring", stiffness: 400, damping: 20 }}>
                  <Link
                    href={l.href}
                    aria-current={on ? "page" : undefined}
                    className={cn("group relative block py-1 text-sm transition-colors",
                      on ? "text-white" : "text-neutral-400 hover:text-white")}
                  >
                    {l.label}
                    <span className={cn("absolute inset-x-0 -bottom-1 h-px transition-colors duration-300",
                      on ? "bg-white" : "bg-transparent group-hover:bg-neutral-600")} />
                  </Link>
                </motion.div>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-2">
          <Link href="/setup" className="hidden rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-neutral-900 hover:bg-neutral-200 md:block">
            Get started
          </Link>
          <button className="md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={open}>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="mt-2 flex flex-col gap-1 rounded-2xl border border-white/10 bg-neutral-900/95 p-3 backdrop-blur-md md:hidden"
          >
            {LINKS.map((l) => {
              const on = isActive(l);
              return (
                <li key={l.href}>
                  <Link href={l.href} onClick={() => setOpen(false)}
                    className={cn("relative inline-block px-2 py-2 text-sm", on ? "text-white" : "text-neutral-400")}>
                    {l.label}
                    <span className={cn("absolute inset-x-2 bottom-1 h-px", on ? "bg-white" : "bg-transparent")} />
                  </Link>
                </li>
              );
            })}
            <Link href="/setup" onClick={() => setOpen(false)}
              className="mt-1 rounded-lg bg-white px-3 py-2 text-center text-sm font-medium text-neutral-900">
              Get started
            </Link>
          </motion.ul>
        )}
      </AnimatePresence>
    </header>
  );
}