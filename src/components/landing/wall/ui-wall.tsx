import { ArrowLink, SectionHeading } from "@/components/ui/some-uiux/blocks/marketing/section-heading";
import type { PicItem } from "../data";
import { CONTAINER, Section, TwoTone } from "../section";
import { Atmosphere } from "./atmosphere";
import { WallRows } from "./wall-rows";

/**
 * The library at a glance: rows of real item pictures looping in opposite directions, each card a link to its page.
 * The rows come first, right under the hero, so the library is on the first screen; the heading follows them.
 * `items` are brand-free pictures, the first row first; `total` is every item, the same number the hero gives.
 */
export function UiWall({ items, total }: { items: PicItem[]; total: number }) {
  if (!items.length) return null;
  return (
    <Section id="wall" labelledBy="wall-h" className="isolate overflow-x-clip pt-6! sm:pt-8! lg:pt-2!">
      <Atmosphere tone="aurora" side="end" />
      <a
        href="#after-wall"
        className="sr-only rounded-lg bg-background px-3 py-2 text-[14px] font-medium shadow-[0_0_0_2px_var(--ring)] focus:not-sr-only focus:absolute focus:top-2 focus:left-4 focus:z-10"
      >
        Skip past the item wall
      </a>
      <WallRows items={items} />
      <span id="after-wall" tabIndex={-1} className="outline-none" />
      <div className={`${CONTAINER} mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between`}>
        <SectionHeading
          align="start"
          eyebrow="The library"
          title={<TwoTone id="wall-h" muted="Each one has its own page.">{total} items.</TwoTone>}
          lead="Pricing, features, forms, tables and charts, and a deep AI set: chat, agents, runs, review, voice and evals. Open any card for its examples, props and install command."
        />
        <ArrowLink action={{ label: "Open the gallery", href: "/docs/gallery" }} className="flex-none" />
      </div>
    </Section>
  );
}
