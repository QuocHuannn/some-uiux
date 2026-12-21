"use client";

import { DownloadFold } from "@/components/ui/some-uiux/download-fold/download-fold";

export const title = "Real file";

// A same-origin file, fetched for real: progress comes from the response's Content-Length.
export default function DownloadFoldRealFile() {
  return (
    <div className="grid w-full justify-items-center px-4 pb-12">
      <DownloadFold href="/wallpapers/aurora-desktop.webp" filename="aurora-desktop.webp" detail="Wallpaper · WebP image" />
    </div>
  );
}
