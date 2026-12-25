"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";

export interface RailRelease {
  id: string;
  version: string;
  date: string;
  /** "16 new", "8 kits" or "Fixes". */
  note: string;
}

/**
 * The right rail of What's new: every release on a timeline. Picking one unfolds it (an earlier release is a
 * <details>) and scrolls to it; the one in view is marked as the reader scrolls.
 */
export function ReleaseRail({ releases }: { releases: RailRelease[] }) {
  const [active, setActive] = useState(releases[0]?.id);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      let current = releases[0]?.id;
      // At the bottom of the page a release near the end may never reach the top: the lowest one that has come into
      // the upper half of the screen counts instead.
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const line = atEnd ? window.innerHeight / 2 : 200;
      for (const r of releases) {
        const top = document.getElementById(r.id)?.getBoundingClientRect().top ?? Infinity;
        if (top <= line) current = r.id;
      }
      setActive(current);
    };
    const on = () => (raf ||= requestAnimationFrame(update));
    update();
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      window.removeEventListener("scroll", on);
      cancelAnimationFrame(raf);
    };
  }, [releases]);

  const jump = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el instanceof HTMLDetailsElement) el.open = true;
    el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", `#${id}`);
    setActive(id);
  };

  return (
    <aside className="sticky top-22 hidden h-fit max-h-[calc(100dvh-7rem)] overflow-y-auto pb-6 xl:block">
      <nav aria-label="Releases">
        <p className="mb-3 text-[12px] font-medium text-foreground">Releases</p>
        <ol className="relative flex flex-col before:absolute before:top-2 before:bottom-2 before:left-[5px] before:w-px before:bg-border">
          {releases.map((r, i) => (
            <li key={r.id}>
              <a
                href={`#${r.id}`}
                aria-current={active === r.id ? "location" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  jump(r.id);
                }}
                className="group/rel relative flex gap-3 rounded-md py-1.5 pr-1 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "relative mt-[5px] size-[11px] flex-none rounded-full border-2 border-background transition-colors duration-(--su-dur-fast)",
                    i === 0 ? "bg-emerald-500" : "bg-muted-foreground/40 group-hover/rel:bg-muted-foreground",
                    active === r.id && i !== 0 && "bg-foreground",
                  )}
                />
                <span className="flex min-w-0 flex-col">
                  <span className={cn("font-mono text-[12.5px] text-muted-foreground transition-colors group-hover/rel:text-foreground", active === r.id && "font-medium text-foreground")}>{r.version}</span>
                  <span className="text-[11.5px] text-muted-foreground">
                    {r.date} · {r.note}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </aside>
  );
}
