import type { UploadFn } from "@/components/ui/some-uiux/upload-queue/upload-queue";

/**
 * A fake upload for the demos: about 6 MB/s with a little wobble, aborts on the signal, and fails a file whose
 * name contains "raw" at 60% the first time, so Retry has something to do and then succeeds.
 */
const failedOnce = new WeakSet<object>();
export const demoUpload: UploadFn<{ name: string; size: number }> = (file, onProgress, signal) =>
  new Promise((resolve, reject) => {
    let sent = 0;
    let tick = 0;
    const timer = setInterval(() => {
      tick++;
      sent += 6_000_000 * 0.15 * (0.7 + ((tick * 37) % 10) / 16);
      const p = Math.min(1, sent / Math.max(1, file.size));
      onProgress(p);
      if (file.name.includes("raw") && p >= 0.6 && !failedOnce.has(file)) {
        failedOnce.add(file);
        clearInterval(timer);
        reject(new Error("Connection reset. Try again."));
      } else if (p >= 1) {
        clearInterval(timer);
        resolve(undefined);
      }
    }, 150);
    signal.addEventListener("abort", () => {
      clearInterval(timer);
      reject(new DOMException("Canceled", "AbortError"));
    });
  });
