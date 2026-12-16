/**
 * Types, line math and the sample pull request for the Code Review block. The sample is invented: a photo app that
 * starts resizing uploads in the browser.
 */

export interface Person {
  name: string;
  avatar?: string;
}

export interface PullRequest {
  title: string;
  number: number;
  author: Person;
  head: string;
  base: string;
  commits: number;
  /** Preformatted, such as "2 hours ago". */
  opened: string;
}

/**
 * One row of a unified diff. A hunk row opens a block at `oldStart` / `newStart`, and what follows it is unchanged
 * (ctx), new (add) or dropped (del). Numbers are worked out from the hunk on every render and never stored.
 */
export interface DiffLine {
  id: string;
  kind: "hunk" | "ctx" | "add" | "del";
  text: string;
  oldStart?: number;
  newStart?: number;
}

export interface ReviewFile {
  id: string;
  path: string;
  status: "added" | "modified" | "removed";
  /** Tints the code: "ts" (also js, tsx), "css", "json", "md" or anything else for plain text. */
  language?: string;
  lines: DiffLine[];
}

export interface ReviewComment {
  id: string;
  author: Person;
  /** Preformatted, such as "40 min ago". */
  at: string;
  body: string;
}

export interface Suggestion {
  /** The new-side line ids it replaces, in order. */
  replaces: string[];
  /** The lines that take their place. */
  lines: string[];
}

export interface ReviewThread {
  id: string;
  fileId: string;
  /** The line the thread hangs under. Ids survive edits, so threads stay put when a suggestion rewrites the file. */
  lineId: string;
  /** "Line 14", "Lines 3–5". */
  label: string;
  comments: ReviewComment[];
  resolved?: boolean;
  suggestion?: Suggestion;
  /** Written in this review and not sent yet. */
  pending?: boolean;
}

export interface Numbered extends DiffLine {
  oldNo?: number;
  newNo?: number;
}

/** Adds old and new line numbers by walking the hunks. */
export function numberLines(lines: DiffLine[]): Numbered[] {
  let o = 0;
  let n = 0;
  return lines.map((l) => {
    if (l.kind === "hunk") {
      o = l.oldStart ?? o;
      n = l.newStart ?? n;
      return { ...l };
    }
    if (l.kind === "ctx") return { ...l, oldNo: o++, newNo: n++ };
    if (l.kind === "add") return { ...l, newNo: n++ };
    return { ...l, oldNo: o++ };
  });
}

/**
 * The file's lines with a suggestion applied: replaced added lines go, replaced unchanged lines become removals, and
 * the suggested lines are added after the last one. Returns the new lines and the ids of the lines it added.
 */
export function applySuggestion(lines: DiffLine[], s: Suggestion, makeId: (i: number) => string): { lines: DiffLine[]; added: string[] } {
  const replaced = new Set(s.replaces);
  const lastId = s.replaces[s.replaces.length - 1];
  const added = s.lines.map((_, i) => makeId(i));
  const out: DiffLine[] = [];
  for (const l of lines) {
    if (replaced.has(l.id)) {
      if (l.kind === "ctx") out.push({ ...l, kind: "del" });
      else if (l.kind === "del") out.push(l);
    } else out.push(l);
    if (l.id === lastId) s.lines.forEach((text, i) => out.push({ id: added[i]!, kind: "add", text }));
  }
  return { lines: out, added };
}

/** Counts of added and removed lines. */
export function diffStat(lines: DiffLine[]): { add: number; del: number } {
  let add = 0;
  let del = 0;
  for (const l of lines) {
    if (l.kind === "add") add++;
    else if (l.kind === "del") del++;
  }
  return { add, del };
}

const L = (prefix: string, rows: [DiffLine["kind"], string, number?, number?][]): DiffLine[] =>
  rows.map(([kind, text, oldStart, newStart], i) => ({ id: `${prefix}${i}`, kind, text, oldStart, newStart }));

export const SAMPLE_PULL: PullRequest = {
  title: "Resize photos in the browser before upload",
  number: 412,
  author: { name: "Hiro Tanaka" },
  head: "hiro/resize-uploads",
  base: "main",
  commits: 3,
  opened: "2 hours ago",
};

export const SAMPLE_REVIEWER: Person = { name: "Sam Okafor" };

export const SAMPLE_FILES: ReviewFile[] = [
  {
    id: "resize",
    path: "src/upload/resize.ts",
    status: "added",
    language: "ts",
    lines: L("r", [
      ["hunk", "", 0, 1],
      ["add", 'import { encode } from "~/upload/codec";'],
      ["add", ""],
      ["add", "type ShrinkOptions = { longEdge?: number; quality?: number };"],
      ["add", ""],
      ["add", "export async function shrink(file: File, { longEdge = 2048, quality = 0.82 }: ShrinkOptions = {}): Promise<Blob> {"],
      ["add", "  const bitmap = await createImageBitmap(file);"],
      ["add", "  const scale = longEdge / Math.max(bitmap.width, bitmap.height);"],
      ["add", "  const canvas = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));"],
      ["add", '  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);'],
      ["add", "  return encode(canvas, quality);"],
      ["add", "}"],
    ]),
  },
  {
    id: "queue",
    path: "src/upload/queue.ts",
    status: "modified",
    language: "ts",
    lines: L("q", [
      ["hunk", "", 1, 1],
      ["ctx", 'import { send } from "~/net/transport";'],
      ["add", 'import { shrink } from "~/upload/resize";'],
      ["ctx", ""],
      ["hunk", "export class UploadQueue {", 24, 25],
      ["ctx", "  async add(file: File) {"],
      ["del", "    const body = file;"],
      ["add", '    const body = file.type.startsWith("image/") ? await shrink(file) : file;'],
      ["ctx", "    this.pending.push({ name: file.name, body });"],
      ["add", "    this.retries.delete(file.name);"],
      ["ctx", "    this.kick();"],
      ["ctx", "  }"],
    ]),
  },
  {
    id: "test",
    path: "src/upload/resize.test.ts",
    status: "added",
    language: "ts",
    lines: L("t", [
      ["hunk", "", 0, 1],
      ["add", 'import { describe, expect, it } from "vitest";'],
      ["add", 'import { shrink } from "~/upload/resize";'],
      ["add", ""],
      ["add", 'describe("shrink", () => {'],
      ["add", '  it("fits a landscape photo to the long edge", async () => {'],
      ["add", "    const out = await shrink(await photo(4000, 3000));"],
      ["add", "    expect((await sizeOf(out)).width).toBe(2048);"],
      ["add", "  });"],
      ["add", "});"],
    ]),
  },
  {
    id: "readme",
    path: "README.md",
    status: "modified",
    language: "md",
    lines: L("m", [
      ["hunk", "## Uploads", 31, 31],
      ["ctx", "Photos upload in the background and retry on a weak connection."],
      ["add", ""],
      ["add", "Photos longer than 2048 px on either edge are resized in the browser first,"],
      ["add", "which cuts upload time on mobile data by roughly two thirds."],
      ["ctx", ""],
      ["ctx", "## Offline"],
    ]),
  },
];

export const SAMPLE_THREADS: ReviewThread[] = [
  {
    id: "th-retries",
    fileId: "queue",
    lineId: "q9",
    label: "Line 28",
    resolved: true,
    comments: [
      { id: "c1", author: { name: "Lena Brandt" }, at: "1 hour ago", body: "Should a file that finally uploads clear its retry count?" },
      { id: "c2", author: { name: "Hiro Tanaka" }, at: "48 min ago", body: "Yes, added the delete right after the push." },
    ],
  },
  {
    id: "th-close",
    fileId: "resize",
    lineId: "r10",
    label: "Line 10",
    comments: [
      {
        id: "c3",
        author: { name: "Amara Nwosu" },
        at: "35 min ago",
        body: "The bitmap holds the full-size pixels until it is collected. On phones that can be tens of megabytes per photo, so free it once it is drawn.",
      },
    ],
    suggestion: { replaces: ["r10"], lines: ["  bitmap.close();", "  return encode(canvas, quality);"] },
  },
  {
    id: "th-portrait",
    fileId: "test",
    lineId: "t7",
    label: "Line 7",
    comments: [{ id: "c4", author: { name: "Amara Nwosu" }, at: "31 min ago", body: "Could we add a portrait case too? Height is the long edge there." }],
  },
];
