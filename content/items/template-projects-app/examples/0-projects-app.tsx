"use client";

import { useEffect, useState } from "react";
import { ProjectsAppTemplate } from "@/components/ui/some-uiux/templates/projects-app/projects-app";

export const title = "Projects App";

/** The demo faces: files of this site, not part of the template. Without them avatars show initials. */
const DEMO_FACES: Record<string, string> = {
  ana: "/demo/avatars/ana-costa.svg",
  tomas: "/demo/avatars/tomas-ortega.svg",
  mara: "/demo/avatars/mara-lindqvist.svg",
  priya: "/demo/avatars/priya-raman.svg",
  leo: "/demo/avatars/leo-duarte.svg",
  jonas: "/demo/avatars/jonas-berg.svg",
  linh: "/demo/avatars/linh-tran.svg",
};
export const flush = true;

/**
 * A whole page, so the docs card shows it in a frame of its own (this same example at /preview/template-projects-app/0): its
 * breakpoints follow the card's width, like the page would in a window that size.
 */
export default function Example() {
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the frame context on mount
    setWhere(window.self !== window.top ? "frame" : "page");
    const root = document.documentElement;
    const read = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  if (where === "frame")
    return (
      <div className="h-dvh">
        <ProjectsAppTemplate layout="fill" labelPrefix="Projects App" faces={DEMO_FACES} />
      </div>
    );
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Projects App preview" src={`/preview/template-projects-app/0?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
