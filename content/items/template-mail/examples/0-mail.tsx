"use client";

import { useSyncExternalStore } from "react";
import { MailTemplate } from "@/components/ui/some-uiux/blocks/templates/mail/mail";

export const title = "Mail";
export const flush = true;

const inFrame = () => window.self !== window.top;
const subscribeTheme = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
};
const isDark = () => document.documentElement.classList.contains("dark");
const never = () => () => {};

/**
 * A whole app is judged by its own viewport, not the card's: the card embeds it as a showcase-high frame of this very
 * example, and inside the frame the panes follow the frame's width (three panes, two, or one on a phone).
 */
export default function MailExample() {
  const framed = useSyncExternalStore(never, inFrame, () => false);
  const dark = useSyncExternalStore(subscribeTheme, isDark, () => false);
  if (framed) {
    return (
      <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
        <MailTemplate />
      </div>
    );
  }
  return <iframe title="Mail preview" src={`/preview/template-mail/0?theme=${dark ? "dark" : "light"}`} className="block h-[var(--su-full-h,var(--su-showcase-h,720px))] w-full border-0 bg-background" />;
}
