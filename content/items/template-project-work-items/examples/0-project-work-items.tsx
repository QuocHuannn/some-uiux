"use client";

import { useSyncExternalStore } from "react";
import { ProjectWorkItemsTemplate } from "@/components/ui/some-uiux/blocks/templates/project-work-items/project-work-items";

export const title = "Project Work Items";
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
 * example (the original does the same), and inside a frame the template fills its window.
 */
export default function ProjectWorkItemsExample() {
  const framed = useSyncExternalStore(never, inFrame, () => false);
  const dark = useSyncExternalStore(subscribeTheme, isDark, () => false);
  if (framed) {
    return (
      <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
        <ProjectWorkItemsTemplate layout="fill" embedded />
      </div>
    );
  }
  return (
    <iframe
      title="Project work items preview"
      src={`/preview/template-project-work-items/0?theme=${dark ? "dark" : "light"}`}
      className="block h-[var(--su-full-h,var(--su-showcase-h,720px))] w-full border-0 bg-background"
    />
  );
}
