import { Children, type CSSProperties, type ReactNode } from "react";
import { slugify } from "@/components/ui/some-uiux/blocks/docs/docs-utils";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { KITS_LIVE } from "@/content/kits.generated";
import { SITE_URL } from "@/lib/site";
import { NextLink } from "./next-link";
import { ProseCommand } from "./prose-command";

export { FirstItem, Recolour, Things } from "./prose-things";

/*
 * Blocks for the prose pages (content/pages/*.mdx) that need the site's real addresses. Markdown code is literal, so
 * anything that shows SITE_URL goes through these. `{site}` in a string stands for SITE_URL. Looks are in docs.css;
 * src/lib/page-markdown.ts writes each of them as Markdown, so a new one needs a line there.
 */
const site = (s: string) => s.replaceAll("{site}", SITE_URL);

/** Text about the style kits, shown once the kits are out. No code blocks inside: the page's Markdown is split at them. */
export const KitsLive = ({ children }: { children: ReactNode }) => (KITS_LIVE ? children : null);

/** `shadcn add` per package manager. `items` are item names (installed by URL); `targets` are used as given. */
export function ShadcnAdd({ items = [], targets = [] }: { items?: string[]; targets?: string[] }) {
  return <ProseCommand command={`shadcn@latest add ${[...items.map((n) => `${SITE_URL}/r/${n}.json`), ...targets.map(site)].join(" ")}`} />;
}

/** Any other command of a package (`shadcn@latest init`) per package manager. */
export const Run = ({ command }: { command: string }) => <ProseCommand command={command} />;

/** Code in a prose page: the kit's CodeBlock on the frame's ink and paper. */
export function ProseCode({ code, language, filename, collapseAfter }: { code: string; language?: string; filename?: string; collapseAfter?: number }) {
  return (
    <div className="site-prose-code site-kit">
      {/* Named after its first line, so that two blocks of one page do not sound alike. */}
      <CodeBlock code={code} language={language} filename={filename} collapseAfter={collapseAfter} aria-label={`Code: ${filename ?? code.trim().split("\n")[0].slice(0, 60)}`} />
    </div>
  );
}

/** A file to copy, with its path above it. */
export const SiteFile = ({ target, lang, code }: { target: string; lang: string; code: string }) => <ProseCode code={site(code)} language={lang} filename={target} />;

/** A site address as inline code, e.g. <SiteUrl path="/r/<name>.json" />. */
export function SiteUrl({ path = "" }: { path?: string }) {
  return <code className="site-code-word">{`${SITE_URL}${path}`}</code>;
}

/**
 * A table (the MDX setup has no GFM tables, so pages write <ProseTable> with <thead>/<tbody> rows inside). It scrolls
 * sideways on narrow screens, so it is a focusable, labelled region. `keepCode`: inline code in cells never breaks
 * inside itself (a token such as `--muted-foreground` stays whole; the cell wraps between code spans instead).
 */
export function ProseTable({ label, keepCode = false, children }: { label: string; keepCode?: boolean; children: ReactNode }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="site-table" data-keep={keepCode || undefined}>
      <table>{children}</table>
    </div>
  );
}

/** A colour chip showing `light` in light mode and `dark` in dark mode (any CSS colour or var()). */
export function Swatch({ light, dark = light }: { light: string; dark?: string }) {
  return <span aria-hidden="true" style={{ "--sw-l": light, "--sw-d": dark } as CSSProperties} className="inline-block size-7 rounded-[7px] bg-[var(--sw-l)] align-middle shadow-[inset_0_0_0_1px_var(--site-line)] dark:bg-[var(--sw-d)]" />;
}

/**
 * A palette as one strip: a tile per colour with its order and hex under it. The list names each colour for screen
 * readers; the tiles themselves are decoration.
 */
export function SwatchStrip({ label, colors }: { label: string; colors: string[] }) {
  return (
    <ol aria-label={label} className="my-6 grid max-w-(--wide)! grid-cols-4 gap-x-1.5 gap-y-4 sm:grid-cols-7">
      {colors.map((c, i) => (
        <li key={c}>
          <span aria-hidden="true" style={{ background: c }} className="block h-20 rounded-(--site-r)" />
          <span className="flex flex-wrap gap-x-2 pt-1.5 text-[0.8125rem] leading-snug">
            <b className="font-[640]">{i + 1}</b>
            <span className="text-(--site-soft)">{c}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/**
 * Sequential steps, numbered. Each <Step> title is an h2 with an id, so steps are page sections in the table of contents
 * and keep their anchors (`#add-by-name`). `part`: the steps stand under a heading of their own, so their titles are h3.
 */
export const Steps = ({ children }: { children: ReactNode }) => <ol className="site-steps">{children}</ol>;

export function Step({ title, id, part = false, children }: { title: string; id?: string; part?: boolean; children?: ReactNode }) {
  const Title = part ? "h3" : "h2";
  return (
    <li>
      <Title id={id ?? slugify(title)}>{title}</Title>
      <div>{children}</div>
    </li>
  );
}

/** A short note set apart from the text: an aside, a caveat (`tone="warning"`). */
export function Note({ title, tone = "info", children }: { title?: string; tone?: "info" | "warning"; children: ReactNode }) {
  return (
    <div role="note" className="site-note" data-tone={tone}>
      {title && <b>{title}</b>}
      {Children.map(children, (c) => (typeof c === "string" ? c.trim() && <p>{c}</p> : c))}
    </div>
  );
}

const FIRST_RUN = `const run = useAgentRun();
run.emit({
  type: "actor",
  actor: { id: "agent", type: "agent", label: "Assistant", root: true },
});

return <AgentGraph run={run} />;`;

/** The Introduction's "Start here": take one thing, match your theme, feed a run, each with its guide. */
export function StartHere() {
  return (
    <Steps>
      <Step part title="Take one thing">
        <p>This puts a wrapped present into your project, as source you own. Every other item installs the same way.</p>
        <ShadcnAdd items={["gift-unwrap"]} />
        <p>
          No project yet, or no shadcn/ui in it? <NextLink href="/docs/installation">Installation</NextLink> starts from an empty folder.
        </p>
      </Step>
      <Step part title="Match your theme">
        <p>
          Everything reads your shadcn/ui tokens, in light and dark, so it looks like your site from the start. Set <code>--su-accent</code> to give it a highlight of its own. <NextLink href="/docs/theming">Theming</NextLink> lists the tokens.
        </p>
      </Step>
      <Step part title="Showing an agent at work? Feed it a run">
        <p>The agent views draw a run. You emit events into it, by hand or from your agent SDK’s stream.</p>
        <ProseCode code={FIRST_RUN} language="tsx" />
        <p>
          <NextLink href="/docs/run">Run store</NextLink> lists the events, and <NextLink href="/docs/adapters">Adapters</NextLink> has the code for three SDKs.
        </p>
      </Step>
    </Steps>
  );
}
