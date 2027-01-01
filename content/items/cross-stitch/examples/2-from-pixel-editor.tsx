"use client";

import { useId, useState } from "react";
import { CrossStitch } from "@/components/ui/some-uiux/cross-stitch/cross-stitch";
import { Input } from "@/components/ui/some-uiux/input";
import { PixelEditor, readPixels, type PixelColor } from "@/components/ui/some-uiux/pixel-editor/pixel-editor";

export const title = "From Pixel Editor";

const THREADS: PixelColor[] = [
  { name: "Cobalt", value: "#2b4c9b" },
  { name: "Sky", value: "#7fa6dd" },
  { name: "Tomato", value: "#cf4332" },
  { name: "Lemon", value: "#efbd3c" },
  { name: "Basil", value: "#4f7c3c" },
];
const NAMES = Object.fromEntries(THREADS.map((t) => [t.value, t.name]));
const TEAPOT = readPixels(
  [
    "................",
    ".......r........",
    "......rrr.......",
    "....bbbbbbb.....",
    "...bssssssbb..bb",
    "bb.bbbbbbbbb.bb.",
    "b.bssbbbbbbbbbb.",
    "b.bsbbybbbybbb..",
    "b.bbbyyybyyybb..",
    "b.bbbbybbbybb...",
    "bbbbbbgbbbgbb...",
    "..bbbbbgbgbbb...",
    "...bbbbbgbbb....",
    "....bbbbbbb.....",
    "...bbbbbbbbb....",
    "................",
  ],
  { b: "#2b4c9b", s: "#7fa6dd", r: "#cf4332", y: "#efbd3c", g: "#4f7c3c" },
);

export default function FromPixelEditorExample() {
  const id = useId();
  const [pixels, setPixels] = useState(TEAPOT);
  const [name, setName] = useState("Bếp Lan");
  return (
    <div className="mx-auto grid w-full max-w-[860px] gap-6 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:gap-8">
      <div className="mx-auto w-full max-w-[320px] min-w-0">
        <PixelEditor label="Motif for the tea towel" palette={THREADS} previews={[]} value={pixels} onValueChange={setPixels} />
        <label htmlFor={id} className="mt-5 mb-1.5 block text-[13px] font-medium">
          Words under it
        </label>
        <Input id={id} value={name} maxLength={8} onChange={(e) => setName(e.target.value)} />
      </div>
      <CrossStitch pattern={{ pixels, cols: 16, names: NAMES }} text={name} textThread="#cf4332" minCols={38} alt="The motif you drew, sewn on a linen tea towel" seconds={3} />
    </div>
  );
}
