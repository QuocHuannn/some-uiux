"use client";

import { useState } from "react";
import { PixelEditor, readPixels, type PixelColor } from "@/components/ui/some-uiux/pixel-editor/pixel-editor";

export const title = "A cross-stitch pattern";

const THREADS: PixelColor[] = [
  { name: "Navy", value: "#26375c" },
  { name: "Cornflower", value: "#6f93d2" },
  { name: "Red", value: "#b5343c" },
  { name: "Straw", value: "#e2b84c" },
  { name: "Moss", value: "#6d7f3a" },
];
const [N, C, R, S, M] = THREADS.map((t) => t.value) as [string, string, string, string, string];
const BORDER = readPixels(
  [
    "n.n.n.n.n.n.n.n.n.n.n.n",
    ".n.n.n.n.n.n.n.n.n.n.n.",
    ".......................",
    "...r...m...c...m...r...",
    "..rrr..m..ccc..m..rrr..",
    ".rrsrr.m.ccscc.m.rrsrr.",
    "..rrr.mmm.ccc.mmm.rrr..",
    "...r...m...c...m...r...",
    "...m...m...m...m...m...",
    "...mm.mmm.mmm.mmm.mm...",
    "....mmm.mmm.mmm.mmm....",
    ".......................",
    ".n.n.n.n.n.n.n.n.n.n.n.",
    "n.n.n.n.n.n.n.n.n.n.n.n",
  ],
  { n: N, c: C, r: R, s: S, m: M },
);

export default function CrossStitchExample() {
  const [pixels, setPixels] = useState(BORDER);
  const counts = THREADS.map((t) => ({ ...t, n: pixels.filter((p) => p === t.value).length }));
  return (
    <div className="mx-auto w-full max-w-[620px] py-4">
      <PixelEditor label="Tea towel border" cols={23} rows={14} paper="#f4efe4" palette={THREADS} previews={[]} value={pixels} onValueChange={setPixels}>
        <dl className="grid gap-1 border-t border-border pt-3 text-[13px] leading-5">
          {counts.map((c) => (
            <div key={c.name} className="flex justify-between gap-4">
              <dt className="text-muted-foreground">{c.name}</dt>
              <dd className="m-0 tabular-nums">
                {c.n} <span className="sr-only">stitches</span>
              </dd>
            </div>
          ))}
        </dl>
      </PixelEditor>
    </div>
  );
}
