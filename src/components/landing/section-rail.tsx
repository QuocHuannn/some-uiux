"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { FOCUS } from "./section";

/** The homepage's sections, in page order: the id of each <section> and the name the rail gives it. */
const SECTIONS = [
  { id: "wall", label: "Library" },
  { id: "templates", label: "Templates" },
  { id: "playground", label: "Playground" },
  { id: "details", label: "Details" },
  { id: "motion", label: "Motion & 3D" },
  { id: "theming", label: "Theming" },
  { id: "how", label: "How it works" },
  { id: "whats-new", label: "What’s new" },
  { id: "faq", label: "FAQ" },
];

/**
 * Where you are on a long page, from 1280px: a thin column of dots at the left edge, one per section, the current one
 * drawn long (and `aria-current`). Hovering the rail shows every section's name, focusing a dot shows its own; each is
 * a plain link to the section. The current section is the one crossing the middle of the screen; on the first screen
 * none is, and the rail stays out of sight (and out of the tab order) until the visitor scrolls into the page.
 * Reduced motion: no transitions.
 */
export function SectionRail() {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter((el): el is HTMLElement => Boolean(el));
    const crossing = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) crossing.add(e.target.id);
          else crossing.delete(e.target.id);
        }
        // Sections never overlap, so at most one crosses the band; between two, keep the last one.
        const now = SECTIONS.find((s) => crossing.has(s.id))?.id;
        if (now) setActive(now);
        else if (window.scrollY < window.innerHeight * 0.5) setActive(null);
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <nav
      aria-label="Sections of this page"
      className={cn(
        "group/rail fixed top-1/2 left-4 z-30 hidden -translate-y-1/2 transition-[opacity,visibility] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none min-[1280px]:block",
        active ? "visible opacity-100" : "invisible opacity-0",
      )}
    >
      {/* A frosted pill under the dots, so they stay legible over the full-bleed wall and pictures. */}
      <ul className="flex flex-col rounded-full bg-background/75 py-1 shadow-[0_0_0_1px_color-mix(in_oklab,var(--foreground)_8%,transparent),0_6px_20px_-10px_rgb(0_0_0/0.3)] backdrop-blur-md">
        {SECTIONS.map((s) => {
          const on = s.id === active;
          return (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                aria-current={on ? "location" : undefined}
                className={cn("group/dot relative flex h-7 w-7 items-center justify-center rounded-full", FOCUS)}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "w-1.5 rounded-full transition-[height,background-color] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
                    on ? "h-5 bg-[color:var(--su-accent,#7c6cff)]" : "h-1.5 bg-foreground/25 group-hover/dot:bg-foreground/60",
                  )}
                />
                <span
                  className={cn(
                    "pointer-events-none absolute left-full ml-1 rounded-md bg-background/85 px-2 py-0.5 text-[12.5px] font-medium whitespace-nowrap shadow-[0_0_0_1px_var(--border),0_4px_12px_-6px_rgb(0_0_0/0.2)] backdrop-blur-sm",
                    "-translate-x-1 opacity-0 transition-[opacity,translate] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                    "group-hover/rail:translate-x-0 group-hover/rail:opacity-100 group-focus-visible/dot:translate-x-0 group-focus-visible/dot:opacity-100",
                    on ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {s.label}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
