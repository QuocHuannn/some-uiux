import { IsometricGrid } from "@/components/ui/some-uiux/isometric-grid/isometric-grid";
import { SectionHeading } from "@/components/ui/some-uiux/blocks/marketing/section-heading";
import type { PicItem, SiteType } from "../data";
import { CONTAINER, Section, TwoTone } from "../section";
import { Atmosphere } from "./atmosphere";
import { TemplateFan } from "./template-fan";

/**
 * The templates, whole sites and apps built from the kit, as a fan of windows over isometric graph paper, right after
 * the library: the first answer to "what can my agent build with it". `items`: the brand-free template pages; `count`:
 * every template; `sites`: the kinds of site they cover, named in the lead.
 */
export function TemplatesShowcase({ items, count, sites }: { items: PicItem[]; count: number; sites: SiteType[] }) {
  if (!items.length) return null;
  const kinds = sites.map((s) => s.phrase);
  const list = kinds.length > 1 ? `${kinds.slice(0, -1).join(", ")} and ${kinds[kinds.length - 1]}` : kinds[0];
  return (
    <Section id="templates" labelledBy="templates-h" className="isolate overflow-hidden">
      <Atmosphere tone="aurora" side="start" />
      <IsometricGrid variant="lines" cell={30} blocks={0} accent="--su-accent" intensity={0.45} mask="radial" focus="none" className="pointer-events-none absolute! inset-x-0 top-[22%] bottom-0 -z-10 hidden! bg-transparent! sm:block!" />
      <div className={`${CONTAINER} `}>
        <SectionHeading
          align="start"
          eyebrow="Templates"
          title={<TwoTone id="templates-h" muted="Ready to make yours.">Whole sites.</TwoTone>}
          lead={`${count} complete pages and apps${list ? `, including ${list}` : ""}. Each installs like any other item, so you or your agent start from a working site and change the code.`}
        />
      </div>
      <div className={`${CONTAINER} mt-14`}>
        <TemplateFan items={items} />
      </div>
    </Section>
  );
}
