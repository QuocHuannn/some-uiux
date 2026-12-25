"use client";

import { useEffect, useState } from "react";
import { DEMO_NOW, ForumTemplate, PILVI, type Change } from "@/components/ui/some-uiux/blocks/templates/forum/forum";

export const title = "Looking after it";
export const flush = true;

const load = async () => {
  await new Promise((r) => setTimeout(r, 900));
  return PILVI;
};
/** The first change is refused, as it would be with a lost connection; the second goes through. */
let tries = 0;
const save = async (change: Change) => {
  await new Promise((r) => setTimeout(r, 450));
  if (change.kind === "hide" && tries++ === 0) throw new Error("The server didn’t answer, so the post is still up. Try again.");
};

/**
 * The same forum for the person who looks after it: one post is reported, and it is a dangerous one.
 */
export default function Example() {
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    // Framed by the docs card, or opened on its own: either way the window is the page.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads where it runs on mount
    setWhere(window.self !== window.top || location.pathname.startsWith("/preview/") ? "frame" : "page");
    const root = document.documentElement;
    const read = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  if (where === "frame") return <ForumTemplate load={load} now={DEMO_NOW} me="nia" onSave={save} storageKey={null} seen={{}} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Looking after it preview" src={`/preview/template-forum/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
