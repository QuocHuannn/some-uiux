"use client";

import { useEffect, useRef } from "react";
import { UploadQueue, useUploadQueue } from "@/components/ui/some-uiux/upload-queue/upload-queue";
import { FileDrop } from "@/components/ui/some-uiux/file-drop";
import { demoUpload } from "./demo-upload";

export const title = "Upload Queue";

const SEED = [
  { name: "q3-customer-interviews.pdf", size: 18_400_000 },
  { name: "support-tickets-2026.csv", size: 6_200_000 },
  { name: "onboarding-walkthrough.mp4", size: 64_000_000 },
  { name: "raw-call-recordings.zip", size: 22_000_000 },
  { name: "brand-guidelines.pdf", size: 9_800_000 },
];

export default function UploadQueueExample() {
  const queue = useUploadQueue({ upload: demoUpload, concurrency: 2 });
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current) return;
    seeded.current = true;
    queue.add(SEED);
  }, [queue]);

  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col gap-3 px-4 py-8">
      <FileDrop maxSize={200 * 1024 * 1024} onFiles={(files) => queue.add(files)} hint="Up to 200 MB each. The demo only simulates sending." />
      <UploadQueue queue={queue} />
    </div>
  );
}
