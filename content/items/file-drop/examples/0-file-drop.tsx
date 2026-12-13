"use client";

import { useEffect, useState } from "react";
import { FileDrop, FileItem, type FileStatus } from "@/components/ui/some-uiux/file-drop";

export const title = "File Drop";
export const flush = true;

interface Item {
  id: string;
  name: string;
  size: number;
  progress?: number;
  status: FileStatus;
  error?: string;
}

const INITIAL: Item[] = [
  { id: "a", name: "pricing-research.pdf", size: 4.2 * 1024 * 1024, status: "done" },
  { id: "b", name: "customer-calls.csv", size: 820 * 1024, progress: 64, status: "uploading" },
  { id: "c", name: "launch-video.mov", size: 48 * 1024 * 1024, status: "failed", error: "Connection lost. Try again." },
];

export default function FileDropExample() {
  const [items, setItems] = useState<Item[]>(INITIAL);
  const uploading = items.some((f) => f.status === "uploading");

  // Fake upload: every uploading file creeps forward until it is done.
  useEffect(() => {
    if (!uploading) return;
    const t = setInterval(() => {
      setItems((list) =>
        list.map((f) => {
          if (f.status !== "uploading") return f;
          const progress = Math.min(100, (f.progress ?? 0) + 3);
          return progress >= 100 ? { ...f, progress: undefined, status: "done" } : { ...f, progress };
        }),
      );
    }, 400);
    return () => clearInterval(t);
  }, [uploading]);

  const update = (id: string, patch: Partial<Item>) => setItems((list) => list.map((f) => (f.id === id ? { ...f, ...patch } : f)));

  return (
    <div className="mx-auto flex w-full max-w-[448px] flex-col gap-2 py-10 [&>*:first-child+*]:mt-1">
      <FileDrop
        accept=".pdf,.csv,image/png,image/jpeg"
        maxSize={10 * 1024 * 1024}
        maxFiles={5}
        onFiles={(files) =>
          setItems((list) => [
            ...list,
            ...files.map((file, i): Item => ({ id: `${Date.now()}-${i}`, name: file.name, size: file.size, progress: 0, status: "uploading" })),
          ])
        }
      />
      {items.map((f) => (
        <FileItem
          key={f.id}
          name={f.name}
          size={f.size}
          progress={f.progress}
          status={f.status}
          error={f.error}
          onRetry={f.status === "failed" ? () => update(f.id, { status: "uploading", progress: 0, error: undefined }) : undefined}
          onRemove={() => setItems((list) => list.filter((x) => x.id !== f.id))}
        />
      ))}
    </div>
  );
}
