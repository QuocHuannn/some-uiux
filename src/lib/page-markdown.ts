/**
 * Every docs page as Markdown for AI agents, built on the server from the same sources the pages render: an item's
 * meta file and examples, or a prose page's MDX. Feeds the Copy page menu, the per-page Markdown files
 * (/docs/md/<slug>.md), the agent prompts (/docs/md/<slug>.prompt.md), /llms.txt and /llms-full.txt.
 */
import fs from "node:fs";
import path from "node:path";
import { EXAMPLES, PAGES, type PageEntry } from "@/content/index.generated";
import { loadMeta } from "@/content/loaders.generated";
import type { ItemMeta, PropRow } from "@/content/types";
import registry from "../../registry.json";
import { getPage, isDoc, visibleNav, visiblePages } from "./docs";
import { exampleItem } from "./example-item";
import { installCommand, markdownPath } from "./handoff";
import { kitLines } from "./kit-markdown";
import { KITS_LIVE } from "./kits";
import { SITE_NAME, SITE_URL } from "./site";

interface RegistryItem {
  name: string;
  title?: string;
  description?: string;
  registryDependencies?: string[];
  files?: { path: string; target?: string }[];
}

/** Every registry item the kit ships. */
const ALL_ITEMS = registry.items as RegistryItem[];
const ITEM_BY_NAME = new Map(ALL_ITEMS.map((i) => [i.name, i]));

/** The installed file a kit import resolves to ("components/ui/some-uiux/button"), without its extension, → its item. */
const ITEM_BY_FILE = new Map(
  ALL_ITEMS.flatMap((i) =>
    (i.files ?? []).map((f) => {
      // A file without a target installs where its registry path says: registry/<repo>/ui/… → components/ui/…, registry/<repo>/lib/… → lib/….
      const target =
        f.target ??
        f.path
          .replace(/^registry\/[^/]+\/ui\//, "components/ui/")
          .replace(/^registry\/[^/]+\//, "");
      return [
        target.replace(/\.(tsx?|css)$/, "").replace(/\/index$/, ""),
        i.name,
      ] as const;
    }),
  ),
);

/** An item and every item it installs with it (its registry dependencies, followed through). */
function installedWith(name: string): Set<string> {
  const out = new Set<string>();
  const visit = (n: string) => {
    if (out.has(n)) return;
    out.add(n);
    for (const dep of ITEM_BY_NAME.get(n)?.registryDependencies ?? []) {
      const d =
        dep.match(/\/r\/([^/]+)\.json$/)?.[1] ??
        dep.match(/^@some-uiux\/(.+)$/)?.[1];
      if (d) visit(d);
    }
  };
  visit(name);
  return out;
}

/**
 * The first example as an agent should read it next to the item `name`: the imports of the docs' own scaffolding
 * (`@/components/docs/*`: example panels and demo controls, not part of the kit) taken out and their names listed,
 * and the kit items it imports that installing `name` does not bring along.
 */
function readerExample(
  slug: string,
  file: string,
  name: string,
): { code: string; scaffolding: string[]; extras: string[] } {
  const source = exampleSource(slug, file);
  const scaffolding: string[] = [];
  const code = source.replace(
    /^import\s([^;]*?)\sfrom\s+["']@\/components\/docs\/[^"']+["'];?[ \t]*\n/gm,
    (_, what: string) => {
      scaffolding.push(
        ...what
          .replace(/^type\s+/, "")
          .replace(/[{}]/g, "")
          .split(",")
          .map((s) => s.trim().replace(/^type\s+/, ""))
          .filter(Boolean),
      );
      return "";
    },
  );
  const extras = new Set<string>();
  // Only an item the registry knows has dependencies to compare against.
  const have = ITEM_BY_NAME.has(name) ? installedWith(name) : undefined;
  if (have)
    for (const [, from] of source.matchAll(
      /^import\s[^;]*?from\s+["']@\/((?:components\/ui|lib)\/some-uiux\/[^"']+)["']/gm,
    )) {
      const item = ITEM_BY_FILE.get(from.replace(/\/index$/, ""));
      if (item && !have.has(item)) extras.add(item);
    }
  return { code, scaffolding, extras: [...extras] };
}

/** What a reader of an example needs to know besides its code: the scaffolding to replace and the extra installs. */
function exampleNotes({
  scaffolding,
  extras,
}: {
  scaffolding: string[];
  extras: string[];
}): string[] {
  const out: string[] = [];
  if (scaffolding.length)
    out.push(
      `${scaffolding.map((s) => `\`${s}\``).join(", ")} ${scaffolding.length === 1 ? "is" : "are"} this docs site's demo scaffolding (panels and controls around the preview), not part of the kit: their imports are left out; replace them with your own layout.`,
      "",
    );
  if (extras.length)
    out.push(
      `The example also uses ${extras.join(", ")}, which ${extras.length === 1 ? "is" : "are"} not installed with it. Add ${extras.length === 1 ? "it" : "them"} too:`,
      "",
      fence(
        "bash",
        extras.map((e) => installCommand(e)).join("\n"),
      ),
      "",
    );
  return out;
}

const pageUrl = (slug: string) => `${SITE_URL}/docs/${slug}`;
const mdUrl = (slug: string) => `${SITE_URL}${markdownPath(slug)}`;
/** Site-relative links in meta text ("[run store](/docs/run)") as absolute ones, so they work outside the site. */
const absolute = (text: string) => text.replace(/\]\(\//g, `](${SITE_URL}/`);
const fence = (lang: string, code: string) =>
  ["```" + lang, code.replace(/\n+$/, ""), "```"].join("\n");

/** Pages with a prose body (content/pages/<slug>.mdx) rather than an item meta. */
const proseFile = (slug: string) =>
  path.join(process.cwd(), "content/pages", `${slug}.mdx`);
const isProse = (slug: string) => fs.existsSync(proseFile(slug));

async function metaOf(slug: string): Promise<ItemMeta | undefined> {
  return loadMeta[slug] ? (await loadMeta[slug]()).default : undefined;
}

/** The examples of a page, in order. */
const examplesOf = (slug: string) => EXAMPLES[slug] ?? [];

/**
 * An example's source as a reader copies it: without the exports only the docs read (`title`, `flush`), and
 * without the blank lines they leave behind.
 */
export function exampleSource(slug: string, file: string): string {
  return fs
    .readFileSync(
      path.join(
        process.cwd(),
        "content/items",
        slug,
        "examples",
        `${file}.tsx`,
      ),
      "utf8",
    )
    .replace(/^export const (?:title|flush)\s*=\s*[^;\n]*;?[ \t]*\n/gm, "")
    .replace(/\n{3,}/g, "\n\n");
}

/**
 * The imports of the item `name` in an example (what a project writes after installing it): its own folder or file
 * under the kit, else every kit import the example has.
 */
function kitImports(source: string, name: string): string[] {
  const all = [
    ...source.matchAll(
      /^import\s[^;]*?from\s+["'](@\/(?:components\/ui|lib)\/some-uiux\/[^"']+)["'];?/gm,
    ),
  ].map((m) => ({ line: m[0].replace(/\s*\n\s*/g, " ").trim(), from: m[1] }));
  const own = all.filter(
    (i) => i.from.endsWith(`/${name}`) || i.from.includes(`/${name}/`),
  );
  return (own.length ? own : all).map((i) => i.line);
}

const propLine = (r: PropRow) =>
  `- \`${r.name}\`: \`${r.type}\`${r.default ? `, default \`${r.default}\`` : ""}. ${absolute(r.description)}`;

function installLines(m: ItemMeta): string[] {
  const name = m.registry[0];
  if (!name) return [];
  return [
    "## Installation",
    "",
    "Needs a React project with shadcn/ui set up (components.json). The CLI copies the source into components/ui/some-uiux.",
    "",
    fence("bash", installCommand(name)),
    "",
  ];
}

/** Notes about keyboard, screen readers and motion: the page's accessibility notes and its focus and motion states. */
function a11yNotes(m: ItemMeta): string[] {
  const notes = m.notes
    .filter((n) => /accessib|keyboard/i.test(n.title))
    .flatMap((n) => n.paragraphs);
  const states = m.states
    .filter((s) => /focus|reduced motion|keyboard/i.test(s.state))
    .map(
      (s) =>
        `${s.state}: ${s.moves}${/^(none|0ms)/.test(s.timing) ? "" : ` (${s.timing})`}.`,
    );
  return [...notes, ...states].map(absolute);
}

/** An item page (component, block, template, or a doc page described by a meta file) as Markdown. */
function itemMarkdown(p: PageEntry, m: ItemMeta): string {
  const out = [`# ${m.title}`, "", `> ${absolute(m.description)}`, ""];
  const where = [m.section, m.category].filter(Boolean).join(" / ");
  out.push(
    ...([
      where && `- Section: ${where}`,
      `- Docs: ${pageUrl(p.slug)}`,
    ].filter(Boolean) as string[]),
  );
  if (m.usedFor.length) out.push(`- Used for: ${m.usedFor.join("; ")}`);
  out.push("");
  if (!isDoc(p)) out.push(...installLines(m));

  const examples = examplesOf(p.slug);
  if (examples[0]) {
    const ex = readerExample(p.slug, examples[0].file, m.registry[0] ?? "");
    out.push(
      "## Example",
      "",
      examples.length > 1
        ? `The first example on the page, ${examples[0].title}:`
        : "The example on the page:",
      "",
      fence("tsx", ex.code),
      "",
      ...exampleNotes(ex),
    );
    if (examples.length > 1)
      out.push(
        "Other examples on the page:",
        "",
        ...examples.slice(1).map((e) => `- ${e.title}`),
        "",
      );
  }
  if (m.handles.length)
    out.push(
      "## What it handles",
      "",
      ...m.handles.map((h) => `- ${absolute(h)}`),
      "",
    );
  if (m.states.length)
    out.push(
      "## States",
      "",
      ...m.states.map((s) => `- **${s.state}**: ${s.moves} (${s.timing})`),
      "",
    );
  if (m.worksWith.length) {
    out.push(
      "## Works with",
      "",
      ...m.worksWith.map(
        (w) =>
          `- ${getPage(w.slug) ? `[${w.title}](${mdUrl(w.slug)})` : w.title}: ${absolute(w.note)}`,
      ),
      "",
    );
  }
  const note = (n: { title: string; paragraphs: string[] }) =>
    out.push(
      `## ${n.title}`,
      "",
      ...n.paragraphs.flatMap((x) => [absolute(x), ""]),
    );
  m.notes.filter((n) => n.title === "Usage").forEach(note);
  if (m.props.length) {
    out.push("## Props", "");
    for (const t of m.props) {
      if (t.title) out.push(`### ${t.title}`, "");
      out.push(...t.rows.map(propLine), "");
    }
  }
  m.notes.filter((n) => n.title !== "Usage").forEach(note);
  if (m.whenToUse.length)
    out.push(
      "## When to use",
      "",
      ...m.whenToUse.map((s) => `- ${absolute(s)}`),
      "",
    );
  if (m.whenNotToUse.length)
    out.push(
      "## When not to use",
      "",
      ...m.whenNotToUse.map((s) => `- ${absolute(s)}`),
      "",
    );
  return (
    out
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trimEnd() + "\n"
  );
}

/* ── Prose pages: MDX to Markdown ── */

/** The cells of each <tr> in a <ProseTable>, inner tags dropped. */
function tableMarkdown(html: string): string {
  const rows = [...html.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((r) =>
    [...r[1].matchAll(/<t[hd]>([\s\S]*?)<\/t[hd]>/g)].map((c) =>
      c[1]
        .replace(/<span className="sr-only">[^<]*<\/span>/g, "")
        .replace(/<[^>]+>/g, "")
        .replace(/\|/g, "\\|")
        .trim(),
    ),
  );
  if (!rows.length) return "";
  // A column with no text (colour swatches) says nothing in Markdown.
  const keep = rows[0].map((_, i) => rows.some((r) => r[i]));
  const cols = rows.map((r) => r.filter((_, i) => keep[i]));
  return [
    `| ${cols[0].join(" | ")} |`,
    `| ${cols[0].map(() => "---").join(" | ")} |`,
    ...cols.slice(1).map((r) => `| ${r.join(" | ")} |`),
  ].join("\n");
}

const attr = (jsx: string, name: string) =>
  jsx.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
const arrayAttr = (jsx: string, name: string): string[] => {
  const raw = jsx.match(new RegExp(`\\b${name}=\\{(\\[[^\\]]*\\])\\}`))?.[1];
  return raw ? (JSON.parse(raw) as string[]) : [];
};
const site = (s: string) => s.replaceAll("{site}", SITE_URL);
/** A self-closing JSX tag named `name` (any name for "[A-Z]\\w*"); attribute values may hold ">" ("/r/<name>.json"). */
const tag = (name: string) =>
  new RegExp(
    `<(?:${name})(?:\\s+\\w+(?:=(?:"[^"]*"|\\{\\[[^\\]]*\\]\\}|\\{[^}]*\\}))?)*\\s*\\/>`,
    "g",
  );

/** The kit's sections with their real page counts and categories (the Introduction's map, as text). */
function catalogMarkdown(): string {
  return visibleNav()
    .filter((s) => s.id !== "docs")
    .map(
      (s) =>
        `- **${s.label}** (${new Set(s.categories.flatMap((c) => c.pages)).size} pages): ${s.categories.map((c) => c.label).join(", ")}`,
    )
    .join("\n");
}

const START_HERE = () =>
  [
    "1. **Take one thing.** This puts a wrapped present into your project, as source you own. Every other item installs the same way:",
    "",
    fence("bash", installCommand("gift-unwrap")),
    "",
    `   No project yet, or no shadcn/ui in it? Start here: ${pageUrl("installation")}`,
    `2. **Match your theme.** Everything reads your shadcn/ui tokens, in light and dark. Set \`--su-accent\` to give it a highlight of its own. More: ${pageUrl("theming")}`,
    `3. **Showing an agent at work? Feed it a run.** The agent views draw a run: emit events into it, by hand or from your agent SDK's stream. More: ${pageUrl("run")}, ${pageUrl("adapters")}`,
  ].join("\n");

/**
 * A prose page's MDX as plain Markdown: top-level imports and exports dropped, the docs components written out
 * (install commands, site addresses, steps, notes, tables), demos that only work on the page named as such, and site
 * links made absolute. Code blocks and inline code are left exactly as written.
 */
function mdxToMarkdown(src: string, slug: string): string {
  const live = `_(Shown live on the web page: ${pageUrl(slug)})_`;
  // String constants the page passes to components (`export const registryConfig = \`…\`;`).
  const consts = new Map<string, string>();
  src = src.replace(
    /^export const (\w+) = `([\s\S]*?)`;\n/gm,
    (_, name: string, value: string) => {
      consts.set(name, value.replace(/\\\$/g, "$"));
      return "";
    },
  );
  // Split on fenced code blocks: only the text between them is MDX.
  const parts = src.split(/(^```[^\n]*\n[\s\S]*?^```$)/m);
  return parts
    .map((part, i) => {
      if (i % 2 === 1) return part;
      const code: string[] = [];
      let t = part
        .replace(/^import .*$/gm, "")
        // Inline code stays literal: park it while the tags are rewritten.
        .replace(/`[^`\n]+`/g, (m) => `\u0000${code.push(m) - 1}\u0000`)
        .replace(
          /<KitsLive>([\s\S]*?)<\/KitsLive>/g,
          (_, body: string) => (KITS_LIVE ? body : ""),
        )
        .replace(
          /<ProseTable\b[^>]*>([\s\S]*?)<\/ProseTable>/g,
          (_, body: string) => tableMarkdown(body),
        )
        .replace(tag("ShadcnAdd"), (t) =>
          fence(
            "bash",
            `npx shadcn@latest add ${[...arrayAttr(t, "items").map((n) => `${SITE_URL}/r/${n}.json`), ...arrayAttr(t, "targets").map(site)].join(" ")}`,
          ),
        )
        .replace(tag("Run"), (t) => fence("bash", `npx ${attr(t, "command")}`))
        // Things shown beside the text: their pages.
        .replace(tag("Things"), (t) =>
          arrayAttr(t, "slugs")
            .map((s) => getPage(s))
            .filter((p) => p !== undefined)
            .map((p) => `- [${p.title}](${mdUrl(p.slug)})`)
            .join("\n"),
        )
        .replace(tag("SiteFile"), (t) => {
          const ref = t.match(/\bcode=\{(\w+)\}/)?.[1];
          const body = ref ? (consts.get(ref) ?? "") : (attr(t, "code") ?? "");
          return `\`${attr(t, "target")}\`:\n\n${fence(attr(t, "lang") ?? "", site(body))}`;
        })
        .replace(
          tag("SiteUrl"),
          (t) => `\`${SITE_URL}${attr(t, "path") ?? ""}\``,
        )
        .replace(/<\/?Steps>/g, "")
        .replace(/<Step\b[^>]*>/g, (t) => `### ${attr(t, "title")}`)
        .replace(/<\/Step>/g, "")
        .replace(
          /<Note\b([^>]*)>([\s\S]*?)<\/Note>/g,
          (_, attrs: string, body: string) => {
            const title = attr(attrs, "title");
            const lines = body.trim().split("\n");
            return [
              ...(title ? [`> **${title}**`, ">"] : []),
              ...lines.map((l) => (l ? `> ${l}` : ">")),
            ].join("\n");
          },
        )
        .replace(tag("StartHere"), START_HERE)
        .replace(tag("CatalogMap"), catalogMarkdown)
        // Anything else is a live demo or a table computed from the code: it exists on the web page only.
        .replace(tag("[A-Z]\\w*"), live)
        .replace(/\]\(\//g, `](${SITE_URL}/`);
      t = t.replace(/\u0000(\d+)\u0000/g, (_, n: string) => code[Number(n)]);
      return t;
    })
    .join("")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function proseMarkdown(p: PageEntry): string {
  const body = mdxToMarkdown(
    fs.readFileSync(proseFile(p.slug), "utf8"),
    p.slug,
  );
  return `# ${p.title}\n\n> ${p.description}\n\n- Docs: ${pageUrl(p.slug)}\n\n${body}\n`;
}

/** A listed page as Markdown, or undefined for a page this build does not list. */
export async function pageMarkdown(slug: string): Promise<string | undefined> {
  const p = getPage(slug);
  if (!p) return undefined;
  if (isProse(slug)) return proseMarkdown(p);
  const m = await metaOf(slug);
  return m
    ? itemMarkdown(p, m)
    : `# ${p.title}\n\n> ${p.description}\n\n- Docs: ${pageUrl(slug)}\n`;
}

/** Longest example a prompt carries whole; a longer one is left to the page's Markdown. */
const PROMPT_EXAMPLE_LINES = 120;
/** Props a prompt lists; the rest are in the Markdown. */
const PROMPT_PROPS = 10;

/**
 * "Copy prompt for your agent": what a coding agent needs to add an item, all from the page's own data: the install
 * command, the imports and the example as the page shows them, the main props and the accessibility notes. Undefined
 * for pages that install nothing (prose and doc pages). `n`: the same for an example that needs another item of the page
 * (exampleItem), undefined for one that does not.
 */
export async function agentPrompt(slug: string, n?: number): Promise<string | undefined> {
  const p = getPage(slug);
  if (!p || isDoc(p) || isProse(slug)) return undefined;
  const m = await metaOf(slug);
  const name = m && (n === undefined ? m.registry[0] : exampleItem(m, n));
  if (!m || !name) return undefined;
  const variant = n === undefined ? undefined : ITEM_BY_NAME.get(name);
  const first = n === undefined ? examplesOf(slug)[0] : examplesOf(slug).find((e) => e.n === n);
  const ex = first ? readerExample(slug, first.file, name) : undefined;
  const imports = ex ? kitImports(ex.code, name) : [];
  const rows = m.props
    .flatMap((t) => t.rows)
    .filter((r) => !r.name.startsWith("..."));
  const a11y = a11yNotes(m);
  const out = [
    `Add the ${variant?.title ?? m.title} ${m.section === "Templates" ? "template" : m.section === "Blocks" ? "block" : "component"} from some-uiux (a React, Tailwind and shadcn/ui kit) to this project.`,
    "",
    `What it is: ${absolute(variant?.description ?? m.description)}`,
    `Docs: ${pageUrl(slug)} (as Markdown: ${mdUrl(slug)})`,
    "",
    "1. Install it with the shadcn CLI from the project root (needs shadcn/ui set up, a components.json):",
    "",
    fence("bash", installCommand(name)),
    "",
  ];
  if (imports.length)
    out.push("2. Import it:", "", fence("tsx", imports.join("\n")), "");
  if (ex) {
    const lines = ex.code.split("\n").length;
    out.push(
      // The Markdown page has the code of its first example only.
      ...(variant || lines <= PROMPT_EXAMPLE_LINES
        ? [
            `${imports.length ? 3 : 2}. Use it like the docs example (replace the demo data with mine):`,
            "",
            fence("tsx", ex.code),
            "",
          ]
        : [
            `${imports.length ? 3 : 2}. The docs example (${lines} lines) is under "Example" in ${mdUrl(slug)}; follow it and replace the demo data with mine.`,
            "",
          ]),
      ...exampleNotes(ex),
    );
  }
  if (rows.length)
    out.push(
      "Key props:",
      "",
      ...rows.slice(0, PROMPT_PROPS).map(propLine),
      ...(rows.length > PROMPT_PROPS
        ? [`- …and ${rows.length - PROMPT_PROPS} more in the Markdown page.`]
        : []),
      "",
    );
  if (a11y.length)
    out.push("Accessibility (keep it):", "", ...a11y.map((n) => `- ${n}`), "");
  out.push(
    "Keep the installed source as it is unless I ask; style it through my shadcn/ui theme tokens.",
  );
  return out.join("\n").replace(/\n{3,}/g, "\n\n") + "\n";
}

/* ── llms.txt ── */

/** A description cut to its first sentence, for one line of llms.txt. */
function oneLine(text: string, max = 180): string {
  const first = text.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? text;
  if (first.length <= max) return first;
  return `${first.slice(0, first.lastIndexOf(" ", max - 1))}…`;
}

/** Listed pages under their sidebar section and category (each page once, where the sidebar lists it first). */
function listedGroups(): { heading: string; pages: PageEntry[] }[] {
  const seen = new Set<string>();
  return visibleNav().flatMap((s) =>
    s.categories
      .map((c) => ({
        heading: c.label ? `${s.label}: ${c.label}` : s.label,
        pages: c.pages
          .filter((slug) => !seen.has(slug) && seen.add(slug))
          .map((slug) => PAGES[slug]),
      }))
      .filter((g) => g.pages.length > 0),
  );
}

function llmsHeader(): string[] {
  const intro = PAGES.introduction?.description ?? "";
  return [
    `# ${SITE_NAME}`,
    "",
    `> ${intro}`,
    "",
    `Items install as source with the shadcn CLI: \`${installCommand("<name>")}\`.`,
    `Every page below is Markdown at /docs/md/<slug>.md; the web page is /docs/<slug>. Everything in one file: ${SITE_URL}/llms-full.txt`,
    "",
    `MCP: add the registry to components.json and run \`npx shadcn@latest mcp init --client claude\` (${pageUrl("ai-and-mcp")}).`,
    "",
  ];
}

/** /llms.txt: every listed page with a one-line description, grouped as the sidebar groups them. */
export function llmsTxt(): string {
  const out = llmsHeader();
  if (KITS_LIVE)
    out.push(
      "## Style kits",
      "",
      `For a whole new site, start here: finished pages whose items, colours and fonts go together. As data: ${SITE_URL}/kits.json`,
      "",
      ...kitLines(),
      "",
    );
  for (const g of listedGroups()) {
    out.push(`## ${g.heading}`, "");
    for (const p of g.pages) {
      out.push(
        `- [${p.title}](${mdUrl(p.slug)}): ${oneLine(p.description)}`,
      );
    }
    out.push("");
  }
  return out.join("\n");
}

/** One item in llms-full.txt: what it is, how to install and import it, its props; no example code or states. */
async function itemSummary(p: PageEntry): Promise<string> {
  const m = await metaOf(p.slug);
  const out = [
    `### ${p.title}`,
    "",
    absolute(p.description),
    "",
    `Docs: ${mdUrl(p.slug)}`,
  ];
  if (!m) return out.join("\n");
  const name = m.registry[0];
  if (name && !isDoc(p)) out.push(`Install: \`${installCommand(name)}\``);
  const ex = examplesOf(p.slug)[0];
  const imports =
    ex && name ? kitImports(exampleSource(p.slug, ex.file), name) : [];
  if (imports.length) out.push(`Import: \`${imports.join(" ")}\``);
  if (m.usedFor.length) out.push(`Used for: ${m.usedFor.join("; ")}`);
  // Prop names and types on one line; what each does is in the page's Markdown.
  const rows = m.props.flatMap((t) => t.rows);
  if (rows.length)
    out.push(
      `Props: ${rows.map((r) => `\`${r.name}\`: \`${r.type}\``).join("; ")}`,
    );
  return out.join("\n");
}

/**
 * /llms-full.txt: the docs pages whole, then every item in short form (description, install, import, used for, props).
 * Example code, states and long notes stay in the per-page Markdown, which keeps this file a size an agent can read.
 */
export async function llmsFullTxt(): Promise<string> {
  const out = [...llmsHeader(), ""];
  const groups = listedGroups();
  for (const g of groups) {
    out.push(`## ${g.heading}`, "");
    for (const p of g.pages) {
      if (isProse(p.slug) || isDoc(p)) {
        const md = await pageMarkdown(p.slug);
        // The page's headings move down two levels, under the group heading.
        if (md) out.push(md.replace(/^(#{1,4}) /gm, "$1## "), "");
      } else out.push(await itemSummary(p), "");
    }
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n");
}

/** Slugs that get a Markdown file (every listed page) and those that also get a prompt (pages that install an item, and their examples that need another one). */
export async function markdownFiles(): Promise<string[]> {
  const pages = visiblePages();
  const prompts = await Promise.all(
    pages.map(async (p) =>
      !isDoc(p) &&
      !isProse(p.slug) &&
      (await metaOf(p.slug))?.registry[0]
        ? p.slug
        : null,
    ),
  );
  const installs = prompts.filter((s): s is string => s !== null);
  const variants = await Promise.all(
    installs.map(async (s) => {
      const m = await metaOf(s);
      return examplesOf(s).flatMap((e) => (m && exampleItem(m, e.n) ? [`${s}.${e.n}.prompt.md`] : []));
    }),
  );
  return [...pages.map((p) => `${p.slug}.md`), ...installs.map((s) => `${s}.prompt.md`), ...variants.flat()];
}
