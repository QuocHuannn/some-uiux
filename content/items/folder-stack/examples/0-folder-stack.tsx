"use client";

import { useState } from "react";
import { FolderStack, type FolderStackItem } from "@/components/ui/some-uiux/folder-stack/folder-stack";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Folder Stack";
export const flush = true;

const W = "/demo/workspace";

const WALK: FolderStackItem[] = [
  { id: "harbour", src: `${W}/harbour-morning.webp`, alt: "Wooden boats moored along a harbour wall at sunrise", title: "Harbour at six" },
  { id: "stalls", src: `${W}/market-stalls.webp`, alt: "Fruit and vegetable stalls under striped awnings", title: "Corner market" },
  { id: "bridge", src: `${W}/bridge-dusk.webp`, alt: "An old stone bridge lit by lamps over a dark river", title: "Bridge, blue hour" },
  { id: "window", src: `${W}/window-light.webp`, alt: "Morning light across a wooden desk by a tall window", title: "Back at the desk" },
  { id: "table", src: `${W}/kitchen-table.webp`, alt: "Coffee and an open laptop on a kitchen table", title: "Late breakfast" },
  { id: "notes", src: `${W}/notebook-flatlay.webp`, alt: "A notebook, pen and phone laid out on linen", title: "Route notes" },
];

export default function FolderStackExample() {
  const [hover, setHover] = useState(true);
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<FolderStackItem | null>(null);
  return (
    <>
      <div className="px-4 py-6">
        <FolderStack items={WALK} label="Saturday walk" openOnHover={hover} onOpenChange={setOpen} onPreview={setPreview} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Hover">
            <Switch checked={hover} onCheckedChange={setHover} label="Open on hover" />
          </PanelRow>
          <PanelRow label="Folder">
            <span className="text-[13px] text-muted-foreground">{open ? "Open" : "Closed"}</span>
          </PanelRow>
          <PanelRow label="Preview">
            <span className="text-[13px] text-muted-foreground">{preview ? preview.title : "None"}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
