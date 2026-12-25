"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { indexMind, MindMap, type MindNode } from "@/components/ui/some-uiux/mind-map/mind-map";

export const title = "Kept by the page";
export const flush = true;

const LESSON: MindNode = {
  id: "volcano",
  text: "Volcanoes",
  children: [
    { id: "why", text: "Why they erupt", children: [{ id: "magma", text: "Magma rises" }, { id: "gas", text: "Gas wants out" }] },
    { id: "kinds", text: "Kinds", children: [{ id: "shield", text: "Shield: wide and gentle" }, { id: "strato", text: "Stratovolcano: steep, sudden" }, { id: "cinder", text: "Cinder cone" }] },
    { id: "live", text: "Living next to one", children: [{ id: "soil", text: "Good soil" }, { id: "warn", text: "Warning signs", children: [{ id: "quake", text: "Small quakes" }, { id: "swell", text: "The ground swells" }] }] },
  ],
};

export default function Example() {
  // As it would come from a server: nothing at first.
  const [saved, setSaved] = useState<MindNode>();
  const [map, setMap] = useState<MindNode>();
  useEffect(() => {
    const t = setTimeout(() => {
      setSaved(LESSON);
      setMap(LESSON);
    }, 700);
    return () => clearTimeout(t);
  }, []);
  const changed = map !== saved;
  return (
    <div className="mx-auto w-full max-w-5xl p-3 sm:p-6">
      <div className="mb-3 flex min-h-8 items-center justify-between gap-3 px-1">
        <p role="status" className="text-[13px] text-muted-foreground">
          {!map ? "Opening the lesson" : changed ? "Not saved yet" : `Saved, ${indexMind(map, false).size - 1} ideas`}
        </p>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" disabled={!changed} onClick={() => setMap(saved)}>
            Put back
          </Button>
          <Button variant="secondary" size="sm" disabled={!changed} onClick={() => setSaved(map)}>
            Save
          </Button>
        </div>
      </div>
      <MindMap label="Lesson about volcanoes" sides="right" height={460} readOnly={!map} value={map ?? { id: "volcano", text: "Opening…" }} onChange={setMap} />
    </div>
  );
}
