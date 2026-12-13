import { AuroraText } from "@/components/ui/some-uiux/aurora-text/aurora-text";
import { SectionHeading } from "@/components/ui/some-uiux/blocks/marketing/section-heading";
import { THEME_PRESETS } from "@/components/ui/some-uiux/theme-customizer/theme-presets";
import { CONTAINER, Section, TwoTone } from "../section";
import { Atmosphere } from "../wall/atmosphere";
import { Reveal } from "../wall/reveal";
import { Playground } from "./playground";
import { ThemeStage } from "./theme-stage";

/** The interactive playground: five live compositions behind tabs. */
export function PlaygroundSection() {
  return (
    <Section id="playground" labelledBy="play-h" className="isolate">
      <Atmosphere tone="dusk" />
      <div className={`${CONTAINER} flex flex-col gap-12`}>
        <Reveal>
          <SectionHeading
            eyebrow="Playground"
            title={
              <span id="play-h">
                Don’t read about it. <AuroraText>Use it.</AuroraText>
              </span>
            }
            lead="Five live compositions of kit components, not screenshots: type into the composer, scrub an agent run, approve a tool call, take a voice call and sort a table."
          />
        </Reveal>
        <Reveal delay={80}>
          <Playground />
        </Reveal>
      </div>
    </Section>
  );
}

/** The theme playground: the Theme Customizer re-themes a panel of real components. */
export function ThemeSection() {
  return (
    <Section id="theming" labelledBy="theme-h" className="isolate">
      <Atmosphere tone="mesh" side="end" grain />
      <div className={`${CONTAINER} flex flex-col gap-10`}>
        <Reveal>
          <SectionHeading
            align="start"
            eyebrow="Theming"
            title={<TwoTone id="theme-h" muted="Your colours by default.">One kit, {THEME_PRESETS.length} looks.</TwoTone>}
            lead="Every item reads the shadcn/ui tokens. Pick a preset, switch light and dark, set the radius, and copy the CSS into your globals.css."
          />
        </Reveal>
        <Reveal delay={80}>
          <ThemeStage />
        </Reveal>
      </div>
    </Section>
  );
}
