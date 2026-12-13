"use client";

import { useState } from "react";
import { Uploader, type UploadItem } from "@/components/ui/some-uiux/uploader/uploader";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Controlled";
export const flush = true;

export default function UploaderControlled() {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [sent, setSent] = useState(false);
  const busy = items.some((i) => i.status === "queued" || i.status === "uploading");
  const done = items.filter((i) => i.status === "done").length;
  const note = sent ? `Claim sent with ${done} receipt${done === 1 ? "" : "s"}.` : busy ? "Waiting for uploads to finish" : done ? `${done} receipt${done === 1 ? "" : "s"} ready` : "Add at least one receipt";
  return (
    <div className="mx-auto w-full max-w-[520px] px-4 py-10">
      <h3 className="text-[15px] font-semibold text-foreground">Travel expenses</h3>
      <p className="mt-1 mb-4 text-[13px] text-muted-foreground">Supplier visit to Hue, 2 to 4 Dec. Every line above $25 needs its receipt.</p>
      <Uploader
        items={items}
        onChange={(next) => {
          setItems(next);
          setSent(false);
        }}
        accept=".pdf,image/*"
        maxSize={10 * 1024 * 1024}
        maxFiles={8}
      />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button size="sm" variant="secondary" disabled={!done || busy || sent} onClick={() => setSent(true)}>
          Send claim
        </Button>
        <p role="status" className="text-[12.5px] text-muted-foreground">
          {note}
        </p>
      </div>
    </div>
  );
}
