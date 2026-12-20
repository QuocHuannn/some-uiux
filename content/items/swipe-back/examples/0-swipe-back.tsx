"use client";

import { useState } from "react";
import { SwipeBack, SwipeBackButton } from "@/components/ui/some-uiux/swipe-back/swipe-back";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Swipe Back";
export const flush = true;

type Plant = { id: string; name: string; latin: string; water: string; light: string; note: string; leaf: string; pot: string };

const PLANTS: Plant[] = [
  { id: "fern", name: "Bird's nest fern", latin: "Asplenium nidus", water: "Every 5 days", light: "Bright, no direct sun", note: "Water around the crown, not into it. Loves the bathroom shelf.", leaf: "#3f8f5a", pot: "#c97b5a" },
  { id: "pilea", name: "Chinese money plant", latin: "Pilea peperomioides", water: "Weekly", light: "Bright window", note: "Turn the pot a quarter each week so it grows straight. Pass the pups on to friends.", leaf: "#5aa35f", pot: "#e6d3b3" },
  { id: "cactus", name: "Bunny ear cactus", latin: "Opuntia microdasys", water: "Every 3 weeks", light: "Full sun", note: "Let the soil dry right out. Handle with tongs: the fuzz is barbed.", leaf: "#7fa95b", pot: "#8a9bb0" },
  { id: "calathea", name: "Rattlesnake plant", latin: "Calathea lancifolia", water: "Every 4 days", light: "Shade", note: "Rain water or filtered water keeps the leaf edges from browning.", leaf: "#4c7a3d", pot: "#2f3a4a" },
];

/** A potted plant, drawn: pot, soil line and a few leaves in the plant's colour. */
function PlantArt({ plant, className }: { plant: Plant; className?: string }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={className}>
      <rect width="120" height="120" rx="18" className="fill-muted" />
      <path d="M60 78C42 70 30 50 34 34c14 4 24 22 26 44Z" fill={plant.leaf} />
      <path d="M60 78c18-8 30-28 26-44-14 4-24 22-26 44Z" fill={plant.leaf} opacity="0.85" />
      <path d="M60 80c-4-20 0-44 0-56 6 14 6 36 0 56Z" fill={plant.leaf} opacity="0.7" />
      <path d="M38 78h44l-6 26H44Z" fill={plant.pot} />
      <rect x="35" y="74" width="50" height="8" rx="3" fill={plant.pot} />
    </svg>
  );
}

function List({ onPick }: { onPick: (p: Plant) => void }) {
  return (
    <div className="p-4">
      <h3 className="px-1 pt-2 pb-3 text-2xl font-semibold tracking-tight">Plant shelf</h3>
      <ul className="flex flex-col">
        {PLANTS.map((p) => (
          <li key={p.id} className="border-t border-border first:border-t-0">
            <button type="button" onClick={() => onPick(p)} className={cn("flex w-full items-center gap-3 rounded-xl px-1 py-2.5 text-left transition-colors hover:bg-muted", focusRing)}>
              <PlantArt plant={p} className="size-14 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{p.name}</span>
                <span className="block truncate text-[12px] text-muted-foreground">Water: {p.water.toLowerCase()}</span>
              </span>
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 text-muted-foreground rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 3.5 10.5 8 6 12.5" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function SwipeBackExample() {
  const [plant, setPlant] = useState<Plant | null>(null);
  const [shownPlant, setShownPlant] = useState<Plant>(PLANTS[0]!);
  const [arrow, setArrow] = useState(true);
  return (
    <>
      <div className="flex flex-col items-center gap-3 px-4 py-8">
        <SwipeBack
          open={plant !== null}
          onBack={() => setPlant(null)}
          arrow={arrow}
          className="h-[520px] w-full max-w-[360px] shadow-lg"
          behind={
            <List
              onPick={(p) => {
                setShownPlant(p);
                setPlant(p);
              }}
            />
          }
        >
          <div className="flex min-h-full flex-col p-4">
            <SwipeBackButton>Plant shelf</SwipeBackButton>
            <PlantArt plant={shownPlant} className="mt-3 aspect-square w-full" />
            <h3 className="mt-4 text-2xl font-semibold tracking-tight">{shownPlant.name}</h3>
            <p className="text-sm text-muted-foreground italic">{shownPlant.latin}</p>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
              <div className="rounded-xl bg-muted px-3 py-2">
                <dt className="text-muted-foreground">Water</dt>
                <dd className="font-medium">{shownPlant.water}</dd>
              </div>
              <div className="rounded-xl bg-muted px-3 py-2">
                <dt className="text-muted-foreground">Light</dt>
                <dd className="font-medium">{shownPlant.light}</dd>
              </div>
            </dl>
            <p className="mt-3 text-[13px] leading-relaxed">{shownPlant.note}</p>
          </div>
        </SwipeBack>
        <p className="text-xs text-muted-foreground">Open a plant, then drag from the left edge of the card.</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Arrow">
            <Switch checked={arrow} onCheckedChange={setArrow} label="Show the arrow that follows the finger" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
