import { EXAMPLES, PAGES } from "@/content/index.generated";
import { loadMeta } from "@/content/loaders.generated";
import type { Ground } from "@/components/site/thing";
import { visiblePages } from "@/lib/docs";
import { groundOf } from "@/lib/grounds";
import { installCommand } from "@/lib/handoff";
import type { FlowDomain, FlowSpec, FlowState, FlowStep } from "./spec";

/** A block a flow is built from. */
export interface FlowBlock {
  name: string;
  title: string;
  /** Its docs page, when the block has one. */
  href?: string;
}

/** A flow as the /flows pages show it: the item, its spec and its frames. */
export interface FlowEntry {
  /** The journey's slug, `/flows/<slug>`. */
  slug: string;
  /** The item's slug, `flow-<slug>` (docs page, previews, pictures). */
  item: string;
  /** "Approve a tool call" (the item title without " flow"). */
  title: string;
  description: string;
  domain: FlowDomain;
  blocks: FlowBlock[];
  states: FlowState[];
  phone: boolean;
  steps: FlowStep[];
  /** Callbacks across every step, deduplicated. */
  callbacks: number;
  install: string;
  /** The colour it stands on, measured from its first screen. */
  ground: Ground;
}

const blockOf = (name: string): FlowBlock => {
  const page = PAGES[name];
  // A registry-only item (no docs page) reads from its name: "settings-api-keys" → "Settings API Keys".
  const title = page?.title ?? name.split("-").map((w) => (/^(api|mcp|ai|csv)$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))).join(" ");
  return { name, title, href: page ? `/docs/${name}` : undefined };
};

let cache: Promise<FlowEntry[]> | undefined;

/**
 * The flows in the order of their specs: every page in the Flows section whose meta exports a `flow` spec and has one example per
 * step.
 */
export function listFlows(): Promise<FlowEntry[]> {
  cache ??= (async () => {
    const pages = visiblePages().filter((p) => p.section === "Flows" && EXAMPLES[p.slug]?.length);
    const found = await Promise.all(
      pages.map(async (p) => {
        const mod = (await loadMeta[p.slug]()) as { flow?: FlowSpec };
        const spec = mod.flow;
        if (!spec || EXAMPLES[p.slug].length < spec.steps.length) return null;
        return { page: p, spec };
      }),
    );
    return found
      .filter((f): f is NonNullable<typeof f> => f !== null)
      .sort((a, b) => a.spec.order - b.spec.order)
      .map(({ page, spec }) => ({
        slug: page.slug.replace(/^flow-/, ""),
        item: page.slug,
        title: page.title.replace(/ flow$/, ""),
        description: page.description.replace(/ Steps: [^.]*\.$/, ""),
        domain: spec.domain,
        blocks: spec.blocks.map(blockOf),
        states: spec.states,
        phone: spec.phone,
        steps: spec.steps,
        callbacks: new Set(spec.steps.flatMap((s) => s.callbacks.map((c) => c.replace(/\(.*$/, "")))).size,
        install: installCommand(page.slug),
        ground: groundOf(page.slug),
      }));
  })();
  return cache;
}
