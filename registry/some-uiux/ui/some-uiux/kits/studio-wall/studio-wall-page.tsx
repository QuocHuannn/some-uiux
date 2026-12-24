"use client";

import { ContactSection } from "../../blocks/marketing/contact-section";
import { DisplayIntro } from "../../blocks/marketing/display-heading";
import { FooterWordmark } from "../../blocks/marketing/footer-wordmark";
import { SectionHeading } from "../../blocks/marketing/section-heading";
import { TeamGrid } from "../../blocks/marketing/team-grid";
import { SiteHeader } from "../../blocks/site/site-header";
import { buttonClass } from "../../button";
import { CaseStudies } from "../../case-studies/case-studies";
import { ImageTrail } from "../../image-trail/image-trail";
import { InfiniteMoodboard } from "../../infinite-moodboard/infinite-moodboard";
import { LightboxGallery } from "../../lightbox/lightbox";
import { MediaBetweenText } from "../../media-between-text/media-between-text";
import { cn } from "@/lib/some-uiux/utils";
import { CLIENTS, DESERT, FOOTER, NAME, NAV, PEOPLE, ROOM, TRAIL, WALL, WORK } from "./studio-wall-content";

const BRAND = <span className="font-heading text-[17px] font-semibold tracking-[-0.02em]">{NAME}</span>;

/** Every section keeps the same distance to the next. */
const SPACE = "py-14 sm:py-20";
const SECTION = cn("mx-auto w-full max-w-6xl scroll-mt-16 px-4 sm:px-6", SPACE);

/** Every section heading at poster size, whichever item it comes from; one size for the red button, the bar's too. */
const POSTER = "[&_h2]:text-[36px] [&_h2]:leading-[1.08] [&_h2]:tracking-[-0.03em] sm:[&_h2]:text-[48px] sm:[&_h2]:leading-[1.06] [&_dd]:[font-family:var(--font-heading,inherit)] [&_header_a.bg-primary]:h-9 [&_header_a.bg-primary]:px-4.5 [&_header_a.bg-primary]:text-sm";
/** The form is square like the rest, its marks are the page's red, and its button as large as the one at the top. */
const SQUARE = "[&_form_*]:rounded-none [&_form_label>span]:text-primary [&_form_button]:h-9 [&_form_button]:px-4.5 [&_form_button]:text-sm";

/** Studio Wall: big type, square corners, and pictures that do the talking. The words are in studio-wall-content.ts. */
export function StudioWallPage() {
  return (
    <div className={cn("bg-background text-foreground", POSTER)}>
      <SiteHeader brand={BRAND} brandLabel={NAME} nav={NAV} cta={{ label: "Write to us", href: "#contact" }} />
      <main>
        {/* The pictures pass behind the headline: thinned, so it can be read over every one of them. */}
        <ImageTrail images={TRAIL} size={170} className="[&>[aria-hidden]]:opacity-50">
          <div className="mx-auto w-full max-w-6xl px-4 pt-14 pb-12 sm:px-6 sm:pt-24 sm:pb-16">
            <DisplayIntro
              accent="stop"
              size="xl"
              lead="Plinth is four people in an old bakery. We build sets the size of a table and take pictures that look like a place."
              actions={
                <a href="#work" className={buttonClass("secondary", "lg")}>
                  See the work
                </a>
              }
            >
              We build it small and shoot it large
            </DisplayIntro>
          </div>
        </ImageTrail>
        {/* eslint-disable-next-line @next/next/no-img-element -- the kit is framework-neutral */}
        <img src={ROOM.src} alt={ROOM.alt} width={1344} height={768} className="mx-auto mb-14 sm:mb-20 aspect-[2/1] w-full max-w-6xl object-cover sm:px-6" />

        <section id="work" className={SECTION}>
          <SectionHeading align="start" title="Work" lead="Every one of these fits on a table. Open one to see what it is made of." className="mb-8 sm:mb-10" />
          <LightboxGallery label="Work" images={WORK} layout="masonry" columns={3} />
        </section>

        <section className={cn(SECTION, "border-y xl:max-w-[69rem] xl:px-0")}>
          <MediaBetweenText as="p" trigger="view" before="A desert in" after="one afternoon" src={DESERT} alt="" className="font-heading text-[clamp(34px,7vw,88px)] leading-[1.05] font-semibold tracking-[-0.035em]" mediaClassName="h-[0.8em] w-[1.5em] rounded-none" />
        </section>

        <div id="clients" className="scroll-mt-16">
          <CaseStudies align="start" title="Who it was for" lead="Three jobs from this year, start to finish." stories={CLIENTS} filter={false} readLabel="See the pictures" className={SPACE} />
        </div>

        <section className={SECTION}>
          <SectionHeading align="start" title="The wall" lead="What we look at when we are stuck. Drag it around." className="mb-8 sm:mb-10" />
          {/* Two sizes of the same wall: a phone would show one picture of the large one. */}
          <InfiniteMoodboard photos={WALL} label="Pictures over the workbench" aspectRatio="16 / 9" cellSize={270} className="max-sm:hidden [&_button]:shadow-none" />
          <InfiniteMoodboard photos={WALL} label="Pictures over the workbench" aspectRatio="1" cellSize={172} className="sm:hidden [&_button]:shadow-none" />
        </section>

        <div id="people" className="scroll-mt-16">
          <TeamGrid align="start" variant="portrait" title="Four people" members={PEOPLE} className={SPACE} />
        </div>

        <div id="contact" className="scroll-mt-16">
          <ContactSection
            title="Tell us what it should look like"
            lead="A sketch, a sentence, a photo of something else. We answer within two days."
            topics={[]}
            methods={[
              { label: "Email", value: "hello@plinth.example", href: "mailto:hello@plinth.example" },
              { label: "Studio", value: "Old Bakery, 3 Millers Yard", note: "Ring the bell twice" },
            ]}
            submitLabel="Send it"
            onSubmit={() => {}}
            className={cn(SPACE, SQUARE)}
          />
        </div>
      </main>
      <FooterWordmark word={NAME} fill={1.6} className="[&_p.whitespace-nowrap]:-mx-[0.1em] [&_p.whitespace-nowrap]:-translate-x-[0.045em]" tagline="Small sets, large pictures." links={FOOTER} copyright={`© 2026 ${NAME}`} />
    </div>
  );
}
