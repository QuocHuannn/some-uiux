import type { Metadata } from "next";
import { NextLink } from "@/components/docs/next-link";
import { FoldedText } from "@/components/docs/folded-text";
import { HeadGround } from "@/components/site/head-ground";
import { groundVars, nameVars } from "@/components/site/thing";
import { ThingLink } from "@/components/site/thing-link";
import { ThingPic } from "@/components/site/thing-pic";
import { Wall } from "@/components/site/wall";
import { WallClips } from "@/components/site/wall-clips";
import { PAGES, RELEASES, type Release } from "@/content/index.generated";
import { releaseDate, releaseView, type ReleaseView } from "@/lib/docs";
import { nameFit, things } from "@/lib/grounds";
import { cardOf, getKit, isListed, type KitCardData } from "@/lib/kits";
import { REPO_URL } from "@/lib/site";
import { addedText } from "./added-text";
import { KitRow } from "./kit-row";
import { LazyRelease } from "./lazy-release";
import { ChangePicture, SiteWall, type SiteChange } from "./site-wall";
import type { ReleaseData } from "./release-body";
import { ReleaseRail } from "./release-rail";
import { SinceLastVisit } from "./since-last-visit";
import "@/components/docs/docs.css";
import "./whats-new.css";

export const metadata: Metadata = {
  title: "What's new",
  description: "Every release of the kit, newest first, with the components, blocks and templates each one added.",
  alternates: { canonical: "/docs/whats-new" },
};

/** Changelog prose is Markdown: show inline code and links as plain text. */
const plain = (md: string) => md.replace(/`([^`]+)`/g, "$1").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");

/** A release's anchor: `release-0-12-0`. */
const anchor = (version: string) => `release-${version.replace(/\W+/g, "-")}`;

/** The style kits a release added that the site shows. */
const kitsOf = (r: Release): KitCardData[] =>
  r.kits.flatMap((id) => {
    const kit = getKit(id);
    return kit && isListed(kit) ? [cardOf(kit)] : [];
  });

/** What the release changed on the site itself: each with the things in its picture, and where its first link leads. */
const siteOf = (r: Release): SiteChange[] =>
  r.site.flatMap(({ title, text, slugs }) => {
    const list = things(slugs);
    return list.length ? [{ title, text: plain(text), href: text.match(/\]\((\/[^)]*)\)/)?.[1] ?? `/docs/${list[0].slug}`, things: list }] : [];
  });

const adds = (r: ReleaseView) => r.count > 0 || kitsOf(r).length > 0;
const counts = (r: ReleaseView) => addedText({ kits: kitsOf(r).length, pages: r.count }) || (r.site.length ? "The site" : "Changes and fixes");

/** The same in the few letters the rail has room for. */
function railNote(r: ReleaseView): string {
  const kits = kitsOf(r).length;
  return [kits && `${kits} ${kits === 1 ? "kit" : "kits"}`, r.count && `${r.count} new`].filter(Boolean).join(", ") || (r.site.length ? "The site" : "Fixes");
}

/** What a release added, in the library's order: its things, and by name the pages that have no picture (docs). */
function dataOf(r: ReleaseView): ReleaseData {
  const slugs = r.groups.flatMap((g) => g.pages.map((p) => p.slug));
  const list = things(slugs);
  const shown = new Set(list.map((t) => t.slug));
  return { intro: r.intro ? plain(r.intro) : undefined, kits: kitsOf(r), site: siteOf(r), things: list, pages: slugs.filter((s) => !shown.has(s)).map((s) => [s, PAGES[s].title]) };
}

const byMerit = <T extends { merit: number }>(list: T[]) => [...list].sort((a, b) => b.merit - a.merit);

/**
 * /docs/whats-new: the releases in CHANGELOG.md. The newest one that added something, or changed the site itself ("### The
 * site"), is the event: its main thing on stage, the rest on the wall. Every other release is a row with a few of its things; a row opens on all of them and builds
 * its tiles only then. A release after the event that only fixed things is named on stage and starts open.
 */
export default function WhatsNewPage() {
  const views = RELEASES.map(releaseView);
  const at = Math.max(
    views.findIndex((r) => adds(r) || r.site.length > 0),
    0,
  );
  const event = views[at];
  const { things: fresh, kits, pages, site } = dataOf(event);
  // The changelog names the release's main thing first, and the release's title is about it.
  const star = event.added.map((slug) => fresh.find((t) => t.slug === slug)).find((t) => t !== undefined);
  // With nothing to add, what changed on the site takes the stage.
  const change = star || kits.length ? undefined : site[0];
  const ground = (star ?? change?.things[0])?.ground;
  const intro = event.intro ? plain(event.intro) : "";
  const newest = at > 0 ? views[0] : undefined;
  const rail = views.map((r) => ({ id: anchor(r.version), version: r.version, date: releaseDate(r.date), note: railNote(r) }));
  return (
    <>
      <section id={anchor(event.version)} aria-labelledby="news-title" className={`site-news site-g ${ground ? "" : "site-plain"}`} style={groundVars(ground)}>
        {ground && <HeadGround ground={ground} over=".site-news" />}
        <div className="site-news-title">
            <div className="site-fit">
              <h1 id="news-title" className="site-name" style={nameVars(nameFit("What’s new"))}>
                What’s new
              </h1>
            </div>
            <p className="site-page-lead mt-4">
              <SinceLastVisit releases={views.map((v) => ({ version: v.version, count: v.count, kits: kitsOf(v).length }))}>What you can use now that you could not before, newest release first. New parts say “New” in the library.</SinceLastVisit>
            </p>
        </div>
        <div className="site-news-words">
          <h2>
            <span>{event.version}</span> {event.title}
          </h2>
          <p className="mt-2 text-(--site-soft)">
            <time dateTime={event.date}>{releaseDate(event.date)}</time> · {counts(event)}
          </p>
          {intro && <div className="mt-4 max-w-[60ch] text-[1rem] leading-[1.55]">{intro.length > 260 ? <FoldedText text={intro} lines={3} more="Read it all" /> : intro}</div>}
          {newest && (
            <a href={`#${anchor(newest.version)}`} className="site-link mt-2">
              Since then: {newest.version}, {newest.title}
            </a>
          )}
        </div>
        {star && (
          <WallClips>
          <div data-slug={star.slug} data-clip={star.clip ? star.n : undefined}>
          <ThingLink
            slug={star.slug}
            className="site-news-star"
            picture={
              <span className="site-pic">
                <ThingPic thing={star} sizes="(min-width: 1020px) 60vw, 100vw" first />
              </span>
            }
          >
            <span>
              <b>{star.title}</b> {star.line}
            </span>
          </ThingLink>
          </div>
          </WallClips>
        )}
        {change && (
          <NextLink href={change.href} className="site-news-star">
            <ChangePicture things={change.things} sizes="(min-width: 1020px) 20vw, 34vw" first />
            <span>
              <b>{change.title}</b> {change.text}
            </span>
          </NextLink>
        )}
      </section>

      <div className="px-(--site-gutter)">
        {kits.length > 0 && <KitRow kits={kits} className="mt-2" />}
        {fresh.length > 1 && (
          <section aria-label={`More new things in ${event.version}`} className="mt-2">
            <Wall things={fresh.filter((t) => t !== star)} rows={2} />
          </section>
        )}
        {site.length > (change ? 1 : 0) && <SiteWall changes={change ? site.slice(1) : site} className="mt-2" />}
        {pages.length > 0 && (
          <p className="mt-4">
            Also new:{" "}
            {pages.map(([slug, title], i) => (
              <span key={slug}>
                {i > 0 && ", "}
                <NextLink href={`/docs/${slug}`} className="site-text-link">
                  {title}
                </NextLink>
              </span>
            ))}
          </p>
        )}

        <section aria-labelledby="release-earlier" className="site-rels">
          <h2 id="release-earlier" className="site-h2">
            {newest ? "Every other release" : "Earlier releases"}
          </h2>
          <ReleaseRail releases={rail} />
          <div>
            {views
              .filter((r) => r !== event)
              .map((r) => {
                const data = dataOf(r);
                return (
                  <LazyRelease
                    key={r.version}
                    id={anchor(r.version)}
                    version={r.version}
                    title={r.title}
                    note={
                      <>
                        <time dateTime={r.date}>{releaseDate(r.date)}</time> · {counts(r)}
                      </>
                    }
                    strip={byMerit(data.things.length ? data.things : data.site.flatMap((c) => c.things[0])).slice(0, 4)}
                    data={data}
                    start={views.indexOf(r) < at}
                  />
                );
              })}
            <p className="pt-6 text-(--site-soft)">
              Changes and fixes to existing pages are in the{" "}
              <a href={`${REPO_URL}/blob/main/CHANGELOG.md`} target="_blank" rel="noopener noreferrer" className="site-text-link text-(--site-ink)">
                full changelog
              </a>
              .
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
