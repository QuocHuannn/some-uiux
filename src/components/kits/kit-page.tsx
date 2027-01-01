import type { ReactNode } from "react";
import { KIT_FONT_FAMILIES } from "@/app/kits/fonts";
import { NextLink } from "@/components/docs/next-link";
import { HeadGround } from "@/components/site/head-ground";
import { Icon } from "@/components/site/icons";
import { groundVars, nameVars } from "@/components/site/thing";
import { ThingLink } from "@/components/site/thing-link";
import { ThingPic } from "@/components/site/thing-pic";
import { CountVisit } from "@/components/site/visits";
import { slugify } from "@/components/ui/some-uiux/blocks/docs/docs-utils";
import { PAGES } from "@/content/index.generated";
import { KIT_FONTS, type Kit } from "@/content/kits";
import { groundOf, nameFit, thing } from "@/lib/grounds";
import { kitInstall, kitPrompt, labelText } from "@/lib/kit-markdown";
import { kitItem, kitPath, kitPicturePath, kitPromptPath, kitTypePath, START_HREF } from "@/lib/kit-paths";
import { FAMILY_NAMES, hasDemoPictures, labelOf, shotsOf, signatureOf, signedKits, signedOn, SITE_TYPES, slotName, themeOf } from "@/lib/kits";
import { REPO_URL, SITE_URL } from "@/lib/site";
import { fullRows } from "./full-rows";
import { KitBench } from "./kit-bench";
import { coloursOf, kitView } from "./kit-data";
import { KitLabel } from "./kit-label";
import { KitPicture } from "./kit-picture";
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
  const others = all.filter((k) => k !== kit);
  const extras = kit.screens.flatMap((s) => s.sections.filter((x) => x.optional).map((x) => ({ slug: x.pick, title: title(x.pick), why: x.why })));
  const ground = groundOf(kitItem(kit.id));
  const step = (to: Kit, name: "left" | "right", word: string) => (
    <NextLink href={kitPath(to.id)} className="site-ib" aria-label={`${word}: ${to.name}`} title={to.name}>
      <Icon name={name} />
    </NextLink>
  );
  return (
    <>
      <CountVisit type="kit_view" id={kitItem(kit.id)} />
      <HeadGround ground={ground} />
      <KitBench
        id={kit.id}
        name={kit.name}
        tagline={kit.tagline}
        ground={ground}
        screens={kit.screens.map((s) => ({ id: s.id, title: s.title }))}
        modes={kit.modes}
        themes={[kit.preset, ...(kit.altPresets ?? [])].map((p) => ({ ...themeOf(kit, p), colours: coloursOf(kit, p), radius: kitView(kit).radius }))}
        extras={extras}
        use={signature && { prompt: kitPrompt(kit), promptUrl: `${SITE_URL}${kitPromptPath(kit.id)}`, install: kitInstall(kit), demoPictures: hasDemoPictures(kit) }}
        type={typeOf(kit)}
        head={
          <>
            <nav aria-label="Where this is" className="site-crumb">
              <NextLink href={START_HREF}>Kits</NextLink>
              <span aria-hidden="true">/</span>
              <NextLink href={kitTypePath(kit.siteType)}>{type.label}</NextLink>
              {at >= 0 && (
                <span className="ml-1 flex items-center max-[719px]:ml-auto">
                  {step(all[(at - 1 + all.length) % all.length], "left", "Previous")}
                  <span className="whitespace-nowrap">
                    {at + 1} of {all.length}
                  </span>
                  {step(all[(at + 1) % all.length], "right", "Next")}
                </span>
              )}
            </nav>
            <div className="site-fit">
              <h1 className="site-name" style={nameVars(nameFit(kit.name))}>
                {kit.name}
              </h1>
            </div>
            <p className="site-what mt-4">{kit.tagline} A finished site: your agent copies its pages, colours and fonts, and you change the words.</p>
            <p className="kit-state">
              <KitLabel label={labelOf(kit)} />
              <span>{labelText(kit)}</span>
            </p>
          </>
        }
        pieces={
          <Part id="in-the-kit" heading="What is in it">
            <p className="site-lead">
              Each item is here for a reason. {kit.accents.length ? "An accent has a look of its own; a kit has two at most." : "This kit has no accent, on purpose."}
              {hasDemoPictures(kit) && " The photos are samples and are not installed: those places stay empty until you put your own in."}
            </p>
            {kit.screens.map((s) => {
              // The accents, and what is on the page, come before the rest when a large place is given out.
              const merits = s.sections.map((x) => (kit.accents.includes(x.pick) ? 20 : x.optional ? -20 : 0) + thing(x.pick).merit);
              const rows = fullRows(merits);
              return (
                <div key={s.id}>
                  {kit.screens.length > 1 && <h3 className="site-h3 pt-3 pb-3">{s.title}</h3>}
                  <ul aria-label={`Items on ${s.title}`} className="site-full kit-pieces" style={rows.style}>
                    {s.sections.map((x, i) => (
                      <li key={x.pick} data-big={rows.cells[i].big ? "" : undefined} style={rows.cells[i].style}>
                        <div className="site-tile site-g" style={groundVars(groundOf(x.pick))} data-whole={groundOf(x.pick)?.l[2] === "o" ? "" : undefined}>
                          <ThingLink
                            slug={x.pick}
                            picture={
                              <span className="site-pic">
                                <ThingPic thing={thing(x.pick)} sizes={`(min-width: 1020px) ${rows.cells[i].big || s.sections.length === 2 ? 48 : s.sections.length === 3 ? 32 : 24}vw, (min-width: 720px) 48vw, 38vw`} />
                              </span>
                            }
                          >
                            <span className="kit-piece">
                              <b>{title(x.pick)}</b>
                              <span>
                                {slotName(x.slot)}
                                {kit.accents.includes(x.pick) && ", accent"}
                                {x.optional && ", not on the page"}
                              </span>
                              <span>{x.why}</span>
                            </span>
                          </ThingLink>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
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
          <Part id="more-kits" heading="Other looks">
            <ul className="kit-others">
              {others.map((k) => (
                <li key={k.id} className="site-tile site-g" style={groundVars(groundOf(kitItem(k.id)))}>
                  <NextLink href={kitPath(k.id)}>
                    <span className="kit-shot" data-w="1280">
                      <KitPicture id={k.id} screen={k.screens[0].id} width={1280} alt="" />
                    </span>
                    <span className="site-cap">
                      <b>{k.name}</b>
                      <span>{SITE_TYPES[k.siteType].label}</span>
                    </span>
                  </NextLink>
                </li>
              ))}
              {at >= 0 && (
                <li className="site-tile site-g kit-versus">
                  <NextLink href={`${START_HREF}?a=${kit.id}&b=${all[(at + 1) % all.length].id}#compare`}>
                    Compare {kit.name} with another
                    <Icon name="right" />
                  </NextLink>
                </li>
              )}
            </ul>
          </Part>
        )}
      </KitBench>
    </>
  );
}
