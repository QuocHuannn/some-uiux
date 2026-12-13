export type MediaKind = "image" | "video" | "audio" | "document";

export interface MediaAsset {
  id: string;
  name: string;
  url: string;
  kind: MediaKind;
  /** Bytes. */
  size: number;
  /** Epoch ms. */
  updatedAt: number;
  width?: number;
  height?: number;
  alt?: string;
  /** How many posts use it. */
  usage?: number;
  tags?: string[];
  /** The point that stays in view when the image is cropped, as fractions 0 to 1. */
  focal?: { x: number; y: number };
}

export interface MediaFilters {
  kinds: MediaKind[];
  /** "missing" or "has". */
  alt: string[];
  tags: string[];
}

export const KIND_LABEL: Record<MediaKind, string> = { image: "Image", video: "Video", audio: "Audio", document: "Document" };

export const hasNoAlt = (a: MediaAsset) => a.kind === "image" && !a.alt?.trim();

const text = (a: MediaAsset) => `${a.name} ${a.alt ?? ""} ${(a.tags ?? []).join(" ")}`.toLowerCase();

/** Whether an asset passes the typed search (name, alt text and tags) and the three filters. */
export function matchesAsset(a: MediaAsset, query: string, f: MediaFilters): boolean {
  const q = query.trim().toLowerCase();
  if (q && !q.split(/\s+/).every((w) => text(a).includes(w))) return false;
  if (f.kinds.length && !f.kinds.includes(a.kind)) return false;
  if (f.alt.length && !f.alt.some((v) => (v === "missing" ? hasNoAlt(a) : a.kind === "image" && !hasNoAlt(a)))) return false;
  if (f.tags.length && !f.tags.some((t) => a.tags?.includes(t))) return false;
  return true;
}

export const allTags = (assets: MediaAsset[]) => [...new Set(assets.flatMap((a) => a.tags ?? []))].sort();

const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
export const formatDate = (ts: number) => date.format(ts);

export type AltHint = { level: "info" | "warn"; text: string };

export const ALT_DEFAULT_HINT = "Describe what the image shows, for people who cannot see it.";

/** The same hint whoever wrote the text: empty, too long, or starting with "image of". */
export function altHint(alt: string): AltHint | null {
  const t = alt.trim();
  if (!t) return { level: "info", text: "Empty alt text is read as a decorative image." };
  if (t.length > 125) return { level: "warn", text: `${t.length} characters. Screen readers may cut it off after 125.` };
  if (/^(an? )?(image|picture|photo|photograph) of\b/i.test(t)) return { level: "warn", text: "Skip “image of”: a screen reader already says it is an image." };
  return null;
}

/** Fraction 0 to 1 to a whole percent. */
export const pct = (n: number) => Math.round(n * 100);
export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export const aspectStyle = (focal: { x: number; y: number }) => ({ objectPosition: `${pct(focal.x)}% ${pct(focal.y)}%` });

/** The label of a tile for a screen reader. */
export const tileLabel = (a: MediaAsset, size: string, selected: boolean) => `${a.name}, ${KIND_LABEL[a.kind].toLowerCase()}, ${size}${hasNoAlt(a) ? ", no alt text" : ""}${selected ? ", selected" : ""}`;
