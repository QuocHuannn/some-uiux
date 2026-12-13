import { IsometricGrid } from "@/components/ui/some-uiux/isometric-grid/isometric-grid";
import { SectionHeading } from "@/components/ui/some-uiux/blocks/marketing/section-heading";
import type { PicItem } from "../data";
import { CONTAINER, Section, TwoTone } from "../section";
import { Atmosphere } from "./atmosphere";
import { TemplateFan } from "./template-fan";

/**
 * The templates, whole apps and pages built from the kit, as a fan of windows over isometric graph paper.
 * `items`: the brand-free template pages; `count`: every template.
 */
export function TemplatesShowcase({ items, count }: { items: PicItem[]; count: number }) {
  if (!items.length) return null;
  return (
    <Section id="templates" labelledBy="templates-h" className="isolate overflow-hidden">
      <Atmosphere tone="aurora" side="start" />
      <IsometricGrid variant="lines" cell={30} blocks={0} accent="--su-accent" intensity={0.45} mask="radial" focus="none" className="pointer-events-none absolute! inset-x-0 top-[22%] bottom-0 -z-10 hidden! bg-transparent! sm:block!" />
      <div className={`${CONTAINER} `}>
        <SectionHeading
          align="start"
          eyebrow="Templates"
          title={<TwoTone id="templates-h" muted="Ready to make yours.">Whole apps.</TwoTone>}
          lead={`${count} complete pages and apps. They install like any other item, so the code is yours to change. Pick one below.`}
        />
      </div>
      <div className={`${CONTAINER} mt-14`}>
        <TemplateFan items={items} />
      </div>
    </Section>
  );
}
