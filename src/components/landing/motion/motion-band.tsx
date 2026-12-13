import type { MotionData } from "../data";
import { CONTAINER, Section, TwoTone } from "../section";
import { SectionHeading } from "@/components/ui/some-uiux/blocks/marketing/section-heading";
import { MotionStage } from "./motion-stage";

/**
 * Motion, backgrounds and 3D: the homepage's one dark band (a `.dark` scope, so it is dark in both site themes), in the
 * middle of the page to break its rhythm. Hairlines and a soft accent glow mark its top and bottom edges against the
 * light page; the stage below the heading is MotionStage.
 */
export function MotionBand({ motion }: { motion: MotionData }) {
  if (!motion.sets.length) return null;
  return (
    <Section id="motion" labelledBy="motion-h" className="dark isolate overflow-x-clip bg-[oklch(0.13_0.012_285)] text-foreground [color-scheme:dark]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.12)_20%,color-mix(in_oklab,var(--su-accent,#7c6cff)_70%,transparent)_50%,rgb(255_255_255/0.12)_80%,transparent)]" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-white/10" />
        <div className="absolute top-0 left-1/2 h-[520px] w-[min(72rem,110%)] -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--su-accent,#7c6cff)_26%,transparent),transparent)]" />
        <div className="absolute inset-x-0 bottom-0 h-[50%] bg-[radial-gradient(60%_70%_at_50%_100%,color-mix(in_oklab,var(--chart-1)_10%,transparent),transparent_70%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.035)_1px,transparent_1px)] mask-[radial-gradient(80%_60%_at_50%_0%,black,transparent)] bg-[size:64px_64px]" />
      </div>
      <div className={CONTAINER}>
        <SectionHeading
          align="start"
          eyebrow="Motion & 3D"
          title={
            <TwoTone id="motion-h" muted="Shown moving, not as stills.">
              Motion, backgrounds and 3D.
            </TwoTone>
          }
          lead={`${motion.total} animated backgrounds, text effects, pointer effects and illustrations, drawn in your theme tokens and copied into your repo like every other item.`}
        />
      </div>
      <div className="mt-10">
        <MotionStage sets={motion.sets} />
      </div>
    </Section>
  );
}
