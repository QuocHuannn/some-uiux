"use client";

import { useEffect, useState } from "react";

export interface RailRelease {
  id: string;
  version: string;
  date: string;
  /** "16 new", "8 kits" or "Fixes". */
  note: string;
}

/**
 * Every release as a list beside the rows, from 1020px. Picking one unfolds it (a row is a <details>) and scrolls to it; the
 * one in view is marked as the reader scrolls.
 */
export function ReleaseRail({ releases }: { releases: RailRelease[] }) {
  const [active, setActive] = useState(releases[0]?.id);

  useEffect(() => {
    let raf = 0;
    // In the page's order, which is not the list's when a fix came after the newest things.
    const els = releases
      .map((r) => document.getElementById(r.id))
      .filter((el) => el !== null)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    const update = () => {
      raf = 0;
      let current = els[0]?.id;
      // At the bottom of the page a release near the end may never reach the top: the lowest one that has come into
      // the upper half of the screen counts instead.
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const line = atEnd ? window.innerHeight / 2 : 200;
      for (const el of els) if (el.getBoundingClientRect().top <= line) current = el.id;
      setActive(current);
    };
    const on = () => (raf ||= requestAnimationFrame(update));
    update();
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      window.removeEventListener("scroll", on);
      cancelAnimationFrame(raf);
    };
  }, [releases]);

  const jump = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el instanceof HTMLDetailsElement) el.open = true;
    el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", `#${id}`);
    setActive(id);
  };

  return (
    <nav aria-label="Releases" className="site-rels-rail">
      <ol>
        {releases.map((r) => (
          <li key={r.id}>
            <a
              href={`#${r.id}`}
              title={r.date}
              aria-current={active === r.id ? "location" : undefined}
              className="site-row"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                jump(r.id);
              }}
            >
              <span>{r.version}</span>
              <span>{r.note}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
