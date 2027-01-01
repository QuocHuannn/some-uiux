"use client";

import { useEffect, useRef, useState } from "react";
import { Sheet } from "@/components/site/sheet";

export interface IndexEntry {
  id: string;
  text: string;
  sub?: { id: string; text: string }[];
}

/** The part of the page that is being read: the last heading above the top third of the window. */
function useReading(ids: string[]): [string | undefined, (id: string) => void] {
  const [at, setAt] = useState<string>();
  /** A part picked in the list stays marked while the page moves there: a short last one never reaches the top. */
  const picked = useRef(false);
  const list = ids.join(" ");
  useEffect(() => {
    const all = list.split(" ");
    let raf = 0;
    const read = () => {
      raf = 0;
      if (picked.current) return;
      const line = window.innerHeight * 0.34;
      let [now, from] = [all[0], -Infinity];
      for (const id of all) {
        const top = document.getElementById(id)?.getBoundingClientRect().top ?? Infinity;
        // Of two side by side, the first.
        if (top <= line && top > from + 4) [now, from] = [id, top];
      }
      setAt(now);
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

/**
 * What is on the page, with the place being read marked: beside the paperwork from 1180px, below that a button at the
 * foot of the screen while the paperwork is in view. Plain anchors, so it works without script and the address keeps the place.
 */
export function ItemIndex({ items }: { items: IndexEntry[] }) {
  const [at, pick] = useReading(items.flatMap((i) => [i.id, ...(i.sub ?? []).map((s) => s.id)]));
  const [open, setOpen] = useState(false);
  const [here, setHere] = useState(false);
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const paper = nav.current?.parentElement;
    if (!paper) return;
    const io = new IntersectionObserver(([e]) => setHere(e.isIntersecting), { rootMargin: "0px 0px -60% 0px" });
    io.observe(paper);
    return () => io.disconnect();
  }, []);
  // The part a nested place belongs to is marked too, quietly.
  const link = (e: { id: string; text: string }, inside = false) => (
    <a href={`#${e.id}`} aria-current={at === e.id ? "location" : undefined} data-inside={inside ? "" : undefined} onClick={() => pick(e.id)}>
      {e.text}
    </a>
  );
  const list = (
    <ul>
      {items.map((i) => (
        <li key={i.id}>
          {link(i, i.sub?.some((s) => s.id === at))}
          {i.sub && (
            <ul>
              {i.sub.map((s) => (
                <li key={s.id}>{link(s)}</li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <nav ref={nav} aria-label="On this page" className="ip-index">
        {list}
      </nav>
      <button type="button" className="ip-find" data-off={here ? undefined : ""} aria-haspopup="dialog" aria-label="On this page" title="On this page" onClick={() => setOpen(true)}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="site-ic">
          <path d="M4 7h16M4 12h11M4 17h7" />
        </svg>
      </button>
      {open && (
        <Sheet label="On this page" className="ip-sheet" onClose={() => setOpen(false)}>
          <header>
            <h2>On this page</h2>
            <button type="button" className="site-btn" data-first="" onClick={() => setOpen(false)}>
              Close
            </button>
          </header>
          <div className="ip-index">{list}</div>
        </Sheet>
      )}
    </>
  );
}
