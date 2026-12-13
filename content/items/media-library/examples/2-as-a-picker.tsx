"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { MediaPicker, type MediaAsset } from "@/components/ui/some-uiux/blocks/content/media-library";
import { MEDIA_ASSETS } from "../demo";

export const title = "As a picker";

export default function MediaPickerExample() {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<MediaAsset | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Choose cover image
      </Button>
      <span className="text-[13px] text-muted-foreground">{picked ? picked.name : "No image chosen"}</span>
      <MediaPicker open={open} onOpenChange={setOpen} assets={MEDIA_ASSETS} kind="image" selectedId={picked?.id ?? null} onPick={setPicked} onUpload={async () => {}} />
    </div>
  );
}
