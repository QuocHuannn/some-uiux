/* Demo helpers for the Avatar Upload examples: drawn sample portraits and a simulated uploader. Nothing is sent anywhere. */
import type { AvatarUploadContext } from "@/components/ui/some-uiux/avatar-upload/avatar-upload";

export interface Sample {
  name: string;
  /** SVG data URL, usable as an <img> src without touching the DOM. */
  url: string;
}

/** A simple drawn portrait: a soft backdrop, a head and shoulders. */
function portrait(sky: [string, string], skin: string, hair: string, shirt: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><path d="M110 300c4-62 44-96 90-96s86 34 90 96z" fill="${shirt}"/><rect x="184" y="170" width="32" height="40" rx="12" fill="${skin}"/><ellipse cx="200" cy="132" rx="50" ry="58" fill="${skin}"/><path d="M148 128c-4-46 22-72 54-72s58 24 50 70c-10-22-30-34-52-34s-40 14-52 36z" fill="${hair}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export const SAMPLES: Sample[] = [
  { name: "Harbor", url: portrait(["#7dd3fc", "#a5b4fc"], "#e0b48f", "#3f3a36", "#1e3a5f") },
  { name: "Meadow", url: portrait(["#bef264", "#5eead4"], "#c68b62", "#1f1b18", "#9a3412") },
  { name: "Dusk", url: portrait(["#f9a8d4", "#fdba74"], "#f1c9a5", "#7c4a2d", "#4c1d95") },
];

/** Render a sample to a PNG file, as if it had been picked from disk. Call from an event handler. */
export async function sampleFile(sample: Sample, width = 1200): Promise<File> {
  const img = new Image();
  img.src = sample.url;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.round((width * 3) / 4);
  canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  return new File([blob ?? new Blob()], `${sample.name.toLowerCase()}.png`, { type: "image/png" });
}

/** A file over the default 5 MB limit; rejected before it is read. */
export const bigFile = () => new File([new Uint8Array(23 * 1024 * 1024 + 100 * 1024)], "raw-export-full-res.jpg", { type: "image/jpeg" });
/** A document, not an image. */
export const docFile = () => new File(["PK"], "cover-letter.docx", { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });

export interface FakeUpload {
  /** Total time in ms. */
  ms?: number;
  /** Report progress to the ring; false leaves it turning without a value. */
  report?: boolean;
  /** Reject at this fraction with this message. */
  failAt?: { at: number; message: string };
}

/** A simulated upload that reports progress in steps and honours the abort signal. Resolves with nothing: the local crop stays. */
export function fakeUpload({ onProgress, signal }: AvatarUploadContext, { ms = 1800, report = true, failAt }: FakeUpload = {}): Promise<void> {
  return new Promise((resolve, reject) => {
    const steps = 18;
    let i = 0;
    const timer = setInterval(() => {
      i++;
      const p = i / steps;
      if (failAt && p >= failAt.at) {
        clearInterval(timer);
        reject(new Error(failAt.message));
        return;
      }
      if (report) onProgress(p);
      if (i >= steps) {
        clearInterval(timer);
        resolve();
      }
    }, ms / steps);
    signal.addEventListener("abort", () => {
      clearInterval(timer);
      reject(new DOMException("Canceled", "AbortError"));
    });
  });
}
