"use client";

import { useState } from "react";
import { PixelEditor, pixelsToPng, readPixels } from "@/components/ui/some-uiux/pixel-editor/pixel-editor";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Pixel Editor";

const FERN = readPixels(
  [
    "................",
    ".......gg.......",
    "...gg..gg..gg...",
    "..gggg.gg.gggg..",
    "..gggggggggggg..",
    "....gggggggg....",
    ".gggg.gggg.gggg.",
    "gggggggggggggggg",
    ".gg.gggggggg.gg.",
    "......gggg......",
    ".......gg.......",
    "...kkkkkkkkkk...",
    "...krrrrrrrrk...",
    "....krrrrrrk....",
    "....krrrrrrk....",
    ".....kkkkkk.....",
  ],
  { g: "#3f9142", k: "#1f2430", r: "#c8452f" },
);

export default function PixelEditorExample() {
  const [pixels, setPixels] = useState(FERN);
  return (
    <div className="mx-auto w-full max-w-[560px] py-4">
      <PixelEditor
        label="Icon for the plant room"
        value={pixels}
        onValueChange={setPixels}
        defaultMirror
        previews={[16, 32, 64]}
      >
        <Button
          variant="secondary"
          size="sm"
          className="self-start"
          onClick={() => {
            const a = document.createElement("a");
            a.href = pixelsToPng(pixels, 16, 32);
            a.download = "plant-room.png";
            a.click();
          }}
        >
          Download PNG
        </Button>
      </PixelEditor>
    </div>
  );
}
