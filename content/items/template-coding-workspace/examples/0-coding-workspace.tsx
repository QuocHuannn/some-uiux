"use client";

import { useEffect, useRef, useState } from "react";
import { CodingWorkspaceTemplate } from "@/components/ui/some-uiux/templates/coding-workspace/coding-workspace";

export const title = "Coding Workspace";
export const flush = true;

/**
 * A whole page, so the docs card shows it in a frame of its own: its breakpoints follow the card's width, like
 * the page would in a window that size. Inside that frame (and in the card's Tablet / Phone views) it renders
 * the template itself, filling the frame.
 */
export default function CodingWorkspaceExample() {
  const [framed, setFramed] = useState<boolean | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- window.top is only readable after mount
  useEffect(() => setFramed(window.self !== window.top), []);

  // Keep the frame's theme in step with the page.
  useEffect(() => {
    if (framed !== false) return;
    const root = document.documentElement;
    const sync = () => frame.current?.contentDocument?.documentElement.classList.toggle("dark", root.classList.contains("dark"));
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    frame.current?.addEventListener("load", sync);
    return () => mo.disconnect();
  }, [framed]);

  if (framed)
    return (
      <div className="h-dvh">
        <CodingWorkspaceTemplate layout="fill" labelPrefix="Coding workspace" />
      </div>
    );
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {framed === false && (
        <iframe
          ref={frame}
          title="Coding Workspace preview"
          src={`/preview/template-coding-workspace/0?theme=${document.documentElement.classList.contains("dark") ? "dark" : "light"}`}
          className="block h-full w-full border-0 bg-background outline-none focus:outline-2 focus:-outline-offset-2 focus:outline-ring focus:outline-solid"
        />
      )}
    </div>
  );
}
