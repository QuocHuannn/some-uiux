"use client";

import { ReleasePath } from "@/components/ui/some-uiux/blocks/marketing/release-path";
import { RELEASES, TEAMS } from "../data";

export const title = "As a list";

export default function AsAListExample() {
  return (
    <div className="mx-auto w-full max-w-2xl py-4">
      <p className="mb-6 text-sm text-muted-foreground">
        Under 640px wide, on short screens and under reduced motion the line stands upright with every artefact inline. Tap a release to pick it and the counter follows. The server renders this too, before JavaScript runs.
      </p>
      <ReleasePath layout="list" as="h3" entries={RELEASES} metric={{ label: "Teams on 2.x", values: TEAMS, format: (n) => n.toLocaleString("en-US") }} />
    </div>
  );
}
