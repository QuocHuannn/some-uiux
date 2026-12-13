"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { DisplayHeading } from "@/components/ui/some-uiux/blocks/marketing/display-heading";
import { cn } from "@/lib/some-uiux/utils";

/**
 * How an item's preview is shown in context (the docs card's stage toggle, and the /preview frame's `?stage=`):
 *   behind: a background drawn behind a sample hero (its own demo copy hidden, the drawing stretched to the hero);
 *   beside: an illustration next to a sample hero's copy;
 *   page:   a hero section at the top of a sample page, under a site header and above the next section.
 */
export type HeroStageKind = "behind" | "beside" | "page";

export const HERO_STAGE_LABEL: Record<HeroStageKind, string> = { behind: "Behind a hero", beside: "Beside a hero", page: "In a page" };

export const isHeroStage = (v: unknown): v is HeroStageKind => v === "behind" || v === "beside" || v === "page";

/** Neutral sample copy: it says what it is, so nobody mistakes it for a product claim. */
const COPY = {
  behind: { title: "Your headline, over this background", lead: "Sample copy in the current theme, to check contrast and motion behind real text." },
  beside: { title: "Your headline, beside this illustration", lead: "Sample copy in the current theme, to judge scale and balance next to real text." },
};

/**
 * The sample hero's height: most of the window, inside a hero's usual range. In full screen the card sets --su-demo-h
 * (the room left for the demo), so the stage fills it; inside the /preview frame, whose height follows its content, a
 * fixed height keeps the frame from sizing itself in a loop.
 */
const HEIGHT = { inline: "min-h-[var(--su-demo-h,clamp(440px,64vh,620px))]", framed: "min-h-[max(560px,100dvh)]" };

/** A sample site header: a mark, three nav words and a button. Decorative, never focusable (its parent is inert). */
function SampleNav({ className }: { className?: string }) {
  return (
    <div className={cn("flex h-14 shrink-0 items-center justify-between gap-4 px-5 @2xl:px-8", className)}>
      <span className="flex items-center gap-2 text-[13.5px] font-semibold tracking-tight">
        <span className="size-5 rounded-[6px] bg-foreground" />
        Your product
      </span>
      <span className="hidden items-center gap-6 text-[13px] text-muted-foreground @2xl:flex">
        <span>Product</span>
        <span>Docs</span>
        <span>Pricing</span>
      </span>
      <Button size="sm" variant="secondary">
        Sign in
      </Button>
    </div>
  );
}

/** The sample hero's copy: a display heading, one line and two buttons from the kit. */
function SampleCopy({ kind, align }: { kind: "behind" | "beside"; align: "center" | "start" }) {
  const { title, lead } = COPY[kind];
  return (
    <div className={cn("flex max-w-[40rem] flex-col gap-4", align === "center" ? "items-center text-center" : "items-start text-left")}>
      <DisplayHeading as="p" size="md" className="max-w-[16ch] text-[34px] sm:text-[40px] lg:text-[52px]">
        {title}
      </DisplayHeading>
      <p className="max-w-[44ch] text-[15px] leading-relaxed text-pretty text-muted-foreground">{lead}</p>
      <div className="mt-1 flex flex-wrap gap-2">
        <Button>Get started</Button>
        <Button variant="secondary">Learn more</Button>
      </div>
    </div>
  );
}

/**
 * The demo, staged in context in the current theme. The sample parts are inert (no focus, no clicks, out of the
 * accessibility tree) and let the pointer through, so a background that follows the pointer still does; the demo
 * itself stays live.
 */
export function HeroStage({ kind, framed = false, children }: { kind: HeroStageKind; framed?: boolean; children: ReactNode }) {
  const layer = useRef<HTMLDivElement>(null);
  // "behind" needs a background shell (data-su-bg, the kit's BackgroundFrame) to stretch and to hide the demo's copy
  // in. A demo without one shows in a page instead, so its own content never collides with the sample copy. Checked
  // before paint: the stage only mounts after the reader turns it on, so this never runs on the server.
  const [fits, setFits] = useState(true);
  useLayoutEffect(() => {
    if (kind === "behind" && layer.current && !layer.current.querySelector("[data-su-bg]")) setFits(false);
  }, [kind]);
  const shown: HeroStageKind = kind === "behind" && !fits ? "page" : kind;
  const shell = cn("@container relative isolate flex w-full flex-col overflow-hidden bg-background text-foreground", HEIGHT[framed ? "framed" : "inline"]);

  if (shown === "behind")
    return (
      <div data-hero-stage="behind" className={shell}>
        <div
          ref={layer}
          className="absolute inset-0 -z-10 [&_[data-su-bg]]:absolute [&_[data-su-bg]]:inset-0 [&_[data-su-bg]>:not([aria-hidden]):not(style)]:invisible"
        >
          {children}
        </div>
        <div inert className="pointer-events-none flex flex-1 flex-col">
          <SampleNav />
          <div className="flex flex-1 items-center justify-center px-6 pt-4 pb-14">
            <SampleCopy kind="behind" align="center" />
          </div>
        </div>
      </div>
    );

  if (shown === "beside")
    return (
      <div data-hero-stage="beside" className={shell}>
        <div inert className="pointer-events-none">
          <SampleNav />
        </div>
        <div className="grid flex-1 items-center gap-8 px-6 pt-4 pb-10 @3xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] @3xl:gap-6 @3xl:px-10">
          <div inert className="pointer-events-none">
            <SampleCopy kind="beside" align="start" />
          </div>
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    );

  return (
    <div data-hero-stage="page" className={shell}>
      <div inert className="pointer-events-none border-b">
        <SampleNav />
      </div>
      <div ref={layer} className="min-w-0">
        {children}
      </div>
      {/* The start of the next section, so the hero reads as the top of a page: wordless shapes that fade out. */}
      <div inert aria-hidden="true" className="pointer-events-none mt-auto px-6 pt-10 pb-6 [mask-image:linear-gradient(to_bottom,black_35%,transparent)] @2xl:px-10">
        <span className="mx-auto block h-3 w-40 rounded-full bg-foreground/12" />
        <span className="mx-auto mt-3 block h-2 w-64 max-w-full rounded-full bg-foreground/8" />
        <span className="mt-8 grid gap-3 @2xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <span key={i} className={cn("block h-24 rounded-xl border bg-card", i > 0 && "hidden @2xl:block")} />
          ))}
        </span>
      </div>
    </div>
  );
}
