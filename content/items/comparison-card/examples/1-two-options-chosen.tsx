"use client";

import { ComparisonCard, type ComparisonOption, type ComparisonRow } from "@/components/ui/some-uiux/comparison-card/comparison-card";

export const title = "Two options, chosen";

const OPTIONS: ComparisonOption[] = [
  { id: "managed", name: "Managed database", headline: "About $25 a month" },
  { id: "file", name: "File on the server", headline: "Free" },
];

const ROWS: ComparisonRow[] = [
  { id: "backups", label: "Daily backups", values: { managed: true, file: false } },
  { id: "writers", label: "Many writers at once", values: { managed: true, file: false } },
  { id: "setup", label: "Setup time", values: { managed: "10 minutes", file: "None" } },
  { id: "move", label: "Move later", values: { managed: "Export and import", file: "Copy one file" } },
];

export default function TwoOptionsChosenExample() {
  return (
    <div className="mx-auto flex w-full max-w-[680px] flex-col py-4">
      <ComparisonCard title="Database for the prototype" options={OPTIONS} rows={ROWS} recommendedId="file" value="managed" submitted />
    </div>
  );
}
