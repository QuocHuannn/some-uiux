"use client";

import { useState } from "react";
import { Drawer } from "@/components/ui/some-uiux/drawer";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Snap points";
export const flush = true;

const STATIONS = [
  { name: "Harbour Street car park", detail: "4 of 6 free · 150 kW", away: "0.3 km" },
  { name: "Old Mill market", detail: "2 of 4 free · 50 kW", away: "0.8 km" },
  { name: "Riverside library", detail: "1 of 2 free · 22 kW", away: "1.1 km" },
  { name: "Northgate retail park", detail: "7 of 10 free · 300 kW", away: "1.6 km" },
  { name: "St Anne's leisure centre", detail: "All 4 busy · 50 kW", away: "2.0 km" },
  { name: "Canal wharf offices", detail: "3 of 3 free · 22 kW", away: "2.4 km" },
  { name: "Westfield park and ride", detail: "9 of 12 free · 150 kW", away: "3.1 km" },
  { name: "Station Road garage", detail: "1 of 2 free · 50 kW", away: "3.5 km" },
  { name: "Hillcrest hotel", detail: "2 of 2 free · 11 kW", away: "4.2 km" },
  { name: "Ring road services", detail: "11 of 16 free · 350 kW", away: "5.0 km" },
];

export default function DrawerSnapExample() {
  const [snap, setSnap] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div className="grid justify-items-center gap-2 px-4 py-10">
      <Drawer
        trigger={<Button variant="secondary">Chargers near me</Button>}
        title="Chargers near me"
        description={`${STATIONS.length} sites within 5 km, nearest first.`}
        snapPoints={[0.45, 0.92]}
        snap={snap}
        onSnapChange={setSnap}
        onOpenChange={(o) => o && setSnap(0)}
        footer={(close) => (
          <>
            <Button variant="ghost" onClick={close}>
              Close
            </Button>
            <Button disabled={!picked} onClick={close}>
              Get directions
            </Button>
          </>
        )}
      >
        <ul className="-mx-2 grid">
          {STATIONS.map((s) => (
            <li key={s.name}>
              <button
                type="button"
                aria-pressed={picked === s.name}
                onClick={() => setPicked(s.name)}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-muted aria-pressed:bg-muted focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring focus-visible:outline-solid"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-medium">{s.name}</span>
                  <span className="block text-[12.5px] text-muted-foreground">{s.detail}</span>
                </span>
                <span className="shrink-0 text-[12.5px] text-muted-foreground tabular-nums">{s.away}</span>
              </button>
            </li>
          ))}
        </ul>
      </Drawer>
      <p aria-live="polite" className="text-[12.5px] text-muted-foreground">
        {picked ? `Selected: ${picked}` : "Pull the handle up for the full list, or press it."}
      </p>
    </div>
  );
}
