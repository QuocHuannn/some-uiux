import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { CommandBlock, DocsCallout, DocsStep, DocsSteps, FileBlock, type CalloutTone } from "@/components/ui/some-uiux/blocks/docs/docs-install";
import { PACKAGE_MANAGERS, shadcnAdd, slugify } from "@/components/ui/some-uiux/blocks/docs/docs-utils";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { cn } from "@/lib/some-uiux/utils";
import { KITS_LIVE } from "@/content/kits.generated";
import { SITE_URL } from "@/lib/site";

/*
 * Blocks for the prose pages (content/pages/*.mdx) that need the site's real addresses. Markdown code is literal, so
 * anything that shows SITE_URL goes through these. `{site}` in a string stands for SITE_URL.
 */
const site = (s: string) => s.replaceAll("{site}", SITE_URL);

/** Text about the style kits, shown once the kits are out. No code blocks inside: the page's Markdown is split at them. */
export const KitsLive = ({ children }: { children: ReactNode }) => (KITS_LIVE ? children : null);

/** `shadcn add` per package manager. `items` are item names (installed by URL); `targets` are used as given. */
export function ShadcnAdd({ items = [], targets = [] }: { items?: string[]; targets?: string[] }) {
  const all = [...items.map((n) => `${SITE_URL}/r/${n}.json`), ...targets.map(site)];
  return (
    <div className="my-4">
      <CommandBlock wrap={all.length > 1} commands={Object.fromEntries(PACKAGE_MANAGERS.map((pm) => [pm, shadcnAdd(pm, all)]))} />
    </div>
  );
}

/** A file to copy, with its path above it. */
export function SiteFile({ target, lang, code }: { target: string; lang: string; code: string }) {
  return (
    <div className="my-4">
      <FileBlock target={target} lang={lang} code={site(code)} />
    </div>
  );
}

/** A site address as inline code, e.g. <SiteUrl path="/r/<name>.json" />. */
export function SiteUrl({ path = "" }: { path?: string }) {
  return <code className="rounded bg-muted box-decoration-clone px-1 py-px font-mono text-[0.88em] break-words">{`${SITE_URL}${path}`}</code>;
}

/**
 * A table (the MDX setup has no GFM tables, so pages write <ProseTable> with <thead>/<tbody> rows inside). It scrolls
 * sideways on narrow screens, so it is a focusable, labelled region. `keepCode`: inline code in cells never breaks
 * inside itself (a token such as `--muted-foreground` stays whole; the cell wraps between code spans instead).
 */
export function ProseTable({ label, keepCode = false, children }: { label: string; keepCode?: boolean; children: ReactNode }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="my-5 overflow-x-auto rounded-xl border focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring">
      <table
        className={cn(
          "w-full border-collapse text-left text-[13.5px] leading-6 [&_td]:border-t [&_td]:px-3 [&_td]:py-2 [&_td]:align-top [&_th]:bg-muted/40 [&_th]:px-3 [&_th]:py-2 [&_th]:font-medium [&_th]:whitespace-nowrap",
          // Unbreakable tokens widen their column; the last (prose) column keeps a readable width and the table scrolls.
          keepCode && "[&_td_code]:whitespace-nowrap [&_td:last-child]:min-w-[13rem]",
        )}
      >
        {children}
      </table>
    </div>
  );
}

/** A colour chip showing `light` in light mode and `dark` in dark mode (any CSS colour or var()). */
export function Swatch({ light, dark = light }: { light: string; dark?: string }) {
  return <span aria-hidden="true" style={{ "--sw-l": light, "--sw-d": dark } as CSSProperties} className="inline-block size-5 rounded-md border bg-[var(--sw-l)] align-middle dark:bg-[var(--sw-d)]" />;
}

/**
 * A palette as one strip: a tile per colour with its order and hex under it. The list names each colour for screen
 * readers; the tiles themselves are decoration.
 */
export function SwatchStrip({ label, colors }: { label: string; colors: string[] }) {
  return (
    <ol aria-label={label} className="my-5 grid grid-cols-4 overflow-hidden rounded-xl border sm:grid-cols-7">
      {colors.map((c, i) => (
        <li key={c} className="flex flex-col border-r border-b last:border-r-0 max-sm:nth-4:border-r-0 max-sm:nth-[n+5]:border-b-0 sm:border-b-0">
          <span aria-hidden="true" style={{ background: c }} className="block h-14 sm:h-16" />
          <span className="flex items-baseline justify-between gap-1 px-2.5 py-2 font-mono text-[11.5px]">
            <span className="text-muted-foreground tabular-nums">{i + 1}</span>
            <span>{c}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/**
 * Sequential steps on the kit's numbered rail. Each <Step> title is an h2 with an id, so steps are page sections in
 * the table of contents and keep their anchors (`#add-by-name`).
 */
export function Steps({ children }: { children: ReactNode }) {
  return <DocsSteps className="my-8">{children}</DocsSteps>;
}

export function Step({ title, id, children }: { title: string; id?: string; children?: ReactNode }) {
  return (
    <DocsStep
      title={
        <h2 id={id ?? slugify(title)} className="scroll-mt-24 text-[17px] leading-snug font-semibold tracking-tight">
          {title}
        </h2>
      }
    >
      {/* Body text reads like the rest of the page, not the rail's small muted default. */}
      <div className="grid min-w-0 gap-3 pb-2 text-[15px] leading-7 text-foreground [&>*]:my-0 [&>*]:min-w-0">{children}</div>
    </DocsStep>
  );
}

/** A short note set apart from the text: an aside, a caveat (`tone="warning"`). */
export function Note({ title, tone = "info", children }: { title?: string; tone?: CalloutTone; children: ReactNode }) {
  return (
    <div className="my-6 [&_p]:my-1 [&_p]:text-[13.5px] [&_p]:leading-relaxed [&_ul]:my-1 [&_ul]:text-[13.5px] [&_ul]:leading-relaxed">
      <DocsCallout tone={tone} title={title}>
        {children}
      </DocsCallout>
    </div>
  );
}

const FIRST_RUN = `const run = useAgentRun();
run.emit({ type: "actor", actor: { id: "agent", type: "agent", label: "Assistant", root: true } });

return <AgentGraph run={run} />;`;

function More({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex w-fit items-center gap-1 text-[13.5px] font-medium text-foreground underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring">
      {children}
      <span aria-hidden="true">→</span>
    </Link>
  );
}

/** The Introduction's "Start here": install an item, match your theme, feed it a run, each with its guide. */
export function StartHere() {
  return (
    <DocsSteps className="my-8">
      <DocsStep title={<span className="text-[15.5px] font-semibold">Install an item</span>}>
        <p className="text-[14.5px] leading-relaxed text-foreground">The shadcn CLI copies it into your project as source you own.</p>
        <CommandBlock commands={Object.fromEntries(PACKAGE_MANAGERS.map((pm) => [pm, shadcnAdd(pm, [`${SITE_URL}/r/agent-graph.json`])]))} />
        <More href="/docs/installation">Installation</More>
      </DocsStep>
      <DocsStep title={<span className="text-[15.5px] font-semibold">Match your theme</span>}>
        <p className="text-[14.5px] leading-relaxed text-foreground">
          Components read your shadcn/ui tokens, in light and dark. Set <code className="rounded bg-muted box-decoration-clone px-1 py-px font-mono text-[0.88em] break-words">--su-accent</code> to give them a highlight of their own.
        </p>
        <More href="/docs/theming">Theming</More>
      </DocsStep>
      <DocsStep title={<span className="text-[15.5px] font-semibold">Feed a run</span>}>
        <p className="text-[14.5px] leading-relaxed text-foreground">Agent views draw a run: emit events into it, by hand or from your agent SDK’s stream.</p>
        <CodeBlock code={FIRST_RUN} language="tsx" wrapToggle={false} />
        <span className="flex flex-wrap gap-x-5 gap-y-1">
          <More href="/docs/run">Run</More>
          <More href="/docs/adapters">Adapters</More>
        </span>
      </DocsStep>
    </DocsSteps>
  );
}
