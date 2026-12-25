"use client";

import { useEffect, useState } from "react";
import { FitnessStudioTemplate } from "@/components/ui/some-uiux/blocks/templates/fitness-studio/fitness-studio";
import { STUDIO, demoMember } from "@/components/ui/some-uiux/blocks/templates/fitness-studio/fitness-studio-data";

const EVENINGS = ["mon-eve", "tue-eve", "wed-eve", "thu-eve", "mon-late", "tue-late", "wed-late", "thu-late", "sat-day"];

export const title = "A regular";
export const flush = true;

/** A whole page, so the docs card shows it in a frame of its own (this same example at /preview/template-fitness-studio/1). */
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

  if (where === "frame") return <FitnessStudioTemplate defaultMember={(now) => demoMember(STUDIO, now)} defaultFree={EVENINGS} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="A regular preview" src={`/preview/template-fitness-studio/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
