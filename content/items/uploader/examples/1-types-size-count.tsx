"use client";

import { useState } from "react";
import { Uploader, type UploadItem } from "@/components/ui/some-uiux/uploader/uploader";

export const title = "Types, size and count";
export const flush = true;

const MB = 1024 * 1024;

// Rows a page might restore after a reload: one stored, two turned away by the rules, one that failed on the server.
function startingRows(): UploadItem[] {
  const row = (id: string, name: string, size: number, rest: Partial<UploadItem>): UploadItem => ({
    id,
    file: new File([], name),
    name,
    size,
    status: "done",
    progress: 100,
    ...rest,
  });
  return [
    row("lookbook", "menu-lookbook.pdf", 4.2 * MB, {}),
    row("raw", "plating-raw-07.cr3", 31 * MB, { status: "rejected", progress: 0, reason: "type", error: "Not an accepted type" }),
    row("hero", "dish-hero.png", 13.5 * MB, { status: "rejected", progress: 0, reason: "size", error: "Too large, max 10 MB" }),
    row("release", "photo-release.docx", 220 * 1024, { status: "failed", progress: 38, error: "The server timed out (504)" }),
  ];
}

export default function UploaderRules() {
  const [items] = useState(startingRows);
  return (
    <div className="mx-auto w-full max-w-[520px] px-4 py-10">
      <h3 className="text-[15px] font-semibold text-foreground">Autumn menu photos</h3>
      <p className="mt-1 mb-4 text-[13px] text-muted-foreground">Copperleaf Bistro, job 22. Send the signed quote, the mood photos and the dish list by 9 Dec.</p>
      <Uploader accept=".pdf,.docx,image/*" maxSize={10 * MB} maxFiles={6} defaultItems={items} />
    </div>
  );
}
