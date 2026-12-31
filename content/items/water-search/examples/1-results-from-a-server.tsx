"use client";

import { useCallback, useRef, useState } from "react";
import { WaterSearch, type WaterSearchItem } from "@/components/ui/some-uiux/water-search/water-search";
import { Switch } from "@/components/ui/some-uiux/switch";

export const title = "Results from a server, thousands of them";
export const flush = true;

const SHELVES = ["Ferns", "Mosses", "Orchids", "Grasses", "Herbs", "Climbers", "Bulbs", "Succulents"];
const FIRST = ["Silver", "Marsh", "Alpine", "River", "Golden", "Dwarf", "Night", "Meadow", "Coastal", "Red", "Wild", "Shade"];
const SECOND = ["fern", "sage", "moss", "lily", "thyme", "orchid", "sedge", "clover", "ivy", "iris", "mint", "tulip", "aloe", "reed", "violet"];
// 4,320 made-up plants, as a server would keep them.
const PLANTS: WaterSearchItem[] = FIRST.flatMap((a, i) => SECOND.flatMap((b, j) => Array.from({ length: 24 }, (_, n) => ({ id: `${i}-${j}-${n}`, label: n ? `${a} ${b} ${n + 1}` : `${a} ${b}`, hint: SHELVES[(i + j + n) % SHELVES.length] }))));
const POPULAR = PLANTS.filter((_, i) => i % 24 === 0 && (i / 24) % 5 < 2).slice(0, 40);

export default function ServerExample() {
  const [offline, setOffline] = useState(false);
  const down = useRef(false);
  const search = useCallback(async (query: string, signal: AbortSignal) => {
    await new Promise((done, stop) => {
      const timer = setTimeout(done, 500);
      signal.addEventListener("abort", () => (clearTimeout(timer), stop(new Error("aborted"))));
    });
    if (down.current) throw new Error("offline");
    const q = query.toLowerCase();
    return PLANTS.filter((p) => p.label.toLowerCase().includes(q)).slice(0, 300);
  }, []);
  return (
    <div className="grid gap-3 p-4 sm:p-6">
      <WaterSearch items={POPULAR} onSearch={search} label="Search the plant index" placeholder="Find a plant" color="chart-3" maxResults={100} />
      <label className="flex min-h-11 items-center gap-2.5 justify-self-center text-[13px] text-muted-foreground">
        <Switch
          checked={offline}
          onCheckedChange={(on) => {
            down.current = on;
            setOffline(on);
          }}
        />
        The server is down
      </label>
    </div>
  );
}
