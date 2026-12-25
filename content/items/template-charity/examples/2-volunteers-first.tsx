"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CharityTemplate } from "@/components/ui/some-uiux/blocks/templates/charity/charity";
import { CHARITY, demoShifts, type Shift, type Signup } from "@/components/ui/some-uiux/blocks/templates/charity/charity-data";
import { freeIn } from "@/components/ui/some-uiux/blocks/templates/charity/charity-utils";

export const title = "Volunteers first";
export const flush = true;

/**
 * The page as a poster in the library links to it: time before money. It shows what a quiet demo would hide: the rota
 * fails to open once, and the first place somebody tries to take has just gone.
 */
export default function Example() {
  const taken = useRef<Signup[]>([]);
  const opened = useRef(false);
  const raced = useRef<{ shift: string; role: string } | null>(null);
  const getShifts = useCallback(async (from: string): Promise<Shift[]> => {
    await new Promise((done) => setTimeout(done, 700));
    if (!opened.current) {
      opened.current = true;
      throw new Error("offline");
    }
    return demoShifts(CHARITY, from).map((s) => {
      const places = { ...s.places };
      for (const t of taken.current) if (t.shift.id === s.id && places[t.role]) places[t.role] = { total: places[t.role]!.total, taken: places[t.role]!.taken + t.people };
      const lost = raced.current;
      if (lost?.shift === s.id && places[lost.role]) places[lost.role] = { total: places[lost.role]!.total, taken: places[lost.role]!.total };
      return { ...s, places };
    });
  }, []);
  const onSignup = useCallback(async (s: Signup) => {
    await new Promise((done) => setTimeout(done, 900));
    if (!raced.current) {
      raced.current = { shift: s.shift.id, role: s.role };
      throw new Error("Somebody took that place while you were typing. What you filled in is still here: pick another job, or another day.");
    }
    if (freeIn(s.shift, s.role) < s.people) throw new Error("There aren’t that many places left.");
    taken.current = [...taken.current, s];
  }, []);
  const onCancel = useCallback(async (s: Signup) => {
    await new Promise((done) => setTimeout(done, 600));
    taken.current = taken.current.filter((t) => t.shift.id !== s.shift.id);
  }, []);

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

  if (where === "frame") return <CharityTemplate defaultWay="time" getShifts={getShifts} onSignup={onSignup} onCancel={onCancel} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Volunteers first preview" src={`/preview/template-charity/2?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
