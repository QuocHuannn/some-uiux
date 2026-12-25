"use client";

import { useEffect, useState } from "react";
import { COURIER, DEMO_NOW, ParcelTrackingTemplate } from "@/components/ui/some-uiux/blocks/templates/parcel-tracking/parcel-tracking";
import { clockFrom, createDemoCourier, type CourierApi } from "@/components/ui/some-uiux/blocks/templates/parcel-tracking/parcel-tracking-data";

export const title = "By hand";
export const flush = true;

/**
 * The page without a link: a number typed from a card. It shows what a quiet demo would hide. The first search does not
 * get through, and neither does the first change.
 */
function rainyDay(): CourierApi {
  const demo = createDemoCourier(COURIER, clockFrom(Date.parse(DEMO_NOW)));
  let searched = false;
  let changed = false;
  return {
    ...demo,
    async find(number) {
      if (searched) return demo.find(number);
      searched = true;
      await new Promise((done) => setTimeout(done, 900));
      throw new Error("offline");
    },
    async change(parcel, plan) {
      if (changed) return demo.change(parcel, plan);
      changed = true;
      await new Promise((done) => setTimeout(done, 900));
      throw new Error("The depot was busy loading and didn’t get that. Nothing has changed: send it once more.");
    },
  };
}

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

  const [api] = useState(rainyDay);
  if (where === "frame") return <ParcelTrackingTemplate api={api} now={new Date(DEMO_NOW)} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Parcel tracking by hand preview" src={`/preview/template-parcel-tracking/2?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
