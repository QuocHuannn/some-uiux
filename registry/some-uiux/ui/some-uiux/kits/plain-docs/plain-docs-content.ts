/**
 * The words of the Plain Docs kit: the docs and the help pages of Dunlin, a made-up tool that backs up Postgres.
 * Replace them with yours; the pages only read what is exported here.
 */
import type { HelpArticle, HelpCategory } from "../../blocks/content/help-center";
import type { SearchResult } from "../../blocks/content/search-results";
import type { DocsCategory } from "../../blocks/sidebar/sidebar-docs";
import type { TocProgressItem } from "../../toc-progress/toc-progress";

export const NAME = "Dunlin";

/** Point these at your routes, here and in what each screen gives PlainDocsFrame as `active`. */
export const NAV = [
  { label: "Docs", href: "#/docs" },
  { label: "Help", href: "#/help" },
  { label: "Releases", href: "#/releases" },
];

export const PAGES: DocsCategory[] = [
  {
    id: "start",
    label: "Get started",
    pages: [
      { id: "what", label: "What Dunlin does", href: "#what" },
      { id: "install", label: "Install", href: "#install" },
      { id: "first", label: "Your first backup", href: "#first" },
    ],
  },
  {
    id: "backups",
    label: "Backups",
    pages: [
      { id: "schedule", label: "Set a schedule", href: "#schedule" },
      { id: "keep", label: "What is kept, and for how long", href: "#keep" },
      { id: "encryption", label: "Encryption", href: "#encryption" },
      { id: "checks", label: "Nightly checks", href: "#checks" },
    ],
  },
  {
    id: "restores",
    label: "Restores",
    pages: [
      { id: "restore", label: "Restore a database", href: "#restore" },
      { id: "one-table", label: "Restore one table", href: "#one-table" },
      { id: "new-server", label: "Move to a new server", href: "#new-server" },
    ],
  },
  {
    id: "reference",
    label: "Reference",
    pages: [
      { id: "commands", label: "Commands", href: "#commands" },
      { id: "config", label: "The config file", href: "#config" },
      { id: "exit-codes", label: "Exit codes", href: "#exit-codes" },
    ],
  },
];

/* ── The docs page: restoring a database ── */

export const TOC: TocProgressItem[] = [
  { id: "before", label: "Before you start" },
  { id: "steps", label: "Bring it back" },
  { id: "options", label: "Options" },
  { id: "time", label: "How long it takes" },
  { id: "undo", label: "Go back again" },
];

export const LIST = `$ dunlin list shop

BACKUP  TAKEN (UTC)       SIZE
b_0412  2026-12-24 02:00  3.1 GB
b_0411  2026-12-23 02:00  3.1 GB
b_0410  2026-12-22 02:00  3.0 GB
27 more, back to 2026-11-25`;

export const RESTORE = `$ dunlin restore shop \\
    --at "2026-12-24 06:10" \\
    --into shop_check

Reading b_0412       3.1 GB
Replaying changes    to 06:10 UTC
Building indexes     41 of 41
shop_check is ready  6 min 12 s`;

export const CHECK = `select max(created_at) from orders;

-- 2026-12-24 06:09:48+00`;

export const SWAP = `alter database shop
  rename to shop_broken;
alter database shop_check
  rename to shop;`;

export const UNDO = `alter database shop
  rename to shop_check;
alter database shop_broken
  rename to shop;`;

export const OPTIONS = [
  { name: "--at", value: "time", text: "The moment to go back to, in UTC. Any second since your oldest backup. Without it you get the newest backup as it was taken." },
  { name: "--into", value: "name", text: "The database to restore into. It has to be new. Dunlin never writes over a database that exists." },
  { name: "--tables", value: "list", text: "Only these tables, separated by commas. Tables they point to are not brought along." },
  { name: "--jobs", value: "number", text: "How many indexes to build at once. The default is half of the server's cores." },
  { name: "--dry-run", value: "", text: "Say what would happen and how much disk it needs, then stop." },
];

export const TIMES = [
  { size: "1 GB", read: "20 s", total: "2 min" },
  { size: "10 GB", read: "3 min", total: "18 min" },
  { size: "100 GB", read: "28 min", total: "3 h" },
];

/* ── The help page ── */

export const CATEGORIES: HelpCategory[] = [
  { id: "failed", title: "A backup failed", description: "Emails you got from us, and what to do about them." },
  { id: "restores", title: "Getting data back", description: "Restores that stop, run long or miss something." },
  { id: "servers", title: "Servers and access", description: "Connections, roles and firewalls." },
  { id: "account", title: "Plan and account", description: "Invoices, people and closing an account." },
];

const p = (text: string) => ({ type: "p" as const, text });
const steps = (...items: string[]) => ({ type: "ol" as const, items });
const code = (text: string) => ({ type: "code" as const, code: text, lang: "bash" });

export const ARTICLES: HelpArticle[] = [
  {
    id: "no-space",
    category: "failed",
    title: "The email says there is no space left",
    summary: "The disk is full. Old backups are safe.",
    popular: true,
    blocks: [p("Dunlin writes a backup to disk before it uploads it, so it needs room for one compressed backup. Last night there was none. Nothing old was deleted to make room."), steps("Free some space, or point work_dir in the config file at a larger disk.", "Run the backup again by hand."), code("dunlin backup shop"), p("If it goes through, the next night runs as usual.")],
  },
  {
    id: "missed-night",
    category: "failed",
    title: "A night is missing from the list",
    summary: "The server was off at the time.",
    popular: true,
    blocks: [p("Dunlin runs on your server, so it cannot run while the server is off. When it starts again it takes the missed backup within ten minutes, and the list shows that later time."), p("You can still go back to any second of that night, as long as the server's own change log is there.")],
  },
  {
    id: "check-failed",
    category: "failed",
    title: "The nightly check failed",
    summary: "The backup was taken, but it could not be restored in a test.",
    blocks: [p("Every night Dunlin restores the newest backup into an empty database and counts the rows. If that fails, treat the backup as broken and take another one."), code("dunlin backup shop --check now")],
  },
  {
    id: "stuck",
    category: "restores",
    title: "A restore stands still at “Building indexes”",
    summary: "It is working. Indexes take long.",
    popular: true,
    blocks: [p("Reading the data is the quick part. Building the indexes takes four to six times as long, and the counter only moves when one is finished. One large index can hold it for an hour."), p("Look at the server's processors. If they are busy, let it run.")],
  },
  {
    id: "older",
    category: "restores",
    title: "I need something older than thirty days",
    summary: "Monthly backups are kept for a year.",
    popular: true,
    blocks: [p("For thirty days you can go back to any second. After that Dunlin keeps the backup from the first night of each month, for a year."), code("dunlin list shop --monthly")],
  },
  {
    id: "wrong-time",
    category: "restores",
    title: "The restored data is an hour off",
    summary: "Times are in UTC, not in your own time zone.",
    blocks: [p("The time after --at is read as UTC. Add your offset to it to use your own clock, for example 2026-12-24 07:10+01.")],
  },
  {
    id: "refused",
    category: "servers",
    title: "Connection refused",
    summary: "Postgres does not listen there.",
    popular: true,
    blocks: [p("Check host and port in the config file first. If Dunlin runs on another machine, Postgres has to listen on more than localhost."), code("dunlin doctor")],
  },
  {
    id: "role",
    category: "servers",
    title: "Which role does Dunlin need?",
    summary: "One that may read everything and stream changes.",
    blocks: [p("Make a role of its own for it. It has to read every table and have the replication attribute. It does not need to be a superuser.")],
  },
  {
    id: "invoice",
    category: "account",
    title: "Send invoices to someone else",
    summary: "Add a billing address under Plan.",
    blocks: [p("Open Plan and add the address under Invoices. Past invoices are in the same place.")],
  },
  {
    id: "leave",
    category: "account",
    title: "What happens to my backups if I leave?",
    summary: "They are yours. They stay readable without Dunlin.",
    blocks: [p("Backups are in the format of pg_dump, so pg_restore opens them without Dunlin. Copies we hold for you are deleted thirty days after you close the account.")],
  },
];

/* ── Search, over both ── */

export const SEARCH_TYPES = [
  { value: "docs", label: "Docs" },
  { value: "help", label: "Help" },
];
export const SEARCH_HINTS = ["restore", "schedule", "no space left", "role"];

export const SEARCHABLE: (SearchResult & { text: string })[] = [
  ...PAGES.flatMap((s) => s.pages.map((d) => ({ id: d.id, type: "docs", title: d.label, crumbs: ["Docs", s.label], href: d.href, text: s.label }))),
  ...ARTICLES.map((a) => ({ id: a.id, type: "help", title: a.title, excerpt: a.summary, crumbs: ["Help", CATEGORIES.find((c) => c.id === a.category)?.title ?? ""], href: `#${a.id}`, text: a.summary ?? "" })),
];

export const FOOTER = [
  { label: "Terms", href: "#terms" },
  { label: "Privacy", href: "#privacy" },
  { label: "Status", href: "#status" },
];
