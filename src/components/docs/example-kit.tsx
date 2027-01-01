"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Helpers for example files (`content/items/<slug>/examples/<n>-<kebab>.tsx`).
 *
 * An example is a client component that renders the preview, and its demo controls in <ExamplePanel>. The docs
 * card pads the preview (p-3 / sm:p-4); an example that wants to bring its own spacing (a centred stage with
 * `py-10`) exports `export const flush = true`. ExamplePanel portals its children into the card's panel, the
 * strip under the preview (a hairline, then the controls), so the controls share state with the preview. Inside the
 * /preview iframe (Tablet, Phone, other theme) the card shows no panel, and neither does ExamplePanel.
 */

export interface PanelSlot {
  slot: HTMLElement | null;
  /** The example has controls: the card renders the panel slot. */
  request: () => void;
}
export const PanelSlotContext = createContext<PanelSlot | null>(null);

/** Demo controls, shown in the card's panel under the preview. */
export function ExamplePanel({ children }: { children: ReactNode }) {
  const ctx = useContext(PanelSlotContext);
  const request = ctx?.request;
  useEffect(() => request?.(), [request]);
  if (!ctx?.slot) return null;
  // A named size container at the panel's full width (a block in the panel, so containment cannot collapse it):
  // PanelControls stacks against the panel's width, wherever an example nests it (a flex row, a fit-content box).
  // From 384px of panel the controls stand in its middle, under the demo.
  return createPortal(
    <div className="@container/panel">
      <div className="grid grid-cols-1 gap-3 @sm/panel:justify-items-center">{children}</div>
    </div>,
    ctx.slot,
  );
}

/**
 * A grid of labelled controls: labels in one column, controls in the other. On a narrow panel (a phone, under 384px
 * of panel, measured on ExamplePanel's container) each label sits over its control instead, so the control gets the
 * panel's full width.
 */
export function PanelControls({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-y-3 @sm/panel:grid-cols-[max-content_minmax(0,max-content)] @sm/panel:items-center @sm/panel:gap-x-3 @sm/panel:gap-y-2">{children}</div>;
}

/** Width of the fade at a sideways row's clipped end, in px. */
const FADE = 24;

/** Which ends of a sideways scroller have more content past them, kept current as it scrolls or resizes. */
function useScrollEdges() {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const read = () => {
      const left = Math.abs(el.scrollLeft);
      const start = left > 1;
      const end = left < el.scrollWidth - el.clientWidth - 1;
      setEdges((e) => (e.start === start && e.end === end ? e : { start, end }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    el.addEventListener("scroll", read, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", read);
    };
  }, []);
  // A control reached with Tab or the arrow keys comes fully into view, clear of the 24px fade. Read a frame later:
  // a segmented control re-renders the example as its value follows focus, so the layout settles first.
  const reveal = (target: EventTarget) => {
    requestAnimationFrame(() => {
      const el = ref.current;
      if (!el || !(target instanceof Element) || !el.contains(target) || el.scrollWidth <= el.clientWidth) return;
      const box = el.getBoundingClientRect();
      const r = target.getBoundingClientRect();
      if (r.left < box.left + FADE) el.scrollLeft -= box.left + FADE - r.left;
      else if (r.right > box.right - FADE) el.scrollLeft += r.right - (box.right - FADE);
    });
  };
  return { ref, edges, reveal };
}

/**
 * One label and its control (a SegmentedControl, a Switch...). A control wider than its row scrolls sideways at its
 * own width: never squeezed, so a segmented control's labels cannot run into each other, and the end with more
 * options past it fades out, so the reader sees there is more to swipe to.
 */
export function PanelRow({ label, children }: { label: string; children: ReactNode }) {
  const { ref, edges, reveal } = useScrollEdges();
  const fade = edges.start || edges.end ? `linear-gradient(to right, ${edges.start ? `transparent, black ${FADE}px` : "black"}, ${edges.end ? `black calc(100% - ${FADE}px), transparent` : "black"})` : undefined;
  return (
    <div className="flex min-w-0 flex-col gap-1 @sm/panel:contents">
      <span className="text-[12.5px] text-muted-foreground">{label}</span>
      <div
        ref={ref}
        onFocus={(e) => reveal(e.target)}
        className="-mx-1 min-w-0 justify-self-start overflow-x-auto px-1 py-0.5"
        style={fade ? { maskImage: fade, WebkitMaskImage: fade } : undefined}
      >
        <div className="w-max min-w-full">{children}</div>
      </div>
    </div>
  );
}

/** The pressed look of a small toggle button in the panel (e.g. "OAuth" on, "Run the simulation"): a tinted fill and a firmer ring. */
export const PRESSED =
  "px-2.5 bg-[color-mix(in_srgb,var(--foreground)_6%,var(--card))] text-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_42%,transparent),inset_0_1px_1px_rgb(0_0_0/0.05)] dark:bg-[color-mix(in_srgb,var(--foreground)_12%,var(--card))] dark:shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_40%,transparent)]";

/** The off look of the same toggle: muted text at the pressed padding, so the button keeps its width when toggled. */
export const UNPRESSED = "px-2.5 text-muted-foreground dark:bg-transparent";
