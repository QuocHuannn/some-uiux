"use client";

import { useLayoutEffect } from "react";
import { useSiteTheme } from "@/components/site/client-hooks";
import type { KitMode } from "@/content/kits";
import { Choices } from "./choices";
import { KitCompare } from "./kit-compare";
import type { KitView } from "./kit-data";
import { KitTile } from "./kit-tile";
import { useUrlQuery } from "./use-url-query";

/**
 * The kits on their grounds, and two of them side by side. `types`: with a choice of the kind of site above them. The choice,
 * the pictures' theme and the two compared are in the address (`type`, `mode`, `a`, `b`); without `mode` the pictures follow
 * the site's theme.
 */
export function KitWall({ kits, types, others }: { kits: KitView[]; types?: { id: string; label: string }[]; /** Kits for other kinds of site, under the ones asked for. */ others?: KitView[] }) {
  const { query, set, read, reader } = useUrlQuery();
  // The layout's script hid the unfiltered kits (html[data-filtered]) until the address is read and drawn.
  useLayoutEffect(() => {
    if (read) delete document.documentElement.dataset.filtered;
  }, [read]);
  const theme = useSiteTheme();
  const mode = (["light", "dark"] as const).find((m) => m === query.get("mode"));
  const type = types?.find((t) => t.id === query.get("type"))?.id ?? "all";
  const shown = kits.filter((k) => type === "all" || k.type === type);
  return (
    <>
      {reader}
      <div className="kit-bar">
        {types && types.length > 1 && (
          <div className="kit-slide">
            <Choices
              label="What are you building?"
              choices={[{ value: "all", label: "All kits", count: kits.length }, ...types.map((t) => ({ value: t.id, label: t.label }))]}
              value={type}
              onChange={(t) => set("type", t === "all" ? undefined : t)}
            />
          </div>
        )}
        <Choices<KitMode>
          label="Show the pages in"
          choices={[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
          value={mode ?? theme}
          onChange={(m) => set("mode", m)}
          className="ml-auto"
        />
      </div>
      {types && (
        <p role="status" className="sr-only">
          {shown.length} {shown.length === 1 ? "kit" : "kits"}
        </p>
      )}
      <ul aria-label="Style kits" className="kit-wall">
        {shown.map((k, i) => (
          <KitTile key={k.id} kit={k} mode={mode} first={i < 2} wide={shown.length === 1} />
        ))}
      </ul>
      {others && others.length > 0 && (
        <section aria-labelledby="other-kits" className="pt-(--site-section)">
          <h2 id="other-kits" className="site-h2 pb-5">
            Made for other sites
          </h2>
          <ul aria-labelledby="other-kits" className="kit-wall">
            {others.map((k) => (
              <KitTile key={k.id} kit={k} mode={mode} heading="h3" wide={others.length === 1} />
            ))}
          </ul>
        </section>
      )}
      {!others && kits.length > 1 && <KitCompare kits={kits} mode={mode ?? theme} a={query.get("a")} b={query.get("b")} onPick={set} />}
    </>
  );
}
