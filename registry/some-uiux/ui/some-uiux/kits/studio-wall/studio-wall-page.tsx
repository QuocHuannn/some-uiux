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
import { CLIENTS, FOOTER, NAME, NAV, PEOPLE, ROOM, TRAIL, WALL, WORK } from "./studio-wall-content";

const BRAND = <span className="font-heading text-[17px] font-semibold tracking-[-0.02em]">{NAME}</span>;

/** Every section keeps the same distance to the next. */
const SPACE = "py-14 sm:py-20";
const SECTION = cn("mx-auto w-full max-w-6xl scroll-mt-16 px-4 sm:px-6", SPACE);

/** Every section heading at poster size, whichever item it comes from. */
const POSTER = "[&_h2]:text-[36px] [&_h2]:leading-[1.08] [&_h2]:tracking-[-0.03em] sm:[&_h2]:text-[48px] sm:[&_h2]:leading-[1.06]";
/** The form is square like the rest, and its button as large as the one at the top. */
const SQUARE = "[&_form_*]:rounded-none [&_form_button]:h-9 [&_form_button]:px-4.5 [&_form_button]:text-sm";

/** Studio Wall: big type, square corners, and pictures that do the talking. The words are in studio-wall-content.ts. */
export function StudioWallPage() {
  return (
    <div className={cn("bg-background text-foreground", POSTER)}>
      <SiteHeader brand={BRAND} brandLabel={NAME} nav={NAV} cta={{ label: "Write to us", href: "#contact" }} />
      <main>
        <ImageTrail images={TRAIL} size={170}>
          <div className="mx-auto w-full max-w-6xl px-4 pt-14 pb-12 sm:px-6 sm:pt-24 sm:pb-16">
            <DisplayIntro
              accent="stop"
              size="xl"
              lead="Plinth is four people in an old bakery. We build sets the size of a table and take pictures that look like a place."
              actions={
                <a href="#contact" className={buttonClass("primary", "lg")}>
                  Write to us
                </a>
              }
            >
              We build it small and shoot it large
            </DisplayIntro>
          </div>
        </ImageTrail>
        {/* eslint-disable-next-line @next/next/no-img-element -- the kit is framework-neutral */}
        <img src={ROOM.src} alt={ROOM.alt} width={1344} height={768} className="mx-auto aspect-[2/1] w-full max-w-6xl object-cover sm:px-6" />

        <section id="work" className={SECTION}>
          <SectionHeading align="start" title="Work" lead="Every one of these fits on a table. Open one to see what it is made of." className="mb-8 sm:mb-10" />
          <LightboxGallery label="Work" images={WORK} layout="masonry" columns={3} />
        </section>

        <section className={cn(SECTION, "border-y")}>
          <MediaBetweenText as="p" trigger="view" before="A desert in" after="one afternoon" src={WORK[3]!.src} alt="" className="font-heading text-[clamp(34px,7vw,88px)] leading-[1.05] font-semibold tracking-[-0.035em]" mediaClassName="h-[0.8em] w-[1.5em] rounded-none" />
        </section>

        <div id="clients" className="scroll-mt-16">
          <CaseStudies align="start" title="Who it was for" lead="Three jobs from this year, start to finish." stories={CLIENTS} filter={false} readLabel="See the pictures" className={SPACE} />
        </div>

        <section className={SECTION}>
          <SectionHeading align="start" title="The wall" lead="What hangs over the workbench at the moment. Drag it around." className="mb-8 sm:mb-10" />
          <InfiniteMoodboard photos={WALL} label="Pictures over the workbench" aspectRatio="16 / 8" />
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
      <FooterWordmark word={NAME} fill={1.5} tagline="Small sets, large pictures." links={FOOTER} copyright={`© 2026 ${NAME}`} />
    </div>
  );
}
