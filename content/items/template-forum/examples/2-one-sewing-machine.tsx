"use client";

import { useEffect, useState } from "react";
import { ForumTemplate } from "@/components/ui/some-uiux/blocks/templates/forum/forum";
import { HAND_CRANK, TREADLE_CLUB } from "./sewing-machine";

export const title = "One sewing machine";
export const flush = true;

/**
 * Another machine with a drawing of its own, and a smaller forum that is still finding things out.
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

  if (where === "frame") return <ForumTemplate forum={TREADLE_CLUB} drawing={HAND_CRANK} me="amaru" now="2027-02-20T18:00:00Z" storageKey={null} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="One sewing machine preview" src={`/preview/template-forum/2?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
