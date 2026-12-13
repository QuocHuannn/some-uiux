"use client";

import { useSyncExternalStore } from "react";
import { LlmPlaygroundTemplate } from "@/components/ui/some-uiux/blocks/templates/llm-playground/llm-playground";

export const title = "LLM Playground";
export const flush = true;

const inFrame = () => window.self !== window.top;
const subscribeTheme = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
};
const isDark = () => document.documentElement.classList.contains("dark");
const never = () => () => {};

/** A whole app, so the card shows it in a frame of this example (most of the window high): the settings column follows the frame's width. */
export default function LlmPlaygroundExample() {
  const framed = useSyncExternalStore(never, inFrame, () => false);
  const dark = useSyncExternalStore(subscribeTheme, isDark, () => false);
  if (framed) {
    return (
      <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
        <LlmPlaygroundTemplate />
      </div>
    );
  }
  return <iframe title="LLM Playground preview" src={`/preview/template-llm-playground/0?theme=${dark ? "dark" : "light"}`} className="block h-[var(--su-full-h,var(--su-showcase-h,720px))] w-full border-0 bg-background" />;
}
