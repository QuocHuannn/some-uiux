"use client";

import { useState, type ReactNode } from "react";
import { PageCurl } from "@/components/ui/some-uiux/page-curl/page-curl";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Lunch menu";

function Course({ heading, rows }: { heading: string; rows: [string, string, string][] }) {
  return (
    <div className="flex h-full flex-col gap-3 p-[10%] text-[clamp(9px,2.7cqw,13px)] [container-type:inline-size]">
      <h3 className="text-[1.3em] font-semibold">{heading}</h3>
      {rows.map(([name, note, price]) => (
        <div key={name} className="flex items-baseline gap-2">
          <span className="flex flex-col">
            <span className="font-medium">{name}</span>
            <span className="text-muted-foreground">{note}</span>
          </span>
          <span className="ml-auto tabular-nums">{price}</span>
        </div>
      ))}
    </div>
  );
}

const MENU: ReactNode[] = [
  <div key="c" className="flex h-full flex-col items-center justify-center gap-1 bg-muted p-[10%] text-center [container-type:inline-size]">
    <span className="text-[clamp(9px,3cqw,12px)] tracking-[0.2em] text-muted-foreground uppercase">Lunch</span>
    <span className="text-[clamp(16px,8cqw,28px)] font-semibold tracking-tight">Corner Kitchen</span>
    <span className="mt-2 h-px w-10 bg-border" />
  </div>,
  <Course key="s" heading="To start" rows={[["Charred leeks", "hazelnut, brown butter", "7"], ["Barley soup", "smoked ham hock", "6"], ["Pickled beets", "goat curd, dill", "7.5"]]} />,
  <Course key="m" heading="Mains" rows={[["Hake", "mussels, saffron broth", "16"], ["Mushroom pie", "mash, greens", "13"], ["Lamb shoulder", "flatbread, yoghurt", "17"]]} />,
  <div key="b" className="flex h-full flex-col justify-end gap-0.5 bg-muted p-[10%] text-[clamp(9px,2.6cqw,12px)] text-muted-foreground [container-type:inline-size]">
    <span className="font-medium text-foreground">Open 11:30 to 15:00</span>
    <span>Tuesday to Saturday</span>
  </div>,
];

export default function LunchMenuExample() {
  const [view, setView] = useState(0);
  return (
    <>
      <div className="mx-auto w-full max-w-[440px] py-6">
        <PageCurl label="Corner Kitchen lunch menu" pages={MENU} view={view} onViewChange={setView} hint="Open the menu" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Jump">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => setView(1)}>
                Mains
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setView(0)}>
                Close the menu
              </Button>
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
