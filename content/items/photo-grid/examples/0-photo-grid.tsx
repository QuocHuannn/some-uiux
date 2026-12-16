"use client";

import { useState } from "react";
import { PhotoGrid, type GridPhoto } from "@/components/ui/some-uiux/photo-grid/photo-grid";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Photo Grid";
export const flush = true;

const S = "/demo/marketing/template-studio-landing";
const W = "/demo/workspace";

const SELECTS: GridPhoto[] = [
  { id: "p01", src: `${S}/boat.webp`, alt: "A white paper boat on dark water", width: 1000, height: 737, title: "Paper boat", detail: "Tank set · Feb 2" },
  { id: "p02", src: `${W}/harbour-morning.webp`, alt: "Fishing boats along a harbour wall at sunrise", width: 1200, height: 800, title: "Low tide", detail: "On location · Feb 4" },
  { id: "p03", src: `${S}/fox.webp`, alt: "A glazed ceramic fox on a teal shelf", width: 1000, height: 1000, title: "Fox, glazed", detail: "Product · Feb 5" },
  { id: "p04", src: `${S}/marble.webp`, alt: "White marble with dark veins and a gold seam", width: 778, height: 1000, title: "Seam", detail: "Macro · Feb 5" },
  { id: "p05", src: `${W}/market-stalls.webp`, alt: "Produce stalls under striped awnings", width: 1200, height: 800, title: "Saturday stalls", detail: "On location · Feb 7" },
  { id: "p06", src: `${S}/globe.webp`, alt: "A lighthouse figure inside a glass sphere", width: 778, height: 1000, title: "Snow globe, no snow", detail: "Product · Feb 9" },
  { id: "p07", src: `${S}/greenhouse.webp`, alt: "A lit glasshouse on a misty hill at dusk", width: 1000, height: 650, title: "Glasshouse", detail: "Long exposure · Feb 10" },
  { id: "p08", src: `${W}/bridge-dusk.webp`, alt: "A stone bridge with lamps reflected in a river", width: 1200, height: 800, title: "Five arches", detail: "On location · Feb 11" },
  { id: "p09", src: `${S}/ridges.webp`, alt: "Folded paper ridges in pink and violet light", width: 778, height: 1000, title: "Paper ridges", detail: "Set build · Feb 12" },
  { id: "p10", src: `${W}/window-light.webp`, alt: "A desk with a laptop by a tall window", width: 1200, height: 800, title: "North light", detail: "Interior · Feb 14" },
  { id: "p11", src: `${S}/desert.webp`, alt: "A sculpted sand dune lit warm from the side", width: 801, height: 1000, title: "Tabletop dune", detail: "Set build · Feb 15" },
  { id: "p12", src: `${W}/launch-cover.webp`, alt: "Folds of violet and pink silk", width: 1200, height: 800, title: "Silk drape", detail: "Texture · Feb 17" },
  { id: "p13", src: `${S}/prism.webp`, alt: "A prism splitting light into a rainbow on a white floor", width: 1344, height: 768, title: "Spectrum", detail: "Studio · Feb 18" },
  { id: "p14", src: `${W}/notebook-flatlay.webp`, alt: "A notebook, pen and phone on linen", width: 1200, height: 800, title: "Shot list", detail: "Flat lay · Feb 20" },
  { id: "p15", src: `${S}/room.webp`, alt: "An empty white studio with a stool and a softbox", width: 1344, height: 768, title: "Empty cyc", detail: "Studio · Feb 21" },
];

export default function PhotoGridExample() {
  const [cols, setCols] = useState(3);
  const [favs, setFavs] = useState(3);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <div className="mx-auto w-full max-w-[560px] px-4 py-8">
        <PhotoGrid
          title="February selects"
          photos={SELECTS}
          defaultFavorites={["p03", "p08", "p11"]}
          onColumnsChange={setCols}
          onFavoriteChange={(_, on) => setFavs((n) => n + (on ? 1 : -1))}
          onViewerChange={setOpen}
          className="h-[520px]"
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Columns">
            <span className="text-[13px] text-muted-foreground tabular-nums">{cols}</span>
          </PanelRow>
          <PanelRow label="Favourites">
            <span className="text-[13px] text-muted-foreground tabular-nums">{favs}</span>
          </PanelRow>
          <PanelRow label="Viewer">
            <span className="text-[13px] text-muted-foreground">{open ? SELECTS.find((p) => p.id === open)?.title : "Closed"}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
