import { NextLink } from "@/components/docs/next-link";
import { PAGES } from "@/content/index.generated";
import type { Kit } from "@/content/kits";
import { START_HREF } from "@/lib/kit-paths";
import { cardOf, picksOf, signedKits } from "@/lib/kits";
import { SectionHeading } from "@/components/ui/some-uiux/blocks/marketing/section-heading";
import { THEME_PRESETS } from "@/components/ui/some-uiux/theme-customizer/theme-presets";
import type { Counts } from "../data";
import { CONTAINER, OldAnchor, Section, TEXT_LINK, TwoTone } from "../section";
import { Atmosphere } from "../wall/atmosphere";
import { Reveal } from "../wall/reveal";
import { KitPicker, type PickerKit } from "./kit-picker";
import { Playground } from "./playground";
import { ThemeStage } from "./theme-stage";

/** Where the kit goes deepest, to use rather than read about: five live compositions behind tabs. */
export function PlaygroundSection({ counts }: { counts: Counts }) {
  return (
    <Section id="playground" labelledBy="play-h" className="isolate">
      <Atmosphere tone="dusk" />
      <OldAnchor id="details" />
      <div className={`${CONTAINER} flex flex-col gap-9`}>
        <SectionHeading
          align="start"
          title={
            <TwoTone id="play-h" muted="These run here.">
              Building with AI inside?
            </TwoTone>
          }
          lead={`${counts.ai} blocks for agents, chat, tool calls, reviews, voice and evals. Drag a run back and forth, approve a tool call, or call the voice agent.`}
        />
        <Reveal>
          <Playground />
        </Reveal>
      </div>
    </Section>
  );
}

/** The theme colours that say most about a look. */
const COLOURS = ["primary", "foreground", "background", "muted", "accent"];
const forPicker = (kit: Kit): PickerKit => {
  const preset = THEME_PRESETS.find((p) => p.id === kit.preset)!;
  const colours = (mode: "light" | "dark") => {
    const theme: Record<string, string> = { ...preset[mode], ...kit.tokens?.[mode] };
    return [...new Set(COLOURS.map((c) => theme[c]).filter(Boolean))];
  };
  return { ...cardOf(kit), colours: { light: colours("light"), dark: colours("dark") }, parts: picksOf(kit).map((slug) => ({ slug, title: PAGES[slug]?.title ?? slug })) };
};

/** For people who do not know what to put together: a finished look per kind of site. */
export function KitsSection() {
  const kits = signedKits().map(forPicker);
  if (!kits.length) return null;
  return (
    <Section id="kits" labelledBy="kits-h">
      <div className={`${CONTAINER} flex flex-col gap-9`}>
        <SectionHeading
          align="start"
          title={
            <TwoTone id="kits-h" muted="Say what you’re building.">
              Not sure what goes together?
            </TwoTone>
          }
          lead={
            <>
              A style kit is a finished page. Its parts, colours and fonts were picked together, then checked by eye in light and dark.{" "}
              <NextLink href={START_HREF} className={TEXT_LINK}>
                Compare all {kits.length}
              </NextLink>
            </>
          }
        />
        <Reveal>
          <KitPicker kits={kits} />
        </Reveal>
      </div>
    </Section>
  );
}

/** One page in every look the kit ships, cut into slices. */
export function ThemeSection() {
  return (
    <Section id="theming" labelledBy="theme-h">
      <div className={`${CONTAINER} flex flex-col gap-8`}>
        <SectionHeading
          align="start"
          title={
            <TwoTone id="theme-h" muted="Same code in every slice.">
              One page, {THEME_PRESETS.length} looks.
            </TwoTone>
          }
          lead="Every item reads your shadcn/ui tokens, so a site changes its look in one file. Open a slice, use it, take its CSS."
        />
        <ThemeStage names={THEME_PRESETS.map((p) => p.name)} />
        <noscript>
          <p className="text-[15px] leading-6 text-muted-foreground">
            The slices need JavaScript.{" "}
            <NextLink href="/docs/theming" className={TEXT_LINK}>
              The theming guide
            </NextLink>{" "}
            shows the tokens they change.
          </p>
        </noscript>
      </div>
    </Section>
  );
}
