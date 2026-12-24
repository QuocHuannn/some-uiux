"use client";

import { ChoiceGroup } from "@/components/docs/gallery-controls";
import { useSiteTheme } from "@/components/site/client-hooks";
import type { KitMode } from "@/content/kits";
import type { KitCardData } from "@/lib/kits";
import { KitCard } from "./kit-card";
import { useUrlQuery } from "./use-url-query";

/**
 * The kits as cards. `types`: with a choice of the kind of site above them. The choice and the pictures' theme are in the
 * address (`type`, `mode`); without `mode` the pictures follow the site's theme.
 */
export function KitWall({ kits, types }: { kits: KitCardData[]; types?: { id: string; label: string }[] }) {
  const { query, set, reader } = useUrlQuery();
  const theme = useSiteTheme();
  const mode = (["light", "dark"] as const).find((m) => m === query.get("mode"));
  const type = types?.find((t) => t.id === query.get("type"))?.id ?? "all";
  const shown = kits.filter((k) => type === "all" || k.type === type);
  return (
    <div className="flex flex-col gap-7">
      {reader}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        {types && types.length > 1 ? (
          <ChoiceGroup
            look="chips"
            label="What are you building?"
            choices={[{ value: "all", label: "All", count: kits.length }, ...types.map((t) => ({ value: t.id, label: t.label, count: kits.filter((k) => k.type === t.id).length }))]}
            value={type}
            fallback="all"
            onChange={(t) => set("type", t === "all" ? undefined : t)}
            className="flex-wrap"
          />
        ) : (
          <span />
        )}
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className="text-[13px] text-muted-foreground">
            Preview in
          </span>
          {/* `fallback` is the choice itself: neither theme narrows anything. */}
          <ChoiceGroup<KitMode>
            label="Preview in"
            choices={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ]}
            value={mode ?? theme}
            fallback={mode ?? theme}
            onChange={(m) => set("mode", m)}
          />
        </div>
      </div>
      {types && (
        <p role="status" className="sr-only">
          {shown.length} {shown.length === 1 ? "kit" : "kits"}
        </p>
      )}
      <ul aria-label="Style kits" className="grid gap-x-6 gap-y-9 sm:grid-cols-2">
        {shown.map((k, i) => (
          <KitCard key={k.id} kit={k} mode={mode} first={i < 2} />
        ))}
      </ul>
    </div>
  );
}
