"use client";

import { useLayoutEffect, type ReactNode } from "react";
import { NextLink } from "@/components/docs/next-link";
import { useSiteTheme } from "@/components/site/client-hooks";
import { Choices } from "@/components/site/take-head";
import type { KitMode } from "@/content/kits";
import { KitCompare } from "./kit-compare";
import type { KitView } from "./kit-data";
import { KitTile } from "./kit-tile";
import { useUrlQuery } from "./use-url-query";

/**
 * The kits on the shelf under the page's words, and two of them side by side. What is chosen is in the address: the pictures'
 * theme (`mode`, else the site's) and the two compared (`a`, `b`). An old address with a kind of site (`type`) still shows only
 * that kind; with one kit a kind, a choice of it would only hide seven.
 */
export function KitWall({ kits, types, others, children }: { kits: KitView[]; types?: { id: string; label: string }[]; /** Kits for other kinds of site, under the ones asked for. */ others?: KitView[]; /** The title and what a kit is. */ children: ReactNode }) {
  const { query, set, read, reader } = useUrlQuery();
  // The layout's script hid the unfiltered kits (html[data-filtered]) until the address is read and drawn.
  useLayoutEffect(() => {
    if (read) delete document.documentElement.dataset.filtered;
  }, [read]);
  const theme = useSiteTheme();
  const mode = (["light", "dark"] as const).find((m) => m === query.get("mode"));
  const type = types?.find((t) => t.id === query.get("type"));
  const shown = type ? kits.filter((k) => k.type === type.id) : kits;
  return (
    <>
      {reader}
      <header className="shelf-head">
        {children}
        <div className="shelf-side">
          <span aria-hidden="true">Show in</span>
          <Choices<KitMode>
            label="Show in"
            items={[
              { id: "light", title: "Light" },
              { id: "dark", title: "Dark" },
            ]}
            value={mode ?? theme}
            onChange={(m) => set("mode", m)}
          />
          {others ? (
            <NextLink href="/start" className="site-btn" data-small="">
              All style kits
            </NextLink>
          ) : (
            <a href="#compare" className="site-btn" data-small="">
              Compare two
            </a>
          )}
        </div>
      </header>
      {type && (
        <p role="status" className="flex items-center gap-4 pb-3 text-[1.0625rem]">
          Only kits for: {type.label}
          <button type="button" className="site-btn" data-small="" onClick={() => set("type", undefined)}>
            Show all {kits.length}
          </button>
        </p>
      )}
      <ul aria-label="Style kits" className="shelf kit-wall">
        {shown.map((k, i) => (
          <KitTile key={k.id} kit={k} mode={mode} first={i < 3} big={shown.length === 1} />
        ))}
      </ul>
      {others && others.length > 0 && (
        <section aria-labelledby="other-kits" className="kit-next">
          <h2 id="other-kits" className="site-h2">
            For other sites
          </h2>
          <ul aria-labelledby="other-kits" className="shelf">
            {others.map((k) => (
              <KitTile key={k.id} kit={k} mode={mode} heading="h3" />
            ))}
          </ul>
        </section>
      )}
      {!others && kits.length > 1 && <KitCompare kits={kits} mode={mode ?? theme} a={query.get("a")} b={query.get("b")} onPick={set} />}
    </>
  );
}
