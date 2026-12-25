"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { KitCardData } from "@/lib/kits";
import { ReleaseBody, type ReleaseGroupData } from "./release-body";

/**
 * An earlier release, folded. Its cards are only built once it is first opened (then kept, so closing and reopening
 * is instant): the page's HTML carries the summaries, not hundreds of folded cards. Opening the page at `#<id>`, or a
 * jump from the release list (which sets `open` on the element), unfolds it.
 */
export function LazyRelease({ id, version, summary, intro, kits, groups }: { id: string; version: string; summary: ReactNode; intro?: string; kits?: KitCardData[]; groups: ReleaseGroupData[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const fromHash = () => {
      if (location.hash === `#${id}` && ref.current) ref.current.open = true;
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [id]);

  return (
    <details ref={ref} id={id} onToggle={(e) => e.currentTarget.open && setSeen(true)} className="group scroll-mt-24 rounded-xl border bg-card">
      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 rounded-xl px-4 py-3.5 hover:bg-muted/40 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:py-4 [&::-webkit-details-marker]:hidden">
        {summary}
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-1.5 size-4 shrink-0 text-muted-foreground transition-transform duration-(--su-dur-fast) group-open:rotate-90 motion-reduce:transition-none">
          <path d="M6 4l4 4-4 4" />
        </svg>
      </summary>
      <div className="border-t px-4 py-5">{seen ? <ReleaseBody version={version} intro={intro} kits={kits} groups={groups} /> : <div className="h-24" aria-hidden="true" />}</div>
    </details>
  );
}
