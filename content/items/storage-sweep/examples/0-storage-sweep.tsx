"use client";

import { useState } from "react";
import { StorageSweep, type StorageItem } from "@/components/ui/some-uiux/storage-sweep/storage-sweep";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Storage Sweep";

const ITEMS: StorageItem[] = [
  { id: "photos", label: "Photos and video", detail: "4,218 items", size: 82.4 },
  { id: "projects", label: "Project files", detail: "Last opened today", size: 46.7 },
  { id: "apps", label: "Apps", size: 31.9 },
  { id: "builds", label: "Build caches", detail: "Made again on the next build", size: 24.6, clearable: true },
  { id: "downloads", label: "Installers in Downloads", detail: "Already installed, oldest from March", size: 13.2, clearable: true },
  { id: "previews", label: "Video previews", detail: "Drawn again when you open a clip", size: 7.8, clearable: true },
];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function StorageSweepExample() {
  const [items, setItems] = useState(ITEMS);
  const [fails, setFails] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[540px] py-4">
      <StorageSweep
        title="Studio laptop"
        items={items}
        capacity={256}
        onClear={async (ids) => {
          await wait(900);
          if (fails) throw new Error("Another app is using these files. Close it and try again.");
          setItems((all) => all.filter((i) => !ids.includes(i.id)));
        }}
        onRescan={async () => {
          await wait(1800);
          // A build has run since: its caches are back, smaller.
          setItems((all) => ITEMS.flatMap((i) => all.find((a) => a.id === i.id) ?? (i.id === "builds" ? { ...i, size: 6.1 } : [])));
        }}
      />
      <ExamplePanel>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => setItems(ITEMS)}>
            Put everything back
          </Button>
          <Button size="sm" variant="secondary" aria-pressed={fails} className={fails ? PRESSED : UNPRESSED} onClick={() => setFails(!fails)}>
            Clearing fails
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
