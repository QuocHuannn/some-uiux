import type { ReactNode } from "react";
import { FOCUS } from "@/components/landing/section";
import { NextLink } from "@/components/docs/next-link";
import { CountVisit } from "@/components/site/visits";
import { slugify } from "@/components/ui/some-uiux/blocks/docs/docs-utils";
import { PAGES } from "@/content/index.generated";
import type { Kit } from "@/content/kits";
import { kitInstall, kitPrompt, labelText } from "@/lib/kit-markdown";
import { kitItem, kitPicturePath, kitPromptPath, kitTypePath, START_HREF } from "@/lib/kit-paths";
import { cardOf, FAMILY_NAMES, fontsOf, hasDemoPictures, labelOf, shotsOf, signatureOf, signedKits, signedOn, SITE_TYPES, slotName, themeOf } from "@/lib/kits";
import { REPO_URL, SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";
import { KitBench } from "./kit-bench";
import { KitCard } from "./kit-card";
import { KitLabel } from "./kit-label";
import { KitShare } from "./kit-share";
import { NeedThis } from "./need-this";

/** Who signs, by the name in the lock (SIGNERS in scripts/kits-sign.mjs). */
const SIGNERS: Record<string, string> = { huan: "Huân, the maintainer," };

/** The ten points of the check (RUBRIC in scripts/kits-lib.mjs), in a visitor's words. */
const POINTS = ["One set of colours", "One voice in the type", "One main button", "One set of shapes", "Dark is as good as light", "Clean on a phone", "Accents kept in check", "Even spacing", "Content that fits the site", "Reads as one site at a glance"];

const LINK = cn("rounded-sm font-medium text-foreground underline decoration-foreground/25 underline-offset-4 hover:decoration-foreground", FOCUS);
const title = (slug: string) => PAGES[slug]?.title ?? slug;

const Part = ({ id, heading, children }: { id: string; heading: string; children: ReactNode }) => (
  <section aria-labelledby={id} className="flex min-w-0 flex-col gap-4">
    <h2 id={id} className="scroll-mt-24 text-[20px] font-semibold tracking-tight">
      {heading}
    </h2>
    {children}
  </section>
);

/** /kits/<id>: the checked pictures, what to copy, and what the kit is made of. */
export function KitPage({ kit }: { kit: Kit }) {
  const signature = signatureOf(kit);
  const type = SITE_TYPES[kit.siteType];
  const shots = shotsOf(kit);
  const more = signedKits().filter((k) => k.siteType === kit.siteType && k.id !== kit.id);
  const extras = kit.screens.flatMap((s) => s.sections.filter((x) => x.optional).map((x) => ({ slug: x.pick, title: title(x.pick), why: x.why })));
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-5 pt-8 pb-24 sm:pt-10 lg:px-10">
      <CountVisit type="kit_view" id={kitItem(kit.id)} />
      <header className="flex flex-col gap-3">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-x-2 text-[13.5px] text-muted-foreground">
            <li>
              <NextLink href={START_HREF} className={cn("inline-flex items-center rounded-sm hover:text-foreground pointer-coarse:min-h-11", FOCUS)}>
                Style kits
              </NextLink>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <NextLink href={kitTypePath(kit.siteType)} className={cn("inline-flex items-center rounded-sm hover:text-foreground pointer-coarse:min-h-11", FOCUS)}>
                {type.label}
              </NextLink>
            </li>
          </ol>
        </nav>
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-[34px] leading-[1.1] font-semibold tracking-[-0.035em] text-balance sm:text-[42px]">{kit.name}</h1>
            <p className="max-w-[62ch] text-[15.5px] leading-relaxed text-pretty text-muted-foreground">{kit.tagline}</p>
          </div>
          <KitShare id={kit.id} name={kit.name} />
        </div>
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13.5px] text-muted-foreground">
          <KitLabel label={labelOf(kit)} />
          {labelText(kit)}
        </p>
      </header>

      <KitBench
        id={kit.id}
        name={kit.name}
        screens={kit.screens.map((s) => ({ id: s.id, title: s.title }))}
        modes={kit.modes}
        themes={[kit.preset, ...(kit.altPresets ?? [])].map((p) => themeOf(kit, p))}
        extras={extras}
        use={signature && { prompt: kitPrompt(kit), promptUrl: `${SITE_URL}${kitPromptPath(kit.id)}`, install: kitInstall(kit), fonts: fontsOf(kit), fontKb: Math.round(signature.fontBytes / 1024), demoPictures: hasDemoPictures(kit) }}
      >
        <Part id="in-the-kit" heading="What is in the kit">
          {kit.screens.map((s) => (
            <div key={s.id} className="flex flex-col gap-2">
              {kit.screens.length > 1 && <h3 className="text-[15px] font-medium">{s.title}</h3>}
              <ul aria-label={`Items on ${s.title}`} className="divide-y rounded-xl border bg-card">
                {s.sections.map((x) => (
                  <li key={x.pick} className="grid gap-x-6 gap-y-0.5 px-4 py-3 text-[14px] leading-relaxed sm:grid-cols-[7rem_11rem_minmax(0,1fr)]">
                    <span className="text-[13px] text-muted-foreground sm:leading-[23px]">{slotName(x.slot)}</span>
                    <span>
                      <NextLink href={`/docs/${x.pick}`} className={LINK}>
                        {title(x.pick)}
                      </NextLink>
                      {kit.accents.includes(x.pick) && <span className="ml-2 rounded-full bg-muted px-1.5 text-[11px] leading-[18px] font-medium whitespace-nowrap text-muted-foreground">Accent</span>}
                    </span>
                    <span className="text-muted-foreground">
                      {x.why}
                      {x.optional && " Not on the page."}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="text-[13.5px] text-muted-foreground">{kit.accents.length ? "An accent has a look of its own. A kit has two at most." : "This kit has no accent, on purpose."}</p>
        </Part>

        <Part id="do-not-mix" heading="Do not mix with">
          <p className="max-w-[68ch] text-[14.5px] leading-relaxed text-muted-foreground">{kit.doNotMix.note}</p>
          <ul className="flex flex-wrap gap-2 text-[13.5px]">
            {kit.doNotMix.slugs.map((s) => (
              <li key={s}>
                <NextLink href={`/docs/${s}`} className={cn("inline-flex h-8 items-center rounded-full border bg-card px-3 hover:bg-muted pointer-coarse:h-11", FOCUS)}>
                  {title(s)}
                </NextLink>
              </li>
            ))}
            {kit.doNotMix.families.map((f) => (
              <li key={f} className="inline-flex h-8 items-center rounded-full border border-dashed px-3 text-muted-foreground pointer-coarse:h-11">
                {FAMILY_NAMES[f]}
              </li>
            ))}
          </ul>
        </Part>

        {kit.gaps && kit.gaps.length > 0 && (
          <Part id="not-yet" heading="Not in this kit yet">
            <ul className="divide-y rounded-xl border bg-card text-[14.5px] leading-relaxed text-muted-foreground">
              {kit.gaps.map((g) => (
                <li key={g} className="flex min-h-11 items-center justify-between gap-4 px-4 py-2">
                  {g}
                  <NeedThis id={kitItem(kit.id)} what={slugify(g).slice(0, 80)} label={g} />
                </li>
              ))}
            </ul>
            <p className="text-[14px] text-muted-foreground">
              Want to tell us more?{" "}
              <a href={`${REPO_URL}/issues/new?template=feature_request.yml&title=${encodeURIComponent(`${kit.name} kit: `)}&area=${encodeURIComponent(`${kit.name} style kit`)}`} target="_blank" rel="noopener noreferrer" className={LINK}>
                Say so on GitHub
                <span className="sr-only"> (opens a new tab)</span>
              </a>
            </p>
          </Part>
        )}

        {signature && (
          <Part id="how-checked" heading="How we checked it">
            <p className="max-w-[68ch] text-[14.5px] leading-relaxed text-muted-foreground">
              Every picture below was reviewed twice on ten points, the second time without the first marks. Then {SIGNERS[signature.signedBy] ?? signature.signedBy} looked at them and signed on {signedOn(kit)}. All ten points have to pass on every picture. If an item changes and the page no longer looks the same, the label says so until it is checked again.
            </p>
            <ul aria-label="The ten points" className="grid gap-x-6 gap-y-1.5 text-[14px] sm:grid-cols-2">
              {POINTS.map((p) => (
                <li key={p} className="flex items-baseline gap-2">
                  <span aria-hidden="true" className="text-emerald-700 dark:text-emerald-300">
                    ✓
                  </span>
                  {p}
                </li>
              ))}
            </ul>
            <ul aria-label="Checked pictures" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {shots.map((s) => {
                const src = kitPicturePath(kit.id, s);
                const screen = kit.screens.length > 1 ? `${kit.screens.find((x) => x.id === s.screen)?.title}, ` : "";
                const preset = s.preset ? `, ${themeOf(kit, s.preset).name}` : "";
                return (
                  <li key={src}>
                    <a href={src} target="_blank" rel="noopener" className={cn("group block rounded-lg text-[12.5px] text-muted-foreground hover:text-foreground", FOCUS)}>
                      <span className="mb-1.5 block aspect-[4/3] overflow-hidden rounded-lg border bg-muted/50">
                        {/* eslint-disable-next-line @next/next/no-img-element -- a static export has no image optimiser */}
                        <img src={src} alt="" loading="lazy" decoding="async" className={cn("mx-auto h-full object-cover object-top", s.width === 390 ? "w-1/2" : "w-full")} />
                      </span>
                      {screen}
                      {s.width} px, {s.mode}
                      {preset}
                      <span className="sr-only"> (opens the picture in a new tab)</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </Part>
        )}
      </KitBench>

      {more.length > 0 && (
        <Part id="more-kits" heading={`More ${type.title.toLowerCase().replace(/^ai /, "AI ")}`}>
          <ul className="grid gap-x-6 gap-y-9 sm:grid-cols-2">
            {more.map((k) => (
              <KitCard key={k.id} kit={cardOf(k)} heading="h3" />
            ))}
          </ul>
        </Part>
      )}
    </div>
  );
}
