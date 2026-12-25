import type { SortRule } from "@/components/ui/some-uiux/data-table/data-table";
/*
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan) src/app/(main)/dashboard/file-manager/_components/data.ts @5758ace.
 *
 * Pure logic of the File Manager template: the tree (paths, sizes, what is in the trash), the five views, sorting,
 * names, storage by type, and real downloads (a file as its own bytes, several as a ZIP, a PDF written on the fly).
 */

import { formatBytes } from "@/components/ui/some-uiux/file-drop";
import { CATEGORY, ME, NOW, categoryOf, type Category, type FmItem, type View } from "./file-manager-data";

export type ItemMap = Map<string, FmItem>;

export const indexItems = (items: FmItem[]): ItemMap => new Map(items.map((i) => [i.id, i]));

/** The folders from the root down to `id` (inclusive). */
export function pathOf(id: string | null, map: ItemMap): FmItem[] {
  const out: FmItem[] = [];
  for (let cur = id ? map.get(id) : undefined; cur; cur = cur.parent ? map.get(cur.parent) : undefined) out.unshift(cur);
  return out;
}

/** In the trash itself, or inside a folder that is. */
export const isGone = (item: FmItem, map: ItemMap) => pathOf(item.id, map).some((p) => p.trashedAt !== undefined);

/** Is `id` the folder `ancestor` or somewhere inside it. */
export const isInside = (id: string | null, ancestor: string, map: ItemMap) => pathOf(id, map).some((p) => p.id === ancestor);

/** Everything below a folder, at any depth (what is in the trash included). */
export function descendants(id: string, items: FmItem[]): FmItem[] {
  const out: FmItem[] = [];
  const walk = (pid: string) => {
    for (const i of items) {
      if (i.parent !== pid) continue;
      out.push(i);
      if (i.type === "folder") walk(i.id);
    }
  };
  walk(id);
  return out;
}

/** What a folder holds, not counting the trash: direct items and total bytes. */
export function folderStats(id: string, items: FmItem[]): { count: number; size: number } {
  const all = descendants(id, items);
  const trashed = new Set<string>();
  for (const i of all) if (i.trashedAt !== undefined || (i.parent && trashed.has(i.parent))) trashed.add(i.id);
  const live = all.filter((i) => !trashed.has(i.id));
  return { count: live.filter((i) => i.parent === id).length, size: live.reduce((s, i) => s + (i.size ?? 0), 0) };
}

/** Bytes per type over every file, the trash included (it still takes space until deleted forever). */
export function storageOf(items: FmItem[]): { used: number; parts: Record<Category, number>; trash: number } {
  const parts: Record<Category, number> = { documents: 0, images: 0, video: 0, other: 0 };
  const map = indexItems(items);
  let used = 0;
  let trash = 0;
  for (const i of items) {
    if (i.type !== "file") continue;
    const size = i.size ?? 0;
    used += size;
    parts[categoryOf(i.kind)] += size;
    if (isGone(i, map)) trash += size;
  }
  return { used, parts, trash };
}

export const CATEGORY_ORDER = Object.keys(CATEGORY) as Category[];

/** The items of a view, before search, type filter and sort. In My files: what is in `folder`. */
export function itemsOfView(view: View, folder: string | null, items: FmItem[], map: ItemMap): FmItem[] {
  if (view === "trash") return items.filter((i) => i.trashedAt !== undefined && !(i.parent && isGone(map.get(i.parent)!, map)));
  const live = items.filter((i) => !isGone(i, map));
  if (view === "my") return live.filter((i) => i.parent === folder);
  if (view === "starred") return live.filter((i) => i.starred);
  if (view === "recent") return live.filter((i) => i.type === "file" && i.modified >= NOW - 21 * 864e5);
  // Shared: the top-most shared item of each branch, so a shared folder does not repeat everything in it.
  const isShared = (i: FmItem) => i.owner !== ME || i.shared.length > 0;
  return live.filter((i) => isShared(i) && !pathOf(i.parent, map).some(isShared));
}

export function compareBy(sort: SortRule[], sizeOf: (i: FmItem) => number) {
  const rule = sort[0] ?? { id: "name", desc: false };
  const dir = rule.desc ? -1 : 1;
  const name = (a: FmItem, b: FmItem) => a.name.localeCompare(b.name, "en", { numeric: true, sensitivity: "base" });
  return (a: FmItem, b: FmItem) => {
    const d =
      rule.id === "size" ? sizeOf(a) - sizeOf(b)
      : rule.id === "modified" ? a.modified - b.modified
      : rule.id === "trashed" ? (a.trashedAt ?? 0) - (b.trashedAt ?? 0)
      : rule.id === "owner" ? a.owner.localeCompare(b.owner)
      : name(a, b);
    return d * dir || name(a, b);
  };
}

/* ── Names ── */

export const splitName = (name: string) => {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? { base: name.slice(0, dot), ext: name.slice(dot) } : { base: name, ext: "" };
};

/** Why a name cannot be used in this folder, or null. */
export function nameError(name: string, siblings: FmItem[], selfId?: string): string | null {
  const n = name.trim();
  if (!n) return "Enter a name.";
  if (n.length > 120) return "Keep the name under 120 characters.";
  if (/[/\\:*?"<>|]/.test(n)) return 'A name cannot contain / \\ : * ? " < > or |.';
  if (n === "." || n === "..") return "Choose another name.";
  if (siblings.some((s) => s.id !== selfId && s.name.toLowerCase() === n.toLowerCase())) return "Something in this folder already has that name.";
  return null;
}

/** "Report.pdf" → "Report (2).pdf" while the name is taken in the folder. */
export function uniqueName(name: string, siblings: FmItem[]): string {
  const taken = new Set(siblings.map((s) => s.name.toLowerCase()));
  if (!taken.has(name.toLowerCase())) return name;
  const { base, ext } = splitName(name);
  for (let n = 2; ; n++) {
    const next = `${base} (${n})${ext}`;
    if (!taken.has(next.toLowerCase())) return next;
  }
}

/* ── Text ── */

const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const DATE_Y = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const TIME = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" });

/** "Just now", "Today, 7:12 AM" ("7:12 AM" when short), "Yesterday", "Nov 3", "Mar 3, 2025". In UTC, so server and browser agree. */
export function formatWhen(ms: number, short = false): string {
  const startOfToday = Math.floor(NOW / 864e5) * 864e5;
  if (NOW - ms < 60_000 && ms <= NOW) return "Just now";
  if (ms >= startOfToday) return short ? TIME.format(ms) : `Today, ${TIME.format(ms)}`;
  if (ms >= startOfToday - 864e5) return "Yesterday";
  return new Date(ms).getUTCFullYear() === new Date(NOW).getUTCFullYear() ? DATE.format(ms) : DATE_Y.format(ms);
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/** "Theo Park", "Theo Park and Ines Duarte", "Theo Park and 2 others". */
export function namesText(names: string[]): string {
  if (names.length <= 2) return names.join(" and ");
  return `${names[0]} and ${names.length - 1} others`;
}

export const sizeText = (bytes: number) => formatBytes(bytes) || "0 B";

/* ── Downloads ── */

const MIME: Record<string, string> = { md: "text/markdown", txt: "text/plain", csv: "text/csv", json: "application/json", ts: "text/plain", svg: "image/svg+xml" };

/** A one-page PDF with the file's lines in Helvetica (ASCII only). */
export function makePdf(lines: string[]): Blob {
  const esc = (s: string) => s.replace(/[^\x20-\x7e]/g, "-").replace(/[\\()]/g, "\\$&");
  const [title = "", ...rest] = lines;
  const stream = ["BT", "/F1 18 Tf", "72 720 Td", `(${esc(title)}) Tj`, "/F1 11 Tf", "16 TL", "0 -12 Td", ...rest.map((l) => `T* (${esc(l)}) Tj`), "ET"].join("\n");
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Blob([out], { type: "application/pdf" });
}

let crcTable: Uint32Array | null = null;
function crc32(bytes: Uint8Array): number {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (const b of bytes) crc = crcTable[(crc ^ b) & 0xff]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** Little-endian header fields, each [value, bytes]. */
function header(fields: [number, 2 | 4][]): Uint8Array<ArrayBuffer> {
  const view = new DataView(new ArrayBuffer(fields.reduce((s, [, n]) => s + n, 0)));
  let at = 0;
  for (const [v, n] of fields) {
    if (n === 4) view.setUint32(at, v, true);
    else view.setUint16(at, v, true);
    at += n;
  }
  return new Uint8Array(view.buffer);
}

/** DOS date of the entries: November 14, 2026. */
const ZIP_DATE = ((2026 - 1980) << 9) | (11 << 5) | 14;

/** A ZIP archive with the entries stored as they are (no compression), UTF-8 names. */
export function makeZip(entries: { path: string; data: Uint8Array<ArrayBuffer> }[]): Blob {
  const enc = new TextEncoder();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const central: Uint8Array<ArrayBuffer>[] = [];
  let offset = 0;
  for (const e of entries) {
    const name = enc.encode(e.path);
    const crc = crc32(e.data);
    const n = e.data.length;
    // Version 2.0, flag 0x0800 (UTF-8 names), method 0 (stored), time 0.
    parts.push(header([[0x04034b50, 4], [20, 2], [0x0800, 2], [0, 2], [0, 2], [ZIP_DATE, 2], [crc, 4], [n, 4], [n, 4], [name.length, 2], [0, 2]]), name, e.data);
    central.push(
      header([[0x02014b50, 4], [20, 2], [20, 2], [0x0800, 2], [0, 2], [0, 2], [ZIP_DATE, 2], [crc, 4], [n, 4], [n, 4], [name.length, 2], [0, 2], [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]]),
      name,
    );
    offset += 30 + name.length + n;
  }
  const size = central.reduce((s, c) => s + c.length, 0);
  const end = header([[0x06054b50, 4], [0, 2], [0, 2], [entries.length, 2], [entries.length, 2], [size, 4], [offset, 4], [0, 2]]);
  return new Blob([...parts, ...central, end], { type: "application/zip" });
}

/** The bytes of a file: its asset or upload, or a file written from its content. */
export async function fileBlob(item: FmItem): Promise<Blob> {
  if (item.src) return (await fetch(item.src)).blob();
  const lines = (item.content ?? item.name).split("\n");
  if (item.kind === "pdf") return makePdf(lines);
  if (item.kind === "archive") return makeZip([{ path: "README.txt", data: new TextEncoder().encode(`${item.name}\n\n${item.content ?? ""}\n`) }]);
  const ext = splitName(item.name).ext.slice(1).toLowerCase();
  return new Blob([item.content ?? ""], { type: MIME[ext] ?? "text/plain" });
}

/** Save a blob under a name through a temporary link. */
export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** One file as itself; several files or a folder as one ZIP that keeps the folder paths. */
export async function download(targets: FmItem[], items: FmItem[], zipName: string): Promise<number> {
  const only = targets[0];
  if (targets.length === 1 && only?.type === "file") {
    saveBlob(await fileBlob(only), only.name);
    return 1;
  }
  const map = indexItems(items);
  const entries: { path: string; data: Uint8Array<ArrayBuffer> }[] = [];
  for (const t of targets) {
    const files = t.type === "folder" ? descendants(t.id, items).filter((i) => i.type === "file" && !isGone(i, map)) : [t];
    const root = t.type === "folder" ? pathOf(t.parent, map).length : 0;
    for (const f of files) {
      const path = [...pathOf(f.parent, map).slice(root).map((p) => p.name), f.name].join("/");
      entries.push({ path, data: new Uint8Array(await (await fileBlob(f)).arrayBuffer()) });
    }
  }
  saveBlob(makeZip(entries), zipName);
  return entries.length;
}
