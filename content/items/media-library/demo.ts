import type { MediaAsset } from "@/components/ui/some-uiux/blocks/content/media-library-utils";

/**
 * Demo photos live in public/demo/workspace/ (copied from the original demo; see the port notes).
 * The pricing chart is an inline SVG.
 */
const photo = (name: string) => `/demo/workspace/${name}.webp`;
const CHART = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200"><rect width="300" height="200" fill="hsl(150 55% 82%)"/><rect x="30" y="40" width="240" height="20" rx="10" fill="hsl(174 48% 62%)"/><rect x="30" y="80" width="170" height="20" rx="10" fill="hsl(120 40% 38%)"/><rect x="30" y="120" width="210" height="20" rx="10" fill="hsl(174 48% 62%)"/></svg>`,
)}`;

const KB = 1024;
const MB = 1024 * 1024;
const at = (m: number, d: number) => Date.UTC(2026, m - 1, d, 10, 0, 0);

export const MEDIA_ASSETS: MediaAsset[] = [
  { id: "a1", name: "harbour-morning.jpg", url: photo("harbour-morning"), kind: "image", size: 430 * KB, updatedAt: at(11, 21), width: 1200, height: 800, alt: "Wooden fishing boats moored in a harbour at sunrise", usage: 3, tags: ["harbour", "travel", "outdoor"] },
  { id: "a2", name: "team-offsite.jpg", url: photo("team-offsite"), kind: "image", size: 211 * KB, updatedAt: at(11, 19), width: 1200, height: 800, usage: 1, tags: ["team"] },
  { id: "a3", name: "pricing-chart.png", url: CHART, kind: "image", size: 366 * KB, updatedAt: at(11, 18), width: 1200, height: 800, usage: 2 },
  { id: "a4", name: "launch-cover.jpg", url: photo("launch-cover"), kind: "image", size: 531 * KB, updatedAt: at(11, 17), width: 1200, height: 800, alt: "Folds of pink and purple silk", usage: 1 },
  { id: "a5", name: "interview-audio.mp3", url: "/demo/workspace/interview-audio.mp3", kind: "audio", size: Math.round(6.1 * MB), updatedAt: at(11, 16), usage: 0 },
  { id: "a6", name: "kitchen-table.jpg", url: photo("kitchen-table"), kind: "image", size: 188 * KB, updatedAt: at(11, 16), width: 1200, height: 800, usage: 0 },
  { id: "a7", name: "walkthrough.mp4", url: "/demo/workspace/walkthrough.mp4", kind: "video", size: 46 * MB, updatedAt: at(11, 15), usage: 1 },
  { id: "a8", name: "window-light.jpg", url: photo("window-light"), kind: "image", size: 239 * KB, updatedAt: at(11, 15), width: 1200, height: 800, alt: "A laptop and a mug on a desk beside a bright window", usage: 2, tags: ["workspace", "indoor"] },
  { id: "a9", name: "annual-report.pdf", url: "/demo/workspace/annual-report.pdf", kind: "document", size: Math.round(2.8 * MB), updatedAt: at(11, 12), usage: 0 },
  { id: "a10", name: "market-stalls.jpg", url: photo("market-stalls"), kind: "image", size: 303 * KB, updatedAt: at(11, 15), width: 1200, height: 800, usage: 2, tags: ["travel", "outdoor", "food"], focal: { x: 0.66, y: 0.74 } },
  { id: "a11", name: "notebook-flatlay.jpg", url: photo("notebook-flatlay"), kind: "image", size: 582 * KB, updatedAt: at(11, 10), width: 1200, height: 800, alt: "An open blank notebook on a linen cloth", usage: 0 },
  { id: "a12", name: "bridge-dusk.jpg", url: photo("bridge-dusk"), kind: "image", size: 468 * KB, updatedAt: at(11, 9), width: 1200, height: 800, usage: 1 },
];

export const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

const ALT_DRAFTS: Record<string, string> = {
  a2: "Six colleagues around a long wooden table during a planning day",
  a3: "A bar chart comparing three pricing plans",
  a6: "A bowl of pears and plums on a rustic kitchen table",
  a10: "Shoppers walking between market stalls piled with vegetables",
  a12: "A stone bridge over calm water at dusk",
};

export async function demoAlt(asset: MediaAsset, signal: AbortSignal | undefined, fail: boolean) {
  await sleep(1100, signal);
  if (fail) throw new Error("The model did not answer. Try again.");
  return ALT_DRAFTS[asset.id] ?? `A photo named ${asset.name.replace(/\.\w+$/, "").replace(/-/g, " ")}`;
}

const DESCRIBE: { match: RegExp; hits: { id: string; reason: string }[] }[] = [
  { match: /people|table|team|meeting/, hits: [{ id: "a2", reason: "People seated around a long table" }, { id: "a6", reason: "A table, no people" }] },
  { match: /morning|light|sun/, hits: [{ id: "a1", reason: "Soft morning light over the water" }, { id: "a8", reason: "Morning light through a window" }] },
  { match: /water|dusk|evening|bridge/, hits: [{ id: "a12", reason: "A bridge over water at dusk" }, { id: "a1", reason: "Boats on calm water" }] },
  { match: /market|food|vegetable/, hits: [{ id: "a10", reason: "Stalls piled with vegetables" }, { id: "a6", reason: "Fruit on a table" }] },
];

export async function demoSearch(query: string, signal: AbortSignal, fail: boolean) {
  await sleep(700, signal);
  if (fail) throw new Error("The search service did not answer.");
  const q = query.toLowerCase();
  const hit = DESCRIBE.find((d) => d.match.test(q));
  return hit ? hit.hits : [];
}

export const SUGGESTED_TAGS: Record<string, string[]> = { a10: ["market", "people"], a2: ["office", "meeting"], a12: ["bridge", "dusk"] };

export async function demoTags(asset: MediaAsset, signal: AbortSignal | undefined, fail: boolean) {
  await sleep(900, signal);
  if (fail) throw new Error("Could not suggest tags.");
  return SUGGESTED_TAGS[asset.id] ?? ["photo", "stock"];
}
