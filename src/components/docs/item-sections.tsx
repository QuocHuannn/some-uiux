"use client";

import { useEffect, useRef, useState } from "react";

export interface Section {
  id: string;
  text: string;
  /** How many there are, for the ones that are counted. */
  count?: number;
}

/** The part being read: the last one that begins above the middle of the window. */
function useReading(ids: string[]): [string, (id: string) => void] {
  const [at, setAt] = useState(ids[0]);
  /** A part picked in the list stays marked while the page moves there: a short last one never reaches the top. */
  const picked = useRef(false);
  const list = ids.join(" ");
  useEffect(() => {
    const all = list.split(" ");
    let raf = 0;
    const read = () => {
      raf = 0;
      if (picked.current) return;
      const line = window.innerHeight * 0.4;
      setAt(all.findLast((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= line) ?? all[0]);
    };
    const on = () => (raf ||= requestAnimationFrame(read));
    const free = () => (picked.current = false);
    read();
    const by = ["wheel", "touchmove", "keydown", "scrollend"] as const;
    window.addEventListener("scroll", on, { passive: true });
    for (const t of by) window.addEventListener(t, free, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      for (const t of by) window.removeEventListener(t, free);
    };
  }, [list]);
  return [
    at,
    (id) => {
      picked.current = true;
      setAt(id);
    },
  ];
}

/** What is on the page, in one row that stays under the header, with the part being read marked. Plain anchors: it works without script. */
export function ItemSections({ sections }: { sections: Section[] }) {
  const [at, pick] = useReading(sections.map((s) => s.id));
  const row = useRef<HTMLElement>(null);
  // On a phone the row is wider than the screen: the marked one stays in view.
  useEffect(() => {
    const [el, link] = [row.current, row.current?.querySelector<HTMLElement>("[aria-current]")];
    if (el && link && el.scrollWidth > el.clientWidth) el.scrollTo({ left: link.offsetLeft - (el.clientWidth - link.offsetWidth) / 2 });
  }, [at]);
  return (
    <nav ref={row} aria-label="On this page" className="ip-sections">
      {sections.map((s) => (
        <a key={s.id} href={`#${s.id}`} aria-current={at === s.id ? "location" : undefined} onClick={() => pick(s.id)}>
          {s.text}
          {s.count !== undefined && <span>{s.count}</span>}
        </a>
      ))}
    </nav>
  );
}
