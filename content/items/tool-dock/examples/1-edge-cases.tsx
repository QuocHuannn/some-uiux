"use client";

import { useState, type ReactNode } from "react";
import { ToolDock, type ToolDockItem } from "@/components/ui/some-uiux/tool-dock/tool-dock";
import { Glyphs } from "../glyphs";

export const title = "Edge cases";
export const flush = true;

const PLAIN: ToolDockItem[] = [
  { id: "select", label: "Select", icon: Glyphs.pointer, shortcut: "V" },
  { id: "pen", label: "Pen", icon: Glyphs.pen, shortcut: "P" },
  { id: "eraser", label: "Eraser", icon: Glyphs.eraser, shortcut: "E" },
  { id: "laser", label: "Laser pointer (presenting only)", icon: Glyphs.laser, disabled: true },
];

const WIDE: ToolDockItem[] = [
  { id: "select", label: "Select", icon: Glyphs.pointer },
  {
    id: "shapes",
    label: "Shapes",
    icon: Glyphs.square,
    items: [
      { id: "rectangle", label: "Rectangle", icon: Glyphs.square },
      { id: "ellipse", label: "Ellipse", icon: Glyphs.circle },
      { id: "triangle", label: "Triangle", icon: Glyphs.triangle },
      { id: "diamond", label: "Diamond", icon: Glyphs.diamond },
      { id: "star", label: "Star", icon: Glyphs.star },
      { id: "line", label: "Line", icon: Glyphs.line },
    ],
  },
  { id: "text", label: "Text", icon: Glyphs.text },
];

const MANY: ToolDockItem[] = [
  { id: "select", label: "Select and transform", icon: Glyphs.pointer, shortcut: "V" },
  { id: "pan", label: "Pan the canvas", icon: Glyphs.hand, shortcut: "Space" },
  { id: "frame", label: "Frame for a slide or a screen", icon: Glyphs.frame, shortcut: "F" },
  {
    id: "draw",
    label: "Freehand drawing",
    icon: Glyphs.pen,
    items: [
      { id: "pen", label: "Fine pen", icon: Glyphs.pen, shortcut: "P" },
      { id: "marker", label: "Highlighter marker", icon: Glyphs.marker, shortcut: "Shift+P" },
      { id: "eraser", label: "Eraser", icon: Glyphs.eraser, shortcut: "E" },
    ],
  },
  { id: "connector", label: "Connector with an arrow head", icon: Glyphs.arrow, shortcut: "Shift+L" },
  { id: "text", label: "Text box", icon: Glyphs.text, shortcut: "T" },
  { id: "image", label: "Upload an image from this device", icon: Glyphs.image, shortcut: "Mod+Shift+K", badge: 1240, badgeLabel: "waiting" },
  { id: "comment", label: "Comment threads", icon: Glyphs.comment, shortcut: "C", badge: 7, badgeLabel: "unread" },
];

function Row({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className="grid gap-1">
      <h3 className="text-[13px] font-semibold">{title}</h3>
      <p className="text-[12.5px] text-muted-foreground">{note}</p>
      <div className="flex justify-center pt-[92px]">{children}</div>
    </section>
  );
}

export default function EdgeCasesExample() {
  const [plain, setPlain] = useState<string | null>(null);
  const [wide, setWide] = useState("select");
  const [manyItems, setManyItems] = useState(MANY);
  const [many, setMany] = useState("marker");

  return (
    <div className="mx-auto grid w-full max-w-[600px] gap-8 px-3 py-6 sm:px-6">
      <Row title="Nothing selected, one tool unavailable" note={plain ? `Chose ${PLAIN.find((t) => t.id === plain)?.label}.` : "No tool is chosen yet; the laser is off outside a presentation."}>
        <ToolDock items={PLAIN} value={plain} onValueChange={setPlain} label="Drawing tools" />
      </Row>
      <Row title="A group wider than its dock" note="Six shapes do not fit over three slots, so the tray floats free above the dock.">
        <ToolDock items={WIDE} value={wide} onValueChange={setWide} label="Shape tools" />
      </Row>
      <Row title="Many tools, long names, big counts" note="Long names wrap in the label, counts cap at 99+, and a dock wider than the screen scrolls inside itself.">
        <ToolDock items={manyItems} value={many} onValueChange={setMany} onItemsChange={(next) => setManyItems(next)} label="Canvas tools" />
      </Row>
    </div>
  );
}
