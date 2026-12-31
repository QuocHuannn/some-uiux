"use client";

import { useState } from "react";
import { Circle, Eraser, Minus, MousePointer2, PenLine, Plus, StickyNote, Type } from "lucide-react";
import { NotchFrame, NotchHandle, NotchItem, type NotchSpot } from "@/components/ui/some-uiux/notch-frame/notch-frame";
import { ExamplePanel } from "@/components/docs/example-kit";
import { cn } from "@/lib/some-uiux/utils";

export const title = "A toolbar that docks anywhere";
export const flush = true;

const TOOLS = [
  { id: "select", label: "Select", icon: MousePointer2 },
  { id: "pen", label: "Pen", icon: PenLine },
  { id: "shape", label: "Shape", icon: Circle },
  { id: "text", label: "Text", icon: Type },
  { id: "note", label: "Note", icon: StickyNote },
  { id: "erase", label: "Eraser", icon: Eraser },
];

const NOTES = [
  { text: "Move the ticket desk to the left of the door", className: "top-[30%] left-[16%] -rotate-2 bg-amber-100 text-amber-950 dark:bg-amber-200" },
  { text: "Two benches fit under the window", className: "top-[52%] left-[44%] rotate-1 bg-sky-100 text-sky-950 dark:bg-sky-200" },
  { text: "Keep 1.2 m clear here", className: "top-[24%] left-[62%] rotate-2 bg-rose-100 text-rose-950 dark:bg-rose-200 max-sm:hidden" },
];

/** The board: dots, the walls of a lobby and the notes stuck on them. */
function FloorPlan({ zoom }: { zoom: number }) {
  return (
    <div className="size-full bg-[radial-gradient(color-mix(in_oklab,var(--foreground)_16%,transparent)_1px,transparent_1.5px)] bg-center" style={{ backgroundSize: `${zoom / 5}px ${zoom / 5}px` }}>
      <div className="relative grid size-full place-items-center transition-transform duration-200 ease-out motion-reduce:transition-none" style={{ transform: `scale(${zoom / 100})` }}>
        <svg aria-hidden="true" viewBox="0 0 640 300" fill="none" className="w-[74%] stroke-foreground/35 forced-colors:stroke-[CanvasText]" strokeWidth={5} strokeLinecap="square">
          <path d="M20 20H250M330 20H620V280H400M320 280H20V20M430 20V120M430 190V280M20 170H150" />
          <path strokeWidth={1.5} d="M250 20A80 80 0 0 0 330 100V20M400 280A80 80 0 0 0 320 200V280M430 120A70 70 0 0 1 500 190H430M470 40H600V80H470zM60 200H130V250H60z" />
        </svg>
        {NOTES.map((n) => (
          <p key={n.text} className={cn("absolute w-36 rounded-md p-3 text-[13px] leading-snug font-medium shadow-sm", n.className)}>
            {n.text}
          </p>
        ))}
      </div>
    </div>
  );
}

const tool = "grid size-9 place-items-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";

export default function MovableToolbarExample() {
  const [spot, setSpot] = useState<NotchSpot>({ side: "bottom", position: 0.5 });
  const [picked, setPicked] = useState("pen");
  const [zoom, setZoom] = useState(100);
  const upright = spot.side === "start" || spot.side === "end";
  return (
    <>
      <div className="bg-background p-3 sm:p-6">
        <NotchFrame role="group" aria-label="Floor plan board" radius={24} gap={8} className="h-[520px] [--su-notch-fill:var(--muted)]" backdrop={<FloorPlan zoom={zoom} />}>
          <NotchItem side={spot.side} position={spot.position} onMove={setSpot} sides={["start", "bottom", "end"]} inset={56}>
            <div role="toolbar" aria-label="Drawing tools" aria-orientation={upright ? "vertical" : "horizontal"} className={cn("flex items-center rounded-full border border-border bg-card p-1 shadow-sm", upright && "flex-col")}>
              <NotchHandle label="Move the toolbar" />
              {TOOLS.map((t) => (
                <button key={t.id} type="button" aria-label={t.label} aria-pressed={picked === t.id} onClick={() => setPicked(t.id)} className={cn(tool, picked === t.id && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground")}>
                  <t.icon aria-hidden="true" className="size-4" />
                </button>
              ))}
            </div>
          </NotchItem>
          <NotchItem side="top" align="start">
            <span className="flex h-10 items-center rounded-2xl pr-3 pl-2 text-[14px] font-medium text-foreground">Lobby, first floor</span>
          </NotchItem>
          <NotchItem side="top" align="end">
            <div role="group" aria-label="Zoom" className="flex h-10 items-center rounded-full">
              <button type="button" aria-label="Zoom out" className={tool} onClick={() => setZoom((z) => Math.max(50, z - 25))}>
                <Minus aria-hidden="true" className="size-4" />
              </button>
              <span aria-live="polite" className="w-11 text-center text-[13px] text-foreground tabular-nums">
                {zoom}%
              </span>
              <button type="button" aria-label="Zoom in" className={tool} onClick={() => setZoom((z) => Math.min(200, z + 25))}>
                <Plus aria-hidden="true" className="size-4" />
              </button>
            </div>
          </NotchItem>
        </NotchFrame>
      </div>
      <ExamplePanel>
        <p className="text-center text-[12px] text-muted-foreground">Drag the dotted grip along the edge or to another side, or focus it and use the arrow keys</p>
      </ExamplePanel>
    </>
  );
}
