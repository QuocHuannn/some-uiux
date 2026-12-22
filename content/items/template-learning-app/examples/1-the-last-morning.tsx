"use client";

import { useEffect, useState } from "react";
import { LearningAppTemplate } from "@/components/ui/some-uiux/blocks/templates/learning-app/learning-app";
import { shiftDay, type Progress } from "@/components/ui/some-uiux/blocks/templates/learning-app/lesson-utils";

export const title = "The last morning, sound off";
export const flush = true;

/**
 * A learner one question from the end, on a train with the sound off: the songs are drawn instead of sung, the list of
 * things heard wrong is empty, and one right answer finishes the course.
 */
const lastMorning = (today: string): Progress => ({
  done: ["l1", "l2", "l3", "l4", "l5"],
  at: { lesson: "l6", step: 7, missed: [], right: 5 },
  review: [],
  days: Array.from({ length: 11 }, (_, i) => shiftDay(today, -i - 1)),
  record: { cuckoo: [true, true, true], dunnock: [false, true, true], robin: [true, true], wren: [true, true, true], chaffinch: [true, false, true], "blue-tit": [true, true] },
  finishedOn: null,
});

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

  if (where === "frame") return <LearningAppTemplate defaultProgress={lastMorning} defaultMuted />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="The last morning preview" src={`/preview/template-learning-app/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
