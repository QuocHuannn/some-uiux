import type { ReactNode } from "react";
import { KIT_FONT_FAMILIES } from "@/app/kits/fonts";
import { NextLink } from "@/components/docs/next-link";
import { HeadGround } from "@/components/site/head-ground";
import { Icon } from "@/components/site/icons";
import { groundVars } from "@/components/site/thing";
import { CountVisit } from "@/components/site/visits";
import { Wall } from "@/components/site/wall";
import { slugify } from "@/components/ui/some-uiux/blocks/docs/docs-utils";
import { PAGES } from "@/content/index.generated";
import { KIT_FONTS, type Kit } from "@/content/kits";
import { groundOf, nameFit, thing } from "@/lib/grounds";
import { kitInstall, kitPrompt, labelText } from "@/lib/kit-markdown";
import { kitItem, kitPath, kitPicturePath, kitTypePath, START_HREF } from "@/lib/kit-paths";
import { FAMILY_NAMES, hasDemoPictures, labelOf, shotsOf, signatureOf, signedKits, signedOn, SITE_TYPES, slotName, themeOf } from "@/lib/kits";
import { REPO_URL } from "@/lib/site";
import { KitBench } from "./kit-bench";
import { coloursOf, kitView } from "./kit-data";
import { KitLabel } from "./kit-label";
import { KitTile } from "./kit-tile";
import type { KitType } from "./kit-specimen";
import { NeedThis } from "./need-this";
import "./kits.css";

/** Who signs, by the name in the lock (SIGNERS in scripts/kits-sign.mjs). */
const SIGNERS: Record<string, string> = { huan: "Huân, the maintainer," };

/** The ten points of the check (RUBRIC in scripts/kits-lib.mjs), in a visitor's words. */
const POINTS = ["One set of colours", "One voice in the type", "One main button", "One set of shapes", "Dark is as good as light", "Clean on a phone", "Accents kept in check", "Even spacing", "Content that fits the site", "Reads as one site at a glance"];

const title = (slug: string) => PAGES[slug]?.title ?? slug;

/** The kit's fonts by what they are for; a font in two roles is named once. */
function typeOf(kit: Kit): KitType {
  const { heading, body = heading, mono } = kit.fonts;
  const roles = new Map<typeof heading, string[]>();
  for (const [font, role] of [[heading, "headings"], [body, "text"], [mono, "code"]] as const) if (font) roles.set(font, [...(roles.get(font) ?? []), role]);
  const bytes = signatureOf(kit)?.fontBytes;
  return {
    heading: KIT_FONT_FAMILIES[heading],
    body: KIT_FONT_FAMILIES[body],
    mono: mono && KIT_FONT_FAMILIES[mono],
    fonts: [...roles].map(([id, r]) => ({ name: KIT_FONTS[id].import.replaceAll("_", " "), role: r.join(" and "), license: KIT_FONTS[id].license })),
    kb: bytes && Math.round(bytes / 1024),
  };
}

const Part = ({ id, heading, children }: { id: string; heading: string; children: ReactNode }) => (
  <section aria-labelledby={id} className="kit-part">
    <h2 id={id} className="site-h2 scroll-mt-24">
      {heading}
    </h2>
    {children}
  </section>
);

/** /kits/<id>: the kit running, what to copy, and what the kit is made of. */
export function KitPage({ kit }: { kit: Kit }) {
  const signature = signatureOf(kit);
  const type = SITE_TYPES[kit.siteType];
  const all = signedKits();
  const at = all.indexOf(kit);
  // The next ones first, as Next goes.
  const others = [...all.slice(at + 1), ...all.slice(0, Math.max(at, 0))].slice(0, 3);
  const extras = kit.screens.flatMap((s) => s.sections.filter((x) => x.optional).map((x) => ({ slug: x.pick, title: title(x.pick), why: x.why })));
  const ground = groundOf(kitItem(kit.id));
  const [prev, next] = at < 0 ? [] : [all[(at - 1 + all.length) % all.length], all[(at + 1) % all.length]];
  return (
    <>
      <CountVisit type="kit_view" id={kitItem(kit.id)} />
      <HeadGround ground={ground} over=".site-stage" />
      <KitBench
        id={kit.id}
        name={kit.name}
        tagline={kit.tagline}
        ground={ground}
        screens={kit.screens.map((s) => ({ id: s.id, title: s.title }))}
        modes={kit.modes}
        best={kit.bestMode}
        themes={[kit.preset, ...(kit.altPresets ?? [])].map((p) => ({ ...themeOf(kit, p), colours: coloursOf(kit, p), radius: kitView(kit).radius }))}
        extras={extras}
        use={signature && { prompt: kitPrompt(kit), install: kitInstall(kit) }}
        type={typeOf(kit)}
        head={{
          crumbs: [
            { label: "Kits", href: START_HREF },
            { label: type.label, href: kitTypePath(kit.siteType) },
          ],
          prev: prev && { href: kitPath(prev.id), title: prev.name },
          next: next && { href: kitPath(next.id), title: next.name },
          place: next && [at + 1, all.length],
          name: nameFit(kit.name),
          what: (
            <>
              {kit.tagline} {kit.bestMode === "dark" && "Best in dark. "}Your agent copies its pages, colours and fonts, and you change the words.
              <span className="kit-state">
                <KitLabel label={labelOf(kit)} />
                <span>{labelText(kit)}</span>
              </span>
            </>
          ),
        }}
        pieces={
          <Part id="in-the-kit" heading="What is in it">
            <p className="site-lead">
              Each item is here for a reason. {kit.accents.length ? "An accent has a look of its own; a kit has two at most." : "This kit has no accent, on purpose."}
              {hasDemoPictures(kit) && " The photos are samples and are not installed: those places stay empty until you put your own in."}
            </p>
            <div className="kit-screens">
              {kit.screens.map((s) => (
                <div key={s.id} data-few={s.sections.length < 3 ? "" : undefined}>
                  {kit.screens.length > 1 && <h3 className="kit-screen">{s.title}</h3>}
                  {/* The place on the page, then why this item has it. */}
                  <Wall className="kit-items" things={s.sections.map((x) => ({ ...thing(x.pick), line: `${slotName(x.slot)}${kit.accents.includes(x.pick) ? ", accent" : ""}${x.optional ? ", not on the page" : ""}. ${x.why}` }))} />
                </div>
              ))}
            </div>
          </Part>
        }
      >
        <div className="kit-two">
          <Part id="do-not-mix" heading="Keep these out">
            <p className="site-lead">{kit.doNotMix.note}</p>
            <ul className="flex flex-wrap gap-1.5">
              {kit.doNotMix.slugs.map((s) => (
                <li key={s}>
                  <NextLink href={`/docs/${s}`} className="site-btn">
                    {title(s)}
                  </NextLink>
                </li>
              ))}
              {kit.doNotMix.families.map((f) => (
                <li key={f} className="kit-family">
                  {FAMILY_NAMES[f]}
                </li>
              ))}
            </ul>
          </Part>

          {kit.gaps && kit.gaps.length > 0 && (
            <Part id="not-yet" heading="Not in it yet">
              <ul className="kit-lines">
                {kit.gaps.map((g) => (
                  <li key={g}>
                    <span>{g}</span>
                    <NeedThis id={kitItem(kit.id)} what={slugify(g).slice(0, 80)} label={g} />
                  </li>
                ))}
              </ul>
              <p className="site-lead">
                Want to tell us more?{" "}
                <a href={`${REPO_URL}/issues/new?template=feature_request.yml&title=${encodeURIComponent(`${kit.name} kit: `)}&area=${encodeURIComponent(`${kit.name} style kit`)}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                  Say so on GitHub
                  <span className="sr-only"> (opens a new tab)</span>
                </a>
              </p>
            </Part>
          )}
        </div>

        {signature && (
          <Part id="how-checked" heading="How it was checked">
            <div className="kit-check">
              <p className="site-lead">
                Every picture below was reviewed twice on ten points, the second time without the first marks. Then {SIGNERS[signature.signedBy] ?? signature.signedBy} looked at them and signed on {signedOn(kit)}. All ten points have to pass on every picture. If an item changes and the page no longer looks the same, the label says so until it is checked again.
              </p>
              <ul aria-label="The ten points">
                {POINTS.map((p) => (
                  <li key={p}>
                    <Icon name="check" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <ul aria-label="Checked pictures" className="kit-shots site-g" style={groundVars(ground)}>
              {shotsOf(kit).map((s) => {
                const src = kitPicturePath(kit.id, s);
                const screen = kit.screens.length > 1 ? `${kit.screens.find((x) => x.id === s.screen)?.title}, ` : "";
                const preset = s.preset ? `, ${themeOf(kit, s.preset).name}` : "";
                return (
                  <li key={src} data-w={s.width}>
                    <a href={src} target="_blank" rel="noopener">
                      <span className="kit-shot" data-w={s.width}>
                        {/* eslint-disable-next-line @next/next/no-img-element -- a static export has no image optimiser */}
                        <img src={src} alt="" loading="lazy" decoding="async" />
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

        {others.length > 0 && (
          <section aria-labelledby="more-kits" className="kit-part">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="more-kits" className="site-h2">
                Other looks
              </h2>
              <span className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {next && (
                  <NextLink href={`${START_HREF}?a=${kit.id}&b=${next.id}#compare`} className="site-link">
                    Compare with another
                  </NextLink>
                )}
                <NextLink href={START_HREF} className="site-link">
                  See all {all.length}
                </NextLink>
              </span>
            </div>
            <ul aria-labelledby="more-kits" className="shelf">
              {others.map((k) => (
                <KitTile key={k.id} kit={kitView(k)} heading="h3" />
              ))}
            </ul>
          </section>
        )}
      </KitBench>
    </>
  );
}
