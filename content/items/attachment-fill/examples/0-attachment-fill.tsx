"use client";

import { useEffect, useRef, useState } from "react";
import { AttachmentFill, type FillAttachment } from "@/components/ui/some-uiux/attachment-fill/attachment-fill";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Attachment Fill";

const START: FillAttachment[] = [
  { id: "trap", name: "under-the-sink.jpg", src: "/demo/frontdesk/trade-plumbing.webp", progress: 1 },
  { id: "kitchen", name: "kitchen-wide.jpg", src: "/demo/workspace/kitchen-table.webp", progress: 0.62 },
  { id: "invoice", name: "last-repair.pdf", progress: 0.35 },
  { id: "window", name: "wet-sill.jpg", src: "/demo/workspace/window-light.webp", progress: 0.4, status: "failed", error: "The connection dropped" },
];

/** Stands in for a server: every upload moves on a little, four times a second. */
export default function AttachmentFillExample() {
  const [files, setFiles] = useState(START);
  const urls = useRef<string[]>([]);
  const busy = files.some((f) => f.status !== "failed" && f.progress < 1);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setFiles((all) => all.map((f, i) => (f.status === "failed" || f.progress >= 1 ? f : { ...f, progress: Math.min(1, f.progress + 0.035 + (i % 3) * 0.012) }))), 250);
    return () => clearInterval(t);
  }, [busy]);
  useEffect(() => {
    const made = urls.current;
    return () => made.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const add = (picked: File[]) =>
    setFiles((all) => [
      ...all,
      ...picked.map((file) => {
        const src = file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined;
        if (src) urls.current.push(src);
        return { id: crypto.randomUUID(), name: file.name, src, progress: 0 };
      }),
    ]);

  return (
    <div className="mx-auto grid w-full max-w-[460px] gap-5 py-4">
      <div>
        <h3 className="text-[15px] leading-6 font-semibold">Report a leak</h3>
        <p className="mt-0.5 text-[13.5px] leading-5 text-pretty text-muted-foreground">Flat 12, Quay Street. A photo of where the water comes from saves a visit.</p>
      </div>
      <AttachmentFill
        label="Photos of the leak"
        attachments={files}
        max={8}
        accept="image/*,.pdf"
        onAdd={add}
        onRemove={(id) => setFiles((all) => all.filter((f) => f.id !== id))}
        onRetry={(id) => setFiles((all) => all.map((f) => (f.id === id ? { ...f, progress: 0, status: undefined, error: undefined } : f)))}
      />
      <Button className="justify-self-start" disabled={busy || !files.length}>
        {busy ? "Waiting for photos" : "Send report"}
      </Button>
      <ExamplePanel>
        <Button size="sm" variant="secondary" className="justify-self-start" onClick={() => setFiles(START)}>
          Run it again
        </Button>
      </ExamplePanel>
    </div>
  );
}
