/**
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan) src/app/(main)/dashboard/file-manager/_components/data.ts @5758ace.
 *
 * The data of the File Manager template: a fictional shared drive for the Halden workspace. Every folder and file is
 * one row of ITEMS (a folder is a row with type "folder"; `parent` points at its folder, null is My files). Text files
 * carry their content, images point at /demo assets. Replace ITEMS with yours.
 */
import type { ReactNode } from "react";
import type { FileKind } from "@/components/ui/some-uiux/file-drop";

export type { FileKind };

export interface FmItem {
  id: string;
  name: string;
  type: "folder" | "file";
  /** Files only. */
  kind?: FileKind;
  /** The folder it is in; null is the root of My files. */
  parent: string | null;
  /** Bytes, files only. Folders add up what is inside. */
  size?: number;
  /** Epoch ms. */
  modified: number;
  owner: string;
  /** People it is shared with, besides the owner. */
  shared: string[];
  /** "workspace": anyone at Halden with the link can open it. */
  access?: "restricted" | "workspace";
  starred?: boolean;
  /** Set on the item that was moved to the trash (what is inside goes with it). */
  trashedAt?: number;
  /** Image, video or audio file, or an upload (a blob: URL). */
  src?: string;
  /** Text of a text-like file; for an SVG its markup, for a PDF its lines, for an archive what it holds. */
  content?: string;
  /** Video and audio length. */
  duration?: string;
}

export type View = "my" | "shared" | "recent" | "starred" | "trash";
export type Category = "documents" | "images" | "video" | "other";

/** "Now" for every date on the page, so server and browser render the same text. */
export const NOW = Date.UTC(2026, 10, 14, 9, 41);
export const ME = "Mara Lindqvist";
export const QUOTA = 15 * 1024 ** 3;
export const PEOPLE = ["Mara Lindqvist", "Theo Park", "Ines Duarte", "Sam Okafor", "Priya Raman", "Jonas Weber"];
export const EMAIL_DOMAIN = "halden.example";

const KB = 1024;
const MB = 1024 ** 2;
const GB = 1024 ** 3;
const day = (d: number, h = 10, m = 0) => Date.UTC(2026, 10, 14 - d, h, m);

export const CATEGORY: Record<Category, { label: string; color: string }> = {
  documents: { label: "Documents", color: "var(--color-sky-500)" },
  images: { label: "Images", color: "var(--color-emerald-500)" },
  video: { label: "Video", color: "var(--color-amber-500)" },
  other: { label: "Other", color: "var(--muted-foreground)" },
};

export const categoryOf = (kind: FileKind | undefined): Category =>
  kind === "image" ? "images" : kind === "video" ? "video" : kind === "audio" || kind === "archive" || kind === "file" || !kind ? "other" : "documents";

export const KIND_LABEL: Record<FileKind, string> = {
  image: "Image",
  video: "Video",
  audio: "Audio",
  pdf: "PDF",
  archive: "Archive",
  code: "Code",
  sheet: "Spreadsheet",
  doc: "Document",
  file: "File",
};

/* ── Glyphs ── */

export const glyph = (d: string, className?: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);

export const ICON = {
  folder: "M2 4.5a1 1 0 0 1 1-1h3.2l1.3 1.5H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z",
  my: "M2 4.5a1 1 0 0 1 1-1h3.2l1.3 1.5H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1zM2 7h12",
  shared: "M6 7.5a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5zM1.75 13c.4-2.2 2.1-3.5 4.25-3.5s3.85 1.3 4.25 3.5M10.75 3.2a2.2 2.2 0 0 1 0 4.1M12 9.7c1.2.5 2 1.6 2.25 3.3",
  recent: "M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM8 4.75V8l2.25 1.5",
  star: "m8 2 1.8 3.8 4.2.5-3.1 2.9.8 4.1L8 11.3 4.3 13.3l.8-4.1L2 6.3l4.2-.5z",
  trash: "M2.75 4.25h10.5M6.25 4.25V3a.75.75 0 0 1 .75-.75h2a.75.75 0 0 1 .75.75v1.25M4 4.25l.6 8.6a1 1 0 0 0 1 .9h4.8a1 1 0 0 0 1-.9l.6-8.6M6.75 7v4M9.25 7v4",
  upload: "M8 10.5V2.75M4.75 5.75 8 2.5l3.25 3.25M2.75 10v2.25a1.25 1.25 0 0 0 1.25 1.25h8a1.25 1.25 0 0 0 1.25-1.25V10",
  download: "M8 2.75v7.75M4.75 7.25 8 10.5l3.25-3.25M2.75 10v2.25a1.25 1.25 0 0 0 1.25 1.25h8a1.25 1.25 0 0 0 1.25-1.25V10",
  newFolder: "M2 4.5a1 1 0 0 1 1-1h3.2l1.3 1.5H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1zM8 7.25v3.5M6.25 9h3.5",
  search: "M7 11.25a4.25 4.25 0 1 0 0-8.5 4.25 4.25 0 0 0 0 8.5zM10.25 10.25l3.25 3.25",
  more: "M3.5 8h.01M8 8h.01M12.5 8h.01",
  eye: "M1.75 8S4 3.75 8 3.75 14.25 8 14.25 8 12 12.25 8 12.25 1.75 8 1.75 8zM8 9.75a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5z",
  rename: "M9.75 3.25l3 3M2.75 13.25l.6-2.9 7.4-7.4 2.3 2.3-7.4 7.4z",
  share: "M11.5 5.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM4.5 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM11.5 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM5.8 7.3l4.4-2.1M5.8 8.7l4.4 2.1",
  move: "M2 4.5a1 1 0 0 1 1-1h3.2l1.3 1.5H13a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1zM6 9h4M8.5 7.5 10 9l-1.5 1.5",
  restore: "M2.75 8a5.25 5.25 0 1 0 1.6-3.75M2.5 2.75v2.5H5",
  link: "M6.75 9.25a2.5 2.5 0 0 0 3.5 0l2-2a2.5 2.5 0 0 0-3.5-3.5l-.5.5M9.25 6.75a2.5 2.5 0 0 0-3.5 0l-2 2a2.5 2.5 0 0 0 3.5 3.5l.5-.5",
  copy: "M5.5 5.5V3.75a1 1 0 0 1 1-1h5.75a1 1 0 0 1 1 1V9.5a1 1 0 0 1-1 1H10.5M3.75 5.5H9.5a1 1 0 0 1 1 1v5.75a1 1 0 0 1-1 1H3.75a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1z",
  grid: "M2.5 2.5h4.5v4.5H2.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9z",
  list: "M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.01M2.5 8h.01M2.5 12h.01",
  sort: "M4.5 3v10M2.5 11l2 2 2-2M11.5 13V3M9.5 5l2-2 2 2",
  filter: "M8 3.5v9M3.5 8h9",
  chevronLeft: "M10 3.5 5.5 8l4.5 4.5",
  chevronRight: "M6 3.5 10.5 8 6 12.5",
  play: "M5.5 3.75v8.5L12.25 8z",
  lock: "M4.25 7.25h7.5v6h-7.5zM5.75 7.25V5.5a2.25 2.25 0 0 1 4.5 0v1.75",
  globe: "M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM2 8h12M8 2c1.6 1.7 2.4 3.7 2.4 6S9.6 12.3 8 14C6.4 12.3 5.6 10.3 5.6 8S6.4 3.7 8 2z",
  x: "M4.5 4.5l7 7M11.5 4.5l-7 7",
} as const;

const PAGE = "M9 1.75H4.5a1 1 0 0 0-1 1v10.5a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V5.25L9 1.75zM9 1.75v3.5h3.5";
export const KIND_ICON: Record<FileKind, string> = {
  file: PAGE,
  pdf: `${PAGE}M5.75 9.25h4.5M5.75 11.25h3`,
  doc: `${PAGE}M5.75 7.75h4.5M5.75 9.75h4.5M5.75 11.75h2.5`,
  sheet: `${PAGE}M5.5 8h5v4h-5zM5.5 10h5M8 8v4`,
  code: `${PAGE}m6.75 8.25-1.5 1.5 1.5 1.5M9.25 8.25l1.5 1.5-1.5 1.5`,
  archive: `${PAGE}M7.5 2v1.5M8.5 4v1.5M7.5 6v1.5M7.25 9.5h1.5v2h-1.5z`,
  image: "M3.75 2.75h8.5a1.75 1.75 0 0 1 1.75 1.75v7a1.75 1.75 0 0 1-1.75 1.75h-8.5A1.75 1.75 0 0 1 2 11.5v-7a1.75 1.75 0 0 1 1.75-1.75zM5.75 7.35a1.1 1.1 0 1 0 0-2.2 1.1 1.1 0 0 0 0 2.2zM2.5 11.5l3.25-3 2.5 2.25 2-1.75 3.25 2.75",
  video: "M3.5 3.5h5.5a1.75 1.75 0 0 1 1.75 1.75v5.5A1.75 1.75 0 0 1 9 12.5H3.5a1.75 1.75 0 0 1-1.75-1.75v-5.5A1.75 1.75 0 0 1 3.5 3.5zM10.75 7l3.5-2v6l-3.5-2",
  audio: "M6 12V3.5l7-1.5V10.5M4.25 13.75a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5zM11.25 12.25a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5z",
};

/** The tint of a file's icon tile, by kind. Paired with the kind's name wherever it matters. */
export const KIND_TONE: Record<FileKind, string> = {
  image: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  video: "bg-amber-500/14 text-amber-800 dark:text-amber-300",
  audio: "bg-violet-500/12 text-violet-700 dark:text-violet-300",
  pdf: "bg-red-500/12 text-red-700 dark:text-red-300",
  doc: "bg-sky-500/12 text-sky-700 dark:text-sky-300",
  sheet: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  code: "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300",
  archive: "bg-muted text-muted-foreground",
  file: "bg-muted text-muted-foreground",
};

export const kindIcon = (kind: FileKind | undefined, className?: string): ReactNode => glyph(KIND_ICON[kind ?? "file"], className);

/* ── Contents of the text files ── */

const md = (s: string) => s.trim();

const CONTENT = {
  q4: md(`
# Q4 planning

Three bets for the quarter, in the order we fund them.

## 1. Faster onboarding
- Cut the setup from nine steps to four
- Invite teammates from the first screen
- Ship the sample workspace by November 30

## 2. Shared drive
- Folders anyone at Halden can open with a link
- Storage meter in the sidebar
- Trash keeps items for 30 days

## 3. Reporting
- Weekly digest by email
- Export any table as CSV

Owners: Mara (1), Theo (2), Priya (3). Review on December 2.
`),
  checklist: md(`
Launch checklist, December release

[x] Freeze scope (Nov 10)
[x] Copy review with Ines
[ ] Screenshots for the changelog
[ ] Support macros updated
[ ] Status page message drafted
[ ] Announce in the community forum
[ ] Turn on the flag for 10% of workspaces
[ ] Watch error rates for 48 hours, then 100%
`),
  budget: md(`
Team,Q1,Q2,Q3,Q4,Total
Design,18400,19200,21000,22500,81100
Engineering,96000,98500,104000,108000,406500
Marketing,24000,31000,28500,36000,119500
Support,12500,12500,13800,14200,53000
Operations,9800,10100,10400,10900,41200
`),
  tokens: md(`
{
  "color": {
    "ink": "#17181c",
    "paper": "#fbfaf7",
    "moss": "#2f6b4f",
    "clay": "#c46a3f",
    "mist": "#e7ecef"
  },
  "radius": { "sm": 6, "md": 10, "lg": 16 },
  "font": { "sans": "Inter, system-ui", "mono": "ui-monospace" }
}
`),
  tokensTs: md(`
export const tokens = {
  space: [0, 4, 8, 12, 16, 24, 32, 48],
  radius: { sm: 6, md: 10, lg: 16 },
  shadow: {
    card: "0 1px 2px rgb(0 0 0 / 0.05)",
    overlay: "0 24px 64px -16px rgb(0 0 0 / 0.35)",
  },
} as const;

export type Space = (typeof tokens.space)[number];

export function space(step: number): number {
  return tokens.space[Math.min(step, tokens.space.length - 1)];
}
`),
  onboarding: md(`
# Onboarding flow

The new flow asks for four things and nothing else.

1. Workspace name
2. What the team works on (one choice)
3. Invite teammates, or skip
4. Pick a starting template

## What we removed
- The role survey: nobody read the answers
- The timezone step: we read it from the browser
- Choosing a plan before trying the product

## Open questions
- Should the sample workspace be on by default?
- Where do people land after the last step?
`),
  review: md(`
# Design review, November 11

Present: Theo, Ines, Mara

- Folder cards: keep the item count, drop the colour picker
- List view sorts by name, size and modified
- Trash empty state needs one line on the 30-day rule
- Upload dialog: show each file's progress, not one bar

Next review: November 25.
`),
  synthesis: md(`
# Interview synthesis

Twelve interviews, October 20 to November 4.

## What people said
- "I never know which version is the latest" (7 of 12)
- Search is the first thing they reach for, before folders
- Sharing with a link is fine inside the company, not outside

## What we will do
- Show who changed a file last, and when
- Search across every folder from the top bar
- Keep link sharing inside the workspace by default
`),
  survey: md(`
Question,Agree,Neutral,Disagree
I can find the file I need quickly,41,22,37
I know who can see my files,33,25,42
Sharing a folder is easy,58,19,23
I trust the trash to keep deleted files,47,31,22
`),
  invoicesCsv: md(`
Vendor,Invoice,Due,Amount,Status
Northfield Print,1042,2026-10-31,2480.00,Paid
Larchwood Studio,1043,2026-11-15,6200.00,Due
Brightline Hosting,1044,2026-11-30,940.00,Due
Ashby Legal,1045,2026-12-05,3150.00,Draft
`),
  expenses: md(`
Date,Person,Category,Amount
2026-10-02,Theo Park,Travel,412.60
2026-10-06,Ines Duarte,Software,89.00
2026-10-11,Sam Okafor,Meals,64.20
2026-10-17,Mara Lindqvist,Travel,238.40
2026-10-24,Priya Raman,Research,150.00
2026-10-29,Jonas Weber,Equipment,1249.00
`),
  brief: md(`
# Campaign brief: winter release

## Goal
Get 2,000 teams to try the shared drive in December.

## Audience
Teams of 5 to 50 who keep files in email threads.

## Message
One place for the team's files, with a link anyone at work can open.

## Channels
- Newsletter (Dec 3)
- Product tour video
- Two webinars with customers
`),
  calendar: md(`
Date,Channel,Post,Owner
2026-12-01,Newsletter,Winter release teaser,Ines
2026-12-03,Blog,Shared drive launch post,Mara
2026-12-04,Video,Product tour,Theo
2026-12-08,Webinar,Folders that stay tidy,Priya
2026-12-15,Newsletter,Tips for the trash and storage,Ines
`),
  oldNotes: md(`
# Notes (old)

Ideas from the September offsite. Most of these are now in Q4 planning.

- Colour per folder (dropped)
- Comments on files
- A weekly digest
`),
  releaseNotes: md(`
Release notes, November 2026
Shared drive is now open to every workspace.
Folders: create, rename, move and share with a link.
Upload many files at once and watch each one finish.
Storage: see what takes space, by type, in the sidebar.
Trash: deleted items stay 30 days and can be restored.
`),
  guidelines: md(`
Brand guidelines, version 3
Logo: the monogram, never stretched, clear space of one H.
Colour: ink and paper first; moss and clay as accents.
Type: one sans family, two weights.
Photography: daylight, real places, no stock smiles.
`),
  invoice: (n: number, vendor: string, amount: string) =>
    md(`
Invoice ${n}
From: ${vendor}
To: Halden, 14 Quay Street
Date: October 2026
Amount due: ${amount} USD
Payment within 30 days of the invoice date.
`),
  payroll: md(`
Payroll summary, October 2026
People paid: 24
Gross pay and taxes are in the attached ledger.
Approved by Finance on November 2.
`),
  contract: md(`
Service agreement (draft)
Between Halden and Larchwood Studio.
Scope: brand photography for the winter release.
Term: November 2026 to January 2027.
`),
  iconsZip: md(`
icons/folder.svg
icons/file.svg
icons/upload.svg
icons/share.svg
icons/trash.svg
README.txt
`),
  pressZip: md(`
press/logo-monogram.svg
press/product-shots/
press/fact-sheet.pdf
press/founder-quotes.txt
`),
  backupZip: md(`
backup/workspace.json
backup/files/
backup/members.csv
backup/README.txt
`),
  monogram: (ink: string, paper: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160"><rect width="240" height="160" fill="${paper}"/><rect x="88" y="48" width="64" height="64" rx="16" fill="${ink}"/><path d="M106 64v32M134 64v32M106 80h28" stroke="${paper}" stroke-width="7" stroke-linecap="round"/></svg>`,
};

/* ── The drive ── */

const folder = (id: string, name: string, parent: string | null, modified: number, extra: Partial<FmItem> = {}): FmItem => ({ id, name, type: "folder", parent, modified, owner: ME, shared: [], ...extra });
const file = (id: string, name: string, kind: FileKind, parent: string | null, size: number, modified: number, extra: Partial<FmItem> = {}): FmItem => ({ id, name, type: "file", kind, parent, size, modified, owner: ME, shared: [], ...extra });

export const ITEMS: FmItem[] = [
  folder("brand", "Brand assets", null, day(0, 8, 12), { starred: true, access: "workspace" }),
  folder("logos", "Logos", "brand", day(9)),
  folder("photos", "Photography", "brand", day(2, 15, 30)),
  folder("product", "Product design", null, day(1, 16, 5), { shared: ["Theo Park", "Ines Duarte"] }),
  folder("finance", "Finance", null, day(3)),
  folder("invoices", "Invoices 2026", "finance", day(3, 9, 20)),
  folder("research", "Research", null, day(10), { owner: "Priya Raman", shared: [ME, "Sam Okafor"] }),
  folder("marketing", "Marketing", null, day(4, 11, 0), { shared: ["Ines Duarte"] }),
  folder("backups", "Backups", null, day(14)),
  folder("exports", "Old exports", null, day(40)),

  file("q4", "Q4 planning.md", "doc", null, 18 * KB, day(1, 17, 40), { starred: true, shared: ["Theo Park"], content: CONTENT.q4 }),
  file("checklist", "Launch checklist.txt", "doc", null, 6 * KB, day(0, 7, 12), { content: CONTENT.checklist }),
  file("offsite", "Team offsite.webp", "image", null, 4.2 * MB, day(2, 12, 4), { src: "/demo/workspace/team-offsite.webp" }),
  file("budget", "Budget 2027.csv", "sheet", null, 96 * KB, day(3, 14, 22), { shared: ["Priya Raman", "Sam Okafor"], content: CONTENT.budget }),
  file("walkthrough", "Product walkthrough.mp4", "video", null, 284 * MB, day(4, 10, 15), { starred: true, src: "/demo/illustrations/lanterns.mp4", duration: "2:14" }),
  file("interview", "Customer interview.mp3", "audio", null, 42 * MB, day(8), { owner: "Priya Raman", shared: [ME], src: "/demo/workspace/interview-audio.mp3", duration: "38:20" }),
  file("release", "Release notes.pdf", "pdf", null, 1.1 * MB, day(17), { content: CONTENT.releaseNotes }),

  file("guidelines", "Brand guidelines.pdf", "pdf", "brand", 8.4 * MB, day(0, 8, 12), { starred: true, content: CONTENT.guidelines }),
  file("colors", "Colour tokens.json", "code", "brand", 4 * KB, day(6), { content: CONTENT.tokens }),
  file("cover", "Launch cover.webp", "image", "brand", 3.1 * MB, day(5), { src: "/demo/workspace/launch-cover.webp" }),
  file("mono-dark", "Monogram dark.svg", "image", "logos", 12 * KB, day(9), { content: CONTENT.monogram("#17181c", "#fbfaf7") }),
  file("mono-light", "Monogram light.svg", "image", "logos", 12 * KB, day(9), { content: CONTENT.monogram("#fbfaf7", "#2f6b4f") }),
  file("harbour", "Harbour morning.webp", "image", "photos", 5.8 * MB, day(2, 15, 30), { src: "/demo/workspace/harbour-morning.webp" }),
  file("bridge", "Bridge at dusk.webp", "image", "photos", 4.9 * MB, day(2, 15, 28), { src: "/demo/workspace/bridge-dusk.webp" }),
  file("market", "Market stalls.webp", "image", "photos", 6.3 * MB, day(7), { src: "/demo/workspace/market-stalls.webp" }),
  file("window", "Window light.webp", "image", "photos", 3.6 * MB, day(7), { src: "/demo/workspace/window-light.webp" }),
  file("kitchen", "Kitchen table.webp", "image", "photos", 4.4 * MB, day(12), { src: "/demo/workspace/kitchen-table.webp" }),

  file("onboarding", "Onboarding flow.md", "doc", "product", 22 * KB, day(1, 16, 5), { owner: "Theo Park", shared: [ME, "Ines Duarte"], content: CONTENT.onboarding }),
  file("review", "Design review notes.md", "doc", "product", 9 * KB, day(3), { shared: ["Theo Park", "Ines Duarte"], content: CONTENT.review }),
  file("prototype", "Prototype recording.mp4", "video", "product", 612 * MB, day(5), { owner: "Theo Park", shared: [ME], src: "/demo/illustrations/lanterns.mp4", duration: "6:48" }),
  file("icons", "Icons export.zip", "archive", "product", 38 * MB, day(11), { content: CONTENT.iconsZip }),
  file("tokens-ts", "tokens.ts", "code", "product", 3 * KB, day(6), { content: CONTENT.tokensTs }),

  file("inv-1042", "Invoice 1042.pdf", "pdf", "invoices", 184 * KB, day(14), { content: CONTENT.invoice(1042, "Northfield Print", "$2,480.00") }),
  file("inv-1043", "Invoice 1043.pdf", "pdf", "invoices", 212 * KB, day(6), { content: CONTENT.invoice(1043, "Larchwood Studio", "$6,200.00") }),
  file("inv-1044", "Invoice 1044.pdf", "pdf", "invoices", 176 * KB, day(3, 9, 20), { content: CONTENT.invoice(1044, "Brightline Hosting", "$940.00") }),
  file("vendors", "Vendors.csv", "sheet", "invoices", 14 * KB, day(3, 9, 20), { content: CONTENT.invoicesCsv }),
  file("expenses", "Expense report October.csv", "sheet", "finance", 38 * KB, day(9), { content: CONTENT.expenses }),
  file("payroll", "Payroll summary.pdf", "pdf", "finance", 640 * KB, day(12), { content: CONTENT.payroll }),

  file("synthesis", "Interview synthesis.md", "doc", "research", 26 * KB, day(10), { owner: "Priya Raman", shared: [ME, "Sam Okafor"], content: CONTENT.synthesis }),
  file("survey", "Survey results.csv", "sheet", "research", 52 * KB, day(13), { owner: "Priya Raman", shared: [ME, "Sam Okafor"], content: CONTENT.survey }),
  file("workshop", "Workshop notes.webp", "image", "research", 2.7 * MB, day(11), { owner: "Sam Okafor", shared: [ME, "Priya Raman"], src: "/demo/workspace/notebook-flatlay.webp" }),

  file("brief", "Campaign brief.md", "doc", "marketing", 14 * KB, day(4, 11, 0), { shared: ["Ines Duarte"], content: CONTENT.brief }),
  file("social", "Social calendar.csv", "sheet", "marketing", 11 * KB, day(5), { owner: "Ines Duarte", shared: [ME], content: CONTENT.calendar }),
  file("holiday", "Holiday video.mp4", "video", "marketing", 1.4 * GB, day(8), { src: "/demo/illustrations/lanterns.mp4", duration: "1:30" }),
  file("press", "Press kit.zip", "archive", "marketing", 220 * MB, day(15), { content: CONTENT.pressZip }),

  file("backup-oct", "Workspace backup October.zip", "archive", "backups", 3.9 * GB, day(14), { content: CONTENT.backupZip }),

  file("raw", "Footage raw.mp4", "video", null, 1.2 * GB, day(20), { trashedAt: day(5), src: "/demo/illustrations/lanterns.mp4", duration: "12:05" }),
  file("old-notes", "Notes (old).md", "doc", "product", 5 * KB, day(60), { trashedAt: day(2), content: CONTENT.oldNotes }),
  file("contract", "Draft contract.pdf", "pdf", "finance", 320 * KB, day(25), { trashedAt: day(9), content: CONTENT.contract }),
];
