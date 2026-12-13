"use client";

/* eslint-disable @next/next/no-img-element -- demo preview */
import { useEffect, useRef, useState } from "react";
import { ImageCropper, type ImageCropperHandle } from "@/components/ui/some-uiux/image-cropper/image-cropper";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Image Cropper";

export default function ImageCropperExample() {
  const cropper = useRef<ImageCropperHandle>(null);
  const [preview, setPreview] = useState<{ url: string; size: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview.url);
  }, [preview]);

  const apply = async () => {
    if (!cropper.current) return;
    setBusy(true);
    try {
      const canvas = cropper.current.toCanvas({ maxSize: 1200 });
      const blob = await cropper.current.toBlob({ maxSize: 1200, type: "image/webp", quality: 0.9 });
      setPreview({ url: URL.createObjectURL(blob), size: canvas ? `${canvas.width}×${canvas.height}` : "" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-4 py-8">
      <ImageCropper ref={cropper} src="/demo/workspace/harbour-morning.webp" alt="Fishing boats in a harbour at sunrise" defaultAspect={16 / 9} />
      <div className="flex items-center gap-3 border-t pt-4">
        {preview ? (
          <img src={preview.url} alt="Cropped result" className="h-14 w-auto max-w-[120px] rounded-md border object-contain" />
        ) : (
          <span aria-hidden="true" className="h-14 w-24 rounded-md border border-dashed bg-muted/40" />
        )}
        <p role="status" className="min-w-0 flex-1 text-[12.5px] text-muted-foreground">
          {preview ? `Cropped to ${preview.size}, WebP.` : "Apply to export the crop."}
        </p>
        <Button size="sm" loading={busy} onClick={apply}>
          Apply
        </Button>
      </div>
    </div>
  );
}
