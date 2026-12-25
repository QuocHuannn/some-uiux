"use client";

import { useEffect, useState } from "react";
import { FitnessStudioTemplate } from "@/components/ui/some-uiux/blocks/templates/fitness-studio/fitness-studio";
import { REFORMER, demoApi, type StudioApi } from "@/components/ui/some-uiux/blocks/templates/fitness-studio/fitness-studio-data";

/** The first spot anybody tries for is taken by somebody quicker. */
function busyDesk(): StudioApi {
  const desk = demoApi(REFORMER);
  let first = true;
  return {
    ...desk,
    async take(session, pass) {
      if (!first) return desk.take(session, pass);
      first = false;
      await new Promise((done) => setTimeout(done, 700));
      throw new Error("Somebody tore that one off a second before you. Nothing was used. Try again, or look at another paper.");
    },
  };
}
const DESK = busyDesk();

export const title = "Six reformers";
export const flush = true;

/** A whole page, so the docs card shows it in a frame of its own (this same example at /preview/template-fitness-studio/2). */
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

  if (where === "frame") return <FitnessStudioTemplate studio={REFORMER} api={DESK} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Six reformers preview" src={`/preview/template-fitness-studio/2?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
