"use client";

import { useState } from "react";
import { ColorBrush } from "@/components/ui/some-uiux/color-brush/color-brush";

export const title = "Something to find";

export default function SomethingToFindExample() {
  const [found, setFound] = useState(false);
  return (
    <div className="mx-auto grid w-full max-w-[680px] items-center gap-6 py-4 sm:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] sm:gap-8">
      <ColorBrush
        src="/demo/marketing/template-studio-landing/fox.webp"
        alt="A glazed ceramic fox sitting on a painted shelf"
        width={1000}
        height={1000}
        paintOn="press"
        brush={0.16}
        finishAt={0.6}
        onProgress={(s) => s === 0 && setFound(false)}
        onComplete={() => setFound(true)}
      />
      <div className="text-[15px] leading-6">
        <h3 className="text-lg leading-6 font-semibold text-balance">Guess the glaze</h3>
        <p className="mt-2 text-pretty text-muted-foreground">{found ? "Tenmoku, an iron glaze that breaks to rust where it runs thin. The shelf is a leftover pot of sea green." : "Every piece in the winter sale was photographed in black and white. Hold and brush to see what you would be taking home."}</p>
      </div>
    </div>
  );
}
