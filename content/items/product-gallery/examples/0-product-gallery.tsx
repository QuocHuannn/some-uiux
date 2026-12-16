"use client";

import { useState } from "react";
import { ProductGallery, type ProductGalleryColor, type ProductGallerySize } from "@/components/ui/some-uiux/product-gallery/product-gallery";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Product Gallery";
export const flush = true;

/* Product shots drawn as SVG (crisp under the lens): a speckled stoneware vase in four glazes, three views each. */

type Glaze = { light: string; mid: string; dark: string; fleck: string };

/** A small fixed-seed generator so the speckles are the same on the server and in the browser. */
function flecks(seed: number, count: number, x0: number, y0: number, w: number, h: number, color: string) {
  let s = seed;
  const next = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  let out = "";
  for (let i = 0; i < count; i++) out += `<circle cx="${(x0 + next() * w).toFixed(1)}" cy="${(y0 + next() * h).toFixed(1)}" r="${(0.5 + next() * 1.4).toFixed(2)}" fill="${color}" opacity="${(0.35 + next() * 0.5).toFixed(2)}"/>`;
  return out;
}

const VASE = "M168 96h64c0 34-8 46-8 66 0 38 74 70 74 158 0 74-44 112-98 112s-98-38-98-112c0-88 74-120 74-158 0-20-8-32-8-66z";

function shot(g: Glaze, view: "front" | "rim" | "glaze", seed: number) {
  const defs = `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f0ea"/><stop offset="1" stop-color="#ddd7cc"/></linearGradient><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="${g.dark}"/><stop offset="0.38" stop-color="${g.light}"/><stop offset="0.62" stop-color="${g.mid}"/><stop offset="1" stop-color="${g.dark}"/></linearGradient><clipPath id="c"><path d="${VASE}"/></clipPath></defs>`;
  let body = "";
  if (view === "front") {
    body = `<rect width="400" height="500" fill="url(#bg)"/><rect y="432" width="400" height="68" fill="#cfc8bb"/><ellipse cx="200" cy="434" rx="116" ry="12" fill="#000" opacity="0.14"/><path d="${VASE}" fill="url(#g)"/><g clip-path="url(#c)">${flecks(seed, 150, 100, 96, 200, 340, g.fleck)}<path d="M150 230c-24 40-30 100-14 170" stroke="#fff" stroke-width="10" fill="none" opacity="0.18" stroke-linecap="round"/><rect x="100" y="404" width="200" height="40" fill="#cbb89a"/></g><ellipse cx="200" cy="96" rx="32" ry="7" fill="${g.dark}"/><ellipse cx="200" cy="96" rx="25" ry="4.5" fill="#1d1a17" opacity="0.7"/>`;
  } else if (view === "rim") {
    body = `<rect width="400" height="500" fill="url(#bg)"/><path d="M60 0h280c0 120-30 170-30 250s70 150 70 250H20c0-100 70-170 70-250S60 120 60 0z" fill="url(#g)"/><g>${flecks(seed + 7, 260, 30, 0, 340, 500, g.fleck)}</g><path d="M110 0v90c0 18 10 22 12 46 2 20 14 22 14 4v-40c0-16 8-20 8-40V0z" fill="${g.light}" opacity="0.55"/><path d="M250 0v60c0 14 8 18 9 34 1 14 12 16 12 2V0z" fill="${g.light}" opacity="0.45"/><path d="M84 140c-10 120 0 260 40 360" stroke="#fff" stroke-width="16" fill="none" opacity="0.15" stroke-linecap="round"/>`;
  } else {
    body = `<rect width="400" height="500" fill="${g.mid}"/><rect width="400" height="500" fill="url(#g)" opacity="0.6"/><path d="M0 330c60-24 120 8 200-6s140-30 200-8v184H0z" fill="#cbb89a"/><path d="M0 330c60-24 120 8 200-6s140-30 200-8v14c-60-18-120-4-200 10S60 330 0 352z" fill="${g.dark}" opacity="0.7"/>${flecks(seed + 13, 320, 0, 0, 400, 500, g.fleck)}`;
  }
  return `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">${defs}${body}</svg>`)}`;
}

const GLAZES: { value: string; label: string; glaze: Glaze; soldOut?: boolean }[] = [
  { value: "sea-glass", label: "Sea glass", glaze: { light: "#cfe3da", mid: "#9cc2b4", dark: "#5f8a7c", fleck: "#3b3128" } },
  { value: "ash", label: "Ash", glaze: { light: "#ece8e0", mid: "#c9c2b5", dark: "#8f877a", fleck: "#2f2a25" } },
  { value: "ember", label: "Ember", glaze: { light: "#e6a47c", mid: "#c26a3d", dark: "#7d3a1c", fleck: "#2a1810" } },
  { value: "ink", label: "Ink", glaze: { light: "#6c7b93", mid: "#3e4b62", dark: "#1f2736", fleck: "#d9d2c3" } },
];

const COLORS: ProductGalleryColor[] = GLAZES.map((c, i) => ({
  value: c.value,
  label: c.label,
  swatch: `linear-gradient(135deg, ${c.glaze.light}, ${c.glaze.dark})`,
  soldOut: c.soldOut,
  images: [
    { src: shot(c.glaze, "front", 11 + i), alt: `Stoneware vase in ${c.label.toLowerCase()} glaze, from the front` },
    { src: shot(c.glaze, "rim", 23 + i), alt: `Close-up of the ${c.label.toLowerCase()} glaze running from the rim` },
    { src: shot(c.glaze, "glaze", 37 + i), alt: `Speckles in the ${c.label.toLowerCase()} glaze where it meets the bare clay foot` },
  ],
}));

const SIZES: ProductGallerySize[] = [
  { value: "s", label: "18 cm", soldOut: ["ink"] },
  { value: "m", label: "26 cm" },
  { value: "l", label: "34 cm", soldOut: ["ember", "ash"] },
];

export default function ProductGalleryExample() {
  const [picked, setPicked] = useState<string | null>(null);
  const [lens, setLens] = useState(true);
  const [color, setColor] = useState("sea-glass");
  return (
    <>
      <div className="mx-auto w-full max-w-4xl px-4 py-8">
        <ProductGallery
          label="Tall speckled vase"
          colors={COLORS}
          sizes={SIZES}
          size={picked}
          onSizeChange={setPicked}
          onColorChange={setColor}
          magnifier={lens}
          header={
            <div>
              <h3 className="text-xl font-semibold tracking-tight">Tall speckled vase</h3>
              <p className="mt-1 text-base tabular-nums">€64</p>
              <p className="mt-2 text-sm text-muted-foreground">Wheel-thrown stoneware, dipped twice so the glaze breaks over the shoulder. Each one is a little different.</p>
            </div>
          }
          footer={
            <div className="flex flex-col gap-2">
              <Button disabled={!picked} className="w-full">
                {picked ? "Add to basket" : "Choose a size"}
              </Button>
              <p className="text-xs text-muted-foreground">Packed in paper, ships within a week.</p>
            </div>
          }
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Lens">
            <Switch checked={lens} onCheckedChange={setLens} label="Magnify on hover" />
          </PanelRow>
          <PanelRow label="Picked">
            <span className="text-[13px] text-muted-foreground">
              {GLAZES.find((g) => g.value === color)?.label}, {SIZES.find((s) => s.value === picked)?.label ?? "no size"}
            </span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
