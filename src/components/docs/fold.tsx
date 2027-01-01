"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Something that is closed on a phone until it is asked for (item.css shows it whole from 720px); a link to it opens it. */
export function useFold(id: string) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => {
      if (location.hash !== `#${id}`) return;
      setOpen(true);
      // What opens above it moves it: back to where the link leads.
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    };
    on();
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, [id]);
  return { open, toggle: () => setOpen((o) => !o) };
}

export const FoldButton = ({ fold, title }: { fold: ReturnType<typeof useFold>; title: string }) => (
  <button type="button" className="site-btn ip-fold-button" data-small="" aria-expanded={fold.open} aria-label={`${fold.open ? "Hide" : "Show"} ${title}`} onClick={fold.toggle}>
    {fold.open ? "Hide" : "Show"}
  </button>
);

/** A part of the page under its heading, closed on a phone. */
export function Fold({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const fold = useFold(id);
  return (
    <section aria-labelledby={id} className="ip-fold" data-open={fold.open ? "" : undefined}>
      <header>
        <h3 id={id}>{title}</h3>
        <FoldButton fold={fold} title={title} />
      </header>
      {children}
    </section>
  );
}
