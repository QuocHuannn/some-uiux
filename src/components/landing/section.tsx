import type { ReactNode } from "react";
import { SITE_URL } from "@/lib/site";
import { cn } from "@/lib/some-uiux/utils";

/*
 * The homepage's shared visual language, used by every section so they read as one page:
 *  - rhythm: SECTION_Y per section; CONTAINER for content (marquee rows run edge to edge).
 *  - headings: the kit's SectionHeading (blocks/marketing/section-heading), title wrapped in <span id="<name>-h">.
 *  - cards: BEZEL_OUTER + BEZEL_INNER (a soft tray with a hairline, a card inside it with concentric radii);
 *    small tiles use BEZEL_OUTER_SM + BEZEL_INNER_SM.
 *  - motion: states --su-dur / --su-ease-out, lifts and reveals --su-dur-slow; loops pause offscreen, in hidden tabs
 *    and stay still under reduced motion. Accent: var(--su-accent,#7c6cff).
 */

/** Vertical rhythm of one section: 64px on a phone, 96px from 640px. */
export const SECTION_Y = "py-16 sm:py-24";
/** The top of a section that continues the one above it (playground → details, release → FAQ): less air. */
export const SECTION_CONTINUES = "pt-4! sm:pt-8!";
/** The content column (72rem). */
export const CONTAINER = "mx-auto w-full max-w-6xl px-4 sm:px-6";

/** The tray around a showcase card. */
export const BEZEL_OUTER = "rounded-[28px] bg-foreground/[0.025] p-1.5 ring-1 ring-foreground/[0.06] ring-inset";
/** The card inside a tray: radius 22 (28 − 6). */
export const BEZEL_INNER = "overflow-hidden rounded-[22px] border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-20px_rgb(0_0_0/0.18)]";
export const BEZEL_OUTER_SM = "rounded-[22px] bg-foreground/[0.025] p-1.5 ring-1 ring-foreground/[0.06] ring-inset";
export const BEZEL_INNER_SM = "overflow-hidden rounded-[16px] border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-20px_rgb(0_0_0/0.18)]";

/** The command an item page shows for Agent Plan (src/components/docs/install-block.tsx), used wherever the page shows one. */
export const INSTALL_COMMAND = `npx shadcn@latest add ${SITE_URL}/r/agent-plan.json`;

/** An inline link in running text. */
export const TEXT_LINK = "font-medium text-foreground underline decoration-foreground/25 underline-offset-[3px] hover:decoration-foreground";

/**
 * A section title in two tones: the statement, then a muted second clause (`muted`) that continues it. `id` names
 * the title for the section's aria-labelledby; both parts are read as one heading.
 */
export function TwoTone({ id, muted, children }: { id: string; muted: ReactNode; children: ReactNode }) {
  return (
    <span id={id}>
      {children} <span className="text-muted-foreground">{muted}</span>
    </span>
  );
}

/** Focus ring for links and buttons the page draws itself. */
export const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid";

/**
 * One homepage section: the rhythm and the scroll margin under the sticky header. No `content-visibility`: a skipped
 * section is laid out at a guessed size, and the guess turning into the real size while it is near the screen (an
 * anchor jump, a fast scroll) moved the page. The heavy demos load on approach instead, behind boxes of their size.
 */
export function Section({
  id,
  labelledBy,
  className,
  children,
}: {
  id?: string;
  /** Id of the section's title. */
  labelledBy?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn(SECTION_Y, "relative scroll-mt-16", className)}
    >
      {children}
    </section>
  );
}
