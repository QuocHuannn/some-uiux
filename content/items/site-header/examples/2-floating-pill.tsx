"use client";

import { useState } from "react";
import { SiteHeader, type NavEntry } from "@/components/ui/some-uiux/blocks/site/site-header";

export const title = "Floating pill";
export const flush = true;

const NAV: NavEntry[] = [
  { label: "Tour", href: "#/tour" },
  { label: "Pricing", href: "#/pricing" },
  { label: "Changelog", href: "#/changelog" },
];

const Mark = () => (
  <span className="flex items-center gap-2 text-[15px] font-semibold">
    <span className="grid size-6 place-items-center rounded-full bg-foreground text-background">
      <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M3 10.5c1.6-3 3.4-4.5 5-4.5s3.4 1.5 5 4.5" />
      </svg>
    </span>
    Tidewell
  </span>
);

const ROWS = [
  { day: "Mon", note: "Three focus blocks kept, one meeting moved to Thursday" },
  { day: "Tue", note: "Lunch protected; the late review folded into Wednesday's sync" },
  { day: "Wed", note: "Deep work until two, then the week's only call stack" },
  { day: "Thu", note: "Travel day: nothing scheduled before ten" },
  { day: "Fri", note: "Open afternoon, held for whatever the week left over" },
];

export default function FloatingPillExample() {
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  return (
    <div className="px-4 pt-[15px] pb-[17px]">
      <div ref={setRoot} className="relative h-[460px] overflow-auto rounded-xl border bg-background" onClickCapture={(e) => (e.target as Element).closest?.("a[href]") && e.preventDefault()}>
        <SiteHeader
          scrollRoot={root ?? undefined}
          variant="pill"
          brand={<Mark />}
          brandLabel="Tidewell"
          nav={NAV}
          currentHref="#/tour"
          theme={{ value: theme, onChange: setTheme }}
          cta={{ label: "Get the app", href: "#/get" }}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(60%_70%_at_50%_0%,color-mix(in_srgb,var(--primary)_9%,transparent),transparent)]" />
        <div className="relative px-6 pt-14 pb-16 sm:px-10">
          <p className="text-[12.5px] font-medium text-muted-foreground">Scroll this page to see the bar float</p>
          <h2 className="mt-2 max-w-[18ch] text-3xl font-semibold tracking-tight text-balance sm:text-4xl">A calmer week, planned before it starts.</h2>
          <p className="mt-3 max-w-[52ch] text-[14.5px] leading-relaxed text-muted-foreground">
            Tidewell reads your calendar on Sunday evening, guards the hours you work best in and moves the rest around them. You approve the plan once.
          </p>
          <ol className="mt-10 grid max-w-xl gap-2">
            {ROWS.map((r) => (
              <li key={r.day} className="flex items-baseline gap-4 rounded-xl border bg-card px-4 py-3">
                <span className="w-9 flex-none text-[12.5px] font-semibold text-muted-foreground">{r.day}</span>
                <span className="text-[13.5px]">{r.note}</span>
              </li>
            ))}
          </ol>
          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            {["Sunday plan", "Focus guard", "Gentle reshuffle"].map((t) => (
              <div key={t} className="h-28 rounded-xl border bg-card p-4 text-[13.5px] font-medium">
                {t}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
