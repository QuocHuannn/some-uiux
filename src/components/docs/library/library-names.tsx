"use client";

import { useMemo, useRef, useState } from "react";
import { NextLink } from "@/components/docs/next-link";
import { usePicks } from "@/components/site/picks";
import { cropVars, groundVars } from "@/components/site/thing";
import { ThingPic } from "@/components/site/thing-pic";
import type { LibraryThing } from "./library-types";

const sorter = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
/** From here on the list is cut by first letter. */
const LONG = 150;

/**
 * The library as a list of names, for somebody who knows the word: A to Z, or best first under a search. Each name carries its
 * thing's colour; the picture shows beside the pointer or the focused name.
 */
export function LibraryNames({ things, ranked }: { things: LibraryThing[]; ranked: boolean }) {
  const picks = usePicks();
  const [over, setOver] = useState<LibraryThing | null>(null);
  const peek = useRef<HTMLDivElement>(null);
  const by = useMemo(() => new Map(things.map((t) => [t.slug, t])), [things]);
  const groups = useMemo(() => {
    if (ranked) return [["", things] as const];
    const sorted = [...things].sort((a, b) => sorter.compare(a.title, b.title));
    if (sorted.length < LONG) return [["", sorted] as const];
    const letters = new Map<string, LibraryThing[]>();
    for (const t of sorted) {
      const l = /^[a-z]/i.test(t.title) ? t.title[0].toUpperCase() : "#";
      letters.set(l, [...(letters.get(l) ?? []), t]);
    }
    return [...letters];
  }, [things, ranked]);

  // Written straight to the element: moving the pointer renders nothing.
  const place = (x: number, y: number) => {
    const el = peek.current;
    if (!el) return;
    const [w, h] = [el.offsetWidth, el.offsetHeight];
    const left = x + 24 + w > window.innerWidth - 12 ? x - 24 - w : x + 24;
    el.style.transform = `translate(${Math.max(12, left)}px, ${Math.min(Math.max(76, y - h / 3), window.innerHeight - h - 12)}px)`;
  };
  const thingOf = (e: { target: EventTarget }) => by.get((e.target as HTMLElement).closest<HTMLElement>("[data-slug]")?.dataset.slug ?? "") ?? null;

  return (
    <div
      className="lib-names"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        setOver(thingOf(e));
        place(e.clientX, e.clientY);
      }}
      onPointerLeave={() => setOver(null)}
      onFocus={(e) => {
        if (!e.target.matches(":focus-visible")) return;
        const r = e.target.getBoundingClientRect();
        setOver(thingOf(e));
        place(r.right, r.top);
      }}
      onBlur={() => setOver(null)}
    >
      {groups.map(([letter, list]) => (
        <section key={letter} aria-label={letter || undefined}>
          {letter && <h2 className="site-h3">{letter}</h2>}
          <ul>
            {list.map((t) => (
              <li key={t.slug}>
                <NextLink href={`/docs/${t.slug}`} data-slug={t.slug} data-name={t.title} className="site-g" style={groundVars(t.ground)}>
                  <span>{t.title}</span>
                  {t.isNew && <i>New</i>}
                  {picks.includes(t.slug) && <i>Saved</i>}
                </NextLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <div ref={peek} aria-hidden="true" className="lib-peek site-g" data-on={over ? "" : undefined} style={groundVars(over?.ground)}>
        <span className="site-pic" data-crop={over?.crop ? "" : undefined} style={cropVars(over?.crop)}>{over && <ThingPic key={over.slug} thing={over} sizes="340px" first />}</span>
        <p>{over?.line}</p>
      </div>
    </div>
  );
}
