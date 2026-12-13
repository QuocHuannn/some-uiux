"use client";

import { useState } from "react";
import { PackageUpdates, type PackageData } from "@/components/ui/some-uiux/package-info/package-info";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "A batch of updates";

const PACKAGES: PackageData[] = [
  { name: "fast-slug", version: "4.0.2", nextVersion: "4.0.3", description: "Fixes slugs for titles with emoji." },
  { name: "@acme/date-kit", version: "^2.4.1", nextVersion: "3.0.0", notes: "addMonths now clamps to the last day of the month. Call sites updated." },
  { name: "csv-stream", version: "1.8.0", nextVersion: "1.9.0" },
  { name: "query-string-lite", version: "0.4.1", nextVersion: "0.5.0", advisory: { severity: "high", title: "Prototype pollution through crafted keys, fixed in 0.5.0" } },
  { name: "money-round", nextVersion: "1.1.0", description: "Half-to-even rounding for invoice totals." },
  { name: "legacy-tax-tables", version: "2.3.0", dev: true },
  { name: "type-check-runner", version: "5.6.0-beta.2", nextVersion: "5.6.0-rc.1", dev: true },
];

export default function PackageUpdatesExample() {
  const [installed, setInstalled] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[640px] py-4">
      <PackageUpdates
        title="package.json"
        packages={PACKAGES}
        actions={
          <Button size="sm" disabled={installed} onClick={() => setInstalled(true)}>
            {installed ? "Installed" : "Install"}
          </Button>
        }
      />
    </div>
  );
}
