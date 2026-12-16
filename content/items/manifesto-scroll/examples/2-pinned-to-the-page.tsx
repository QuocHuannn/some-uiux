"use client";

import { useSyncExternalStore } from "react";
import { ManifestoScroll } from "@/components/ui/some-uiux/manifesto-scroll/manifesto-scroll";

export const title = "Pinned to the page";
export const flush = true;

const inFrame = () => window.self !== window.top;
const subscribeTheme = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
};
const isDark = () => document.documentElement.classList.contains("dark");
const never = () => () => {};

const PLEDGE = ["Every bike that leaves the shed has been *ridden round the block* by the person who fixed it.", "Parts we cannot source, we make.", "Nobody waits more than *one week* for a puncture."];

/**
 * scroll="page" reads the window and pins with position: sticky, which the docs card would clip, so the card shows
 * this example in a frame: inside it the frame's own document scrolls, as a real landing page would.
 */
export default function PinnedToThePageExample() {
  const framed = useSyncExternalStore<boolean | null>(never, inFrame, () => null);
  const dark = useSyncExternalStore(subscribeTheme, isDark, () => false);
  if (framed === null) return <div className="h-[520px]" aria-hidden="true" />;
  if (!framed) {
    return <iframe title="Pinned to the page preview" src={`/preview/manifesto-scroll/2?theme=${dark ? "dark" : "light"}`} className="block h-[520px] w-full border-0 bg-background" />;
  }
  return (
    <main>
      <header className="mx-auto max-w-[560px] px-6 pt-12 pb-10">
        <p className="text-[12.5px] text-muted-foreground">Northgate Cycle Co-op</p>
        <h1 className="mt-2 text-[24px] leading-tight font-semibold tracking-tight">What we promise every rider</h1>
        <p className="mt-3 text-[14.5px] leading-relaxed text-muted-foreground">Scroll down: the pledge stays pinned while you read it, then the page carries on.</p>
      </header>
      <ManifestoScroll scroll="page" length={2.4} sentences={PLEDGE} signatory={{ name: "Kofi Mensah", role: "Workshop lead" }} />
      <footer className="mx-auto max-w-[560px] px-6 py-16 text-[14.5px] text-muted-foreground">Open Tuesday to Saturday, 10:00 to 18:00. Drop-ins welcome before noon.</footer>
    </main>
  );
}
