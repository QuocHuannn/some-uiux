import { NextLink } from "@/components/docs/next-link";
import { ArrowLink, SectionHeading } from "@/components/ui/some-uiux/blocks/marketing/section-heading";
import type { PicItem, ReleaseTeaser } from "../data";
import { CONTAINER, FOCUS, OldAnchor, Section, TwoTone } from "../section";
import { WallRows } from "./wall-rows";

/**
 * The library at a glance: two rows of real item pictures drifting in opposite directions, each card a link to its page,
 * with what the newest release added. `items` are brand-free pictures, the first row first; `parts` is every item that
 * is not a template, the number the hero gives.
 */
export function UiWall({ items, parts, release }: { items: PicItem[]; parts: number; release?: ReleaseTeaser }) {
  if (!items.length) return null;
  return (
    <Section id="wall" labelledBy="wall-h" className="isolate overflow-x-clip">
      <OldAnchor id="whats-new" />
      <div className={`${CONTAINER} mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between`}>
        <SectionHeading
          align="start"
          title={
            <TwoTone id="wall-h" muted="For everything a template leaves out.">
              {parts} parts.
            </TwoTone>
          }
          lead="Pricing, forms, tables, charts, maps, editors, chat. Each has its own page with live examples, props and one command."
        />
        <div className="flex flex-none flex-col items-start gap-1 sm:items-end">
          {release && release.count > 0 && (
            <NextLink href="/docs/whats-new" className={`inline-flex min-h-11 items-center gap-2 rounded-md text-[14px] text-muted-foreground hover:text-foreground pointer-fine:min-h-7 ${FOCUS}`}>
              <span aria-hidden="true" className="size-1.5 rounded-full bg-[color:var(--su-accent,#7c6cff)]" />
              {release.count} new in v{release.version}
            </NextLink>
          )}
          <ArrowLink action={{ label: "Open the gallery", href: "/docs/gallery" }} className="pointer-coarse:min-h-11" />
        </div>
      </div>
      <a
        href="#after-wall"
        className="sr-only rounded-lg bg-background px-3 py-2 text-[14px] font-medium shadow-[0_0_0_2px_var(--ring)] focus:not-sr-only focus:absolute focus:top-2 focus:left-4 focus:z-10"
      >
        Skip past the item wall
      </a>
      <WallRows items={items} />
      <span id="after-wall" tabIndex={-1} className="outline-none" />
    </Section>
  );
}
