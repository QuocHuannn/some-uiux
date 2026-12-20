"use client";

import { useState } from "react";
import { PatchBay, type PatchRoute } from "@/components/ui/some-uiux/patch-bay/patch-bay";

export const title = "Patch Bay";

const INPUTS = [
  { value: "host", label: "Host mic" },
  { value: "guest", label: "Guest mic" },
  { value: "caller", label: "Phone caller" },
  { value: "bed", label: "Music bed" },
];

const OUTPUTS = [
  { value: "stream", label: "Live stream" },
  { value: "record", label: "Recording" },
  { value: "phones", label: "Host phones" },
  { value: "return", label: "Caller return" },
];

const START: PatchRoute[] = [
  ["host", "stream"],
  ["host", "record"],
  ["guest", "stream"],
  ["guest", "record"],
  ["bed", "stream"],
];

export default function PatchBayExample() {
  const [routes, setRoutes] = useState<PatchRoute[]>(START);
  const live = new Set(routes.filter((r) => r[1] === "stream").map((r) => r[0]));
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-14">
      <section aria-labelledby="pb-title" className="grid w-full max-w-md gap-4">
        <div className="flex items-baseline justify-between gap-3">
          <h3 id="pb-title" className="text-[14px] font-medium">
            Studio B routing
          </h3>
          <span className="text-[12.5px] text-muted-foreground">{live.size ? `${live.size} on air` : "Nothing on air"}</span>
        </div>
        <PatchBay
          label="Studio B routing"
          sources={INPUTS}
          destinations={OUTPUTS}
          sourcesLabel="Inputs"
          destinationsLabel="Outputs"
          value={routes}
          onValueChange={setRoutes}
          canPatch={(from, to) => (from === "caller" && to === "return" ? "The caller would hear their own voice back. Send them the host and guest instead." : true)}
        />
      </section>
    </div>
  );
}
