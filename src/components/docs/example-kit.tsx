"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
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
  return createPortal(<div className="grid gap-3">{children}</div>, ctx.slot);
}

/** A grid of labelled controls: labels in one column, controls in the other. */
export function PanelControls({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-[max-content_minmax(0,1fr)] items-center gap-x-3 gap-y-2">{children}</div>;
}

/** One label and its control (a SegmentedControl, a Switch...). */
export function PanelRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="contents">
      <span className="text-[12.5px] text-muted-foreground">{label}</span>
      <div className="-mx-1 min-w-0 justify-self-start overflow-x-auto px-1 py-0.5">{children}</div>
    </div>
  );
}

/** The pressed look of a small toggle button in the panel (e.g. "OAuth" on, "Run the simulation"): a tinted fill and a firmer ring. */
export const PRESSED =
  "px-2.5 bg-[color-mix(in_srgb,var(--foreground)_6%,var(--card))] text-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_42%,transparent),inset_0_1px_1px_rgb(0_0_0/0.05)] dark:bg-[color-mix(in_srgb,var(--foreground)_12%,var(--card))] dark:shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_40%,transparent)]";

/** The off look of the same toggle: muted text at the pressed padding, so the button keeps its width when toggled. */
export const UNPRESSED = "px-2.5 text-muted-foreground dark:bg-transparent";
