"use client";

import { useEffect, useState } from "react";
import { PersonalSiteTemplate } from "@/components/ui/some-uiux/blocks/templates/personal-site/personal-site";
import { RUMEN, type Block, type Site } from "@/components/ui/some-uiux/blocks/templates/personal-site/personal-site-data";
import { wordsOf } from "@/components/ui/some-uiux/blocks/templates/personal-site/personal-site-utils";

export const title = "One bar of signal";
export const flush = true;

/**
 * A link somebody sent, opened on a bus: the list is there and the texts are fetched one by one. The first try fails, and
 * so do the first letter and the first address, to show that nothing typed is lost.
 */
const LIST: Site = { ...RUMEN, entries: RUMEN.entries.map((e) => ({ ...e, body: undefined, words: wordsOf(e) })) };
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const tried = new Set<string>();
const once = async (what: string, message: string) => {
  const again = tried.has(what);
  await pause(1100);
  if (again) return;
  tried.add(what);
  throw new Error(message);
};
const getBody = async (slug: string): Promise<Block[]> => {
  await once("text", "Lost signal");
  return RUMEN.entries.find((e) => e.slug === slug)?.body ?? [];
};
const onSubscribe = () => once("mail", "Lost the signal on the way. Your address is still here, so try again.");
const onLetter = () => once("letter", "Lost the signal on the way. Your letter is still here, so try again.");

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

  if (where === "frame") return <PersonalSiteTemplate site={LIST} getBody={getBody} onSubscribe={onSubscribe} onLetter={onLetter} defaultOpen="night-bus" storageKey="su:personal-site:signal" />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="One bar of signal preview" src={`/preview/template-personal-site/2?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
