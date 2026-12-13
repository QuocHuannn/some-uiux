"use client";

import { useState, useSyncExternalStore } from "react";
import { ScrollProgress } from "@/components/ui/some-uiux/scroll-progress/scroll-progress";

export const title = "Page scroll";
export const flush = true;

const inFrame = () => window.self !== window.top;
const subscribeTheme = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
};
const isDark = () => document.documentElement.classList.contains("dark");
const never = () => () => {};

const PARAS = [
  "Release notes are read twice: once by the people who wait for a fix, and again months later by someone trying to work out when a behaviour changed. Write for the second reader as much as the first.",
  "Lead with what changed for the person reading, not with what the team did. A line such as \"Scheduled runs now catch up after an outage\" beats \"Refactored the scheduler\".",
  "Group changes by what people do, such as running, approving and searching, rather than by the part of the code they touched. Readers scan for their own work.",
  "Link every item to the place it lives in the product, and keep one sentence per change. If an item needs a paragraph, it probably needs its own guide.",
  "Say what people have to do, if anything. A change that needs a setting flipped or a key rotated belongs at the top, in its own short section, before the list.",
  "Date every release and never edit an old entry except to fix a mistake, and say that you did. The history is only useful if it can be trusted.",
  "Finally, read the notes aloud once. Anything you stumble over, a reader will too.",
];

/**
 * The page bar follows the window's scroll, which is the docs page itself here, so the card embeds this example as
 * a frame: inside it, the frame's own document scrolls and the bar sits fixed at the top of the frame's viewport.
 * The server renders a same-size placeholder, so the frame is only requested once, by the docs card.
 */
export default function PageScrollExample() {
  // null on the server and during hydration: unknown, so nothing that loads (no nested frame request) is rendered
  // until the client knows whether this document is the frame or the docs card.
  const framed = useSyncExternalStore<boolean | null>(never, inFrame, () => null);
  const dark = useSyncExternalStore(subscribeTheme, isDark, () => false);
  const [read, setRead] = useState(0);
  if (framed === null) return <div className="h-[480px]" aria-hidden="true" />;
  if (!framed) {
    return <iframe title="Page scroll preview" src={`/preview/scroll-progress/1?theme=${dark ? "dark" : "light"}`} className="block h-[480px] w-full border-0 bg-background" />;
  }
  return (
    <>
      <ScrollProgress label="Reading progress" track onChange={setRead} className="h-1" />
      <article className="mx-auto max-w-[560px] px-5 pt-10 pb-24">
        <p className="text-[12.5px] text-muted-foreground">Writing guide · 4 min read</p>
        <h1 className="mt-2 text-[24px] leading-tight font-semibold tracking-tight">How to write release notes people read</h1>
        {PARAS.map((t) => (
          <p key={t.slice(0, 24)} className="mt-4 text-[14.5px] leading-[1.7] text-muted-foreground">
            {t}
          </p>
        ))}
      </article>
      <p aria-hidden="true" className="fixed right-4 bottom-4 rounded-full border bg-card px-3 py-1 text-[12.5px] tabular-nums text-muted-foreground shadow-sm">
        {Math.round(read * 100)}% read
      </p>
    </>
  );
}
