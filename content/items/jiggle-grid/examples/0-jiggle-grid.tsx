"use client";

import { useState } from "react";
import { BookOpen, Calculator, CalendarDays, Camera, CloudSun, FolderOpen, Headphones, Inbox, ListChecks, Map, NotebookPen, Settings, Sprout, Timer, Wallet } from "lucide-react";
import { JiggleGrid, type JiggleItem } from "@/components/ui/some-uiux/jiggle-grid/jiggle-grid";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Jiggle Grid";
export const flush = true;

const TONES = ["bg-chart-1 text-white", "bg-chart-3 text-white", "bg-chart-4 text-neutral-900", "bg-chart-5 text-white", "bg-card text-foreground", "bg-primary text-primary-foreground"];

const START: JiggleItem[] = [
  { id: "inbox", label: "Inbox", icon: <Inbox /> },
  { id: "calendar", label: "Calendar", icon: <CalendarDays /> },
  { id: "notes", label: "Notes", icon: <NotebookPen /> },
  { id: "camera", label: "Camera", icon: <Camera /> },
  { id: "weather", label: "Weather", icon: <CloudSun /> },
  { id: "map", label: "Map", icon: <Map /> },
  { id: "files", label: "Files", icon: <FolderOpen /> },
  { id: "tasks", label: "Tasks", icon: <ListChecks /> },
  { id: "listen", label: "Listen", icon: <Headphones /> },
  { id: "wallet", label: "Wallet", icon: <Wallet /> },
  { id: "garden", label: "Garden", icon: <Sprout /> },
  { id: "timer", label: "Timer", icon: <Timer /> },
  { id: "reader", label: "Reader", icon: <BookOpen /> },
  { id: "sums", label: "Sums", icon: <Calculator /> },
  { id: "settings", label: "Settings", icon: <Settings /> },
].map((item, i) => ({ ...item, tone: TONES[(i * 5) % TONES.length] }));

export default function JiggleGridExample() {
  const [items, setItems] = useState(START);
  const [opened, setOpened] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  return (
    <>
      <div className="flex flex-col items-center gap-3 px-4 py-8">
        <JiggleGrid key={round} items={items} onItemsChange={setItems} onOpen={(item) => setOpened(item.label)} label="Home screen" className="max-w-[360px]" />
        <p className="min-h-4 text-xs text-muted-foreground" aria-live="polite">
          {opened ? `Opened ${opened}.` : ""}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Tiles">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setItems(START);
                setOpened(null);
                setRound((r) => r + 1);
              }}
            >
              Put everything back
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
