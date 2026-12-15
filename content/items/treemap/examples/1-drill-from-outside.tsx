"use client";

import { useMemo, useState } from "react";
import { Treemap } from "@/components/ui/some-uiux/treemap/treemap";
import { cn } from "@/lib/some-uiux/utils";
import { treeOf } from "./data";

export const title = "Drill from outside";

const money = (v: number) => (v >= 1000 ? `$${(v / 1000).toFixed(1)}M` : `$${Math.round(v)}k`);

/** focus is controlled: the region buttons and the treemap's own breadcrumb drive the same zoom. One depth, no shading. */
export default function DrillFromOutsideExample() {
  const data = useMemo(() => treeOf("revenue"), []);
  const [focus, setFocus] = useState("all");
  const regions = [{ id: "all", label: "All" }, ...(data.children ?? []).map((r) => ({ id: r.id, label: r.label }))];
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Zoom to a region">
        {regions.map((r) => (
          <button
            key={r.id}
            type="button"
            aria-pressed={focus === r.id}
            onClick={() => setFocus(r.id)}
            className={cn(
              "h-7 cursor-pointer rounded-full border px-2.5 text-[12.5px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              focus === r.id ? "border-foreground/40 bg-muted text-foreground" : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {r.label}
          </button>
        ))}
      </div>
      <Treemap data={data} label="Annual revenue" format={money} focus={focus} onFocusChange={setFocus} height={300} />
    </div>
  );
}
