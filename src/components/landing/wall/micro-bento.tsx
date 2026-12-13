import { SectionHeading } from "@/components/ui/some-uiux/blocks/marketing/section-heading";
import type { Counts } from "../data";
import { CONTAINER, Section, SECTION_CONTINUES, TwoTone } from "../section";
import { Atmosphere } from "./atmosphere";
import { BentoStage } from "./bento-stage";

/** Nine small live demos, one interaction each: the details the kit sweats, to touch rather than read about. */
export function MicroBento({ counts }: { counts: Counts }) {
  return (
    <Section id="details" labelledBy="details-h" className={`isolate ${SECTION_CONTINUES}`}>
      <Atmosphere tone="mesh" side="end" seam={false} />
      <div className={CONTAINER}>
        <SectionHeading
          align="start"
          eyebrow="The details"
          title={<TwoTone id="details-h" muted="Nine of them, all live.">Small things, done properly.</TwoTone>}
          lead="Every tile is a live kit component. Drag the springs, tilt the foil, press the keys, fill the context and compact it."
        />
        <div className="mt-10">
          <BentoStage counts={counts} />
        </div>
      </div>
    </Section>
  );
}
