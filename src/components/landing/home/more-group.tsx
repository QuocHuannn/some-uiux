"use client";

import { type ReactNode, useEffect, useState } from "react";

/** One row of names: open on a wide screen, behind its heading on a phone. A link to its address finds it open. */
export function MoreGroup({ id, anchor, label, note, children }: { id: string; anchor?: string; label: string; note?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = () => anchor && location.hash === `#${anchor}` && setOpen(true);
    show();
    window.addEventListener("hashchange", show);
    return () => window.removeEventListener("hashchange", show);
  }, [anchor]);
  return (
    <section id={anchor} aria-labelledby={`more-${id}`}>
      <div>
        <h3 id={`more-${id}`}>
          <span>{label}</span>
          <button type="button" aria-expanded={open} aria-controls={`more-${id}-list`} onClick={() => setOpen(!open)}>
            {label}
            <svg viewBox="0 0 24 24" aria-hidden="true" className="site-ic">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </h3>
        {note && <p>{note}</p>}
      </div>
      <ul id={`more-${id}-list`} data-open={open ? "" : undefined}>
        {children}
      </ul>
    </section>
  );
}
