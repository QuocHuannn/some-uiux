import { SectionHeading } from "@/components/ui/some-uiux/blocks/marketing/section-heading";
import type { TemplateBoardData } from "../data";
import { CONTAINER, Section, TwoTone } from "../section";
import { TemplateBoard } from "./template-board";

/** The templates, right after the hero: the same promise as the first screen, now with all of it to look through. */
export function TemplatesShowcase({ board, total }: { board: TemplateBoardData; total: number }) {
  if (!board.featured.length) return null;
  return (
    <Section id="templates" labelledBy="templates-h">
      <div className={CONTAINER}>
        <SectionHeading
          align="start"
          title={
            <TwoTone id="templates-h" muted="Then change every line of it.">
              Start from a whole site.
            </TwoTone>
          }
          lead="Working pages and apps, not mockups. Press Live to use one before you take it."
        />
      </div>
      <div className="mt-7 sm:mt-9">
        <TemplateBoard board={board} total={total} />
      </div>
    </Section>
  );
}
