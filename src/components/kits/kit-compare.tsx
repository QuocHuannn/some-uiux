"use client";

import { NextLink } from "@/components/docs/next-link";
import { groundVars } from "@/components/site/thing";
import type { KitMode } from "@/content/kits";
import { kitPath } from "@/lib/kit-paths";
import type { KitView } from "./kit-data";
import { KitPicture } from "./kit-picture";
import { KitDiscs } from "./kit-tile";

/** What a choice between two looks comes down to. */
const FACTS: [string, (kit: KitView) => string][] = [
  ["Made for", (k) => k.typeLabel],
  ["Fonts", (k) => k.fonts],
  ["Corners", (k) => (k.radius ? `${k.radius} px` : "Square")],
  ["Best in", (k) => (k.bestMode === "dark" ? "Dark" : "Light")],
  ["Items", (k) => String(k.items)],
];

/** Two kits beside each other: their whole pages, which scroll together, and what differs. The two are in the address (`a`, `b`). */
export function KitCompare({ kits, mode, a, b, onPick }: { kits: KitView[]; mode: KitMode; a: string | null; b: string | null; onPick: (side: "a" | "b", id: string) => void }) {
  const left = kits.find((k) => k.id === a) ?? kits[0];
  const right = kits.find((k) => k.id === b && k !== left) ?? kits.find((k) => k !== left)!;
  const sides = [
    { side: "a", kit: left, other: right },
    { side: "b", kit: right, other: left },
  ] as const;
  return (
    <section id="compare" aria-labelledby="compare-title" className="scroll-mt-(--site-head) pt-(--site-section)">
      <h2 id="compare-title" className="site-h2">
        Two looks, side by side
      </h2>
      <p className="site-lead pt-2 pb-5">Choose two and scroll: both pages move together.</p>
      <div className="kit-pair">
        {sides.map(({ side, kit, other }) => (
          <div key={side} className="kit-side site-g" style={groundVars(kit.ground)}>
            <label className="kit-select">
              <span className="sr-only">{side === "a" ? "First kit" : "Second kit"}</span>
              <select value={kit.id} onChange={(e) => onPick(side, e.target.value)}>
                {kits.map((k) => (
                  <option key={k.id} value={k.id} disabled={k === other}>
                    {k.name}
                  </option>
                ))}
              </select>
              <svg viewBox="0 0 24 24" aria-hidden="true" className="site-ic">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </label>
          </div>
        ))}
        {/* Scrolls, so it takes the keyboard's focus. */}
        <div className="kit-both" tabIndex={0} role="region" aria-label={`${left.name} and ${right.name}, whole pages, scrollable`}>
          {sides.map(({ side, kit }) => (
            <div key={side} className="site-g" style={groundVars(kit.ground)}>
              {kit.screens.map((s) => (
                <KitPicture key={`${kit.id} ${s.id}`} id={kit.id} screen={s.id} mode={mode} alt={`${kit.name}, ${s.title}`} />
              ))}
            </div>
          ))}
        </div>
        {sides.map(({ side, kit }) => (
          <div key={side} className="kit-side site-g" style={groundVars(kit.ground)}>
            <dl className="kit-facts">
              <div>
                <dt>Colours</dt>
                <dd>
                  <KitDiscs kit={kit} mode={mode} />
                </dd>
              </div>
              {FACTS.map(([name, of]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{of(kit)}</dd>
                </div>
              ))}
            </dl>
            <NextLink href={kitPath(kit.id)} className="site-btn" data-fill="">
              Open {kit.name}
            </NextLink>
          </div>
        ))}
      </div>
    </section>
  );
}
