import type { Metadata } from "next";
import { DocsLayout } from "@/components/ui/some-uiux/blocks/docs/docs-layout";
import { DocsPageHeader } from "@/components/ui/some-uiux/blocks/docs/docs-page-header";
import { NextLink } from "@/components/docs/next-link";
import { toCard } from "@/components/docs/page-card-data";
import { FoldedText } from "@/components/docs/phone-lead";
import { FOCUS } from "@/components/landing/section";
import { RELEASES, type Release } from "@/content/index.generated";
import { releaseDate, releaseView, type ReleaseView } from "@/lib/docs";
import { START_HREF } from "@/lib/kit-paths";
import { cardOf, getKit, isListed, type KitCardData } from "@/lib/kits";
import { REPO_URL } from "@/lib/site";
import { addedText } from "./added-text";
import { LazyRelease } from "./lazy-release";
import { ReleaseBody, type ReleaseGroupData } from "./release-body";
import { ReleaseRail } from "./release-rail";
import { ReleaseReel } from "./release-reel";
import { SinceLastVisit } from "./since-last-visit";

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

const counts = (r: ReleaseView) => addedText({ kits: kitsOf(r).length, pages: r.count }) || "Changes and fixes";

/** The same in the few letters the rail has room for. */
function railNote(r: ReleaseView): string {
  const kits = kitsOf(r).length;
  return [kits && `${kits} ${kits === 1 ? "kit" : "kits"}`, r.count && `${r.count} new`].filter(Boolean).join(", ") || "Fixes";
}

/** Cards of a release. A folded release's descriptions are cut to what its two-line cards show, to keep the page light. */
const groupsOf = (r: ReleaseView, folded: boolean): ReleaseGroupData[] =>
  r.groups.map((g) => ({ id: g.id, label: g.label, section: g.section, items: g.pages.map((p) => toCard(p, folded ? 150 : undefined)) }));

function ReleaseHeading({ r, as: Tag }: { r: ReleaseView; as: "h2" | "span" }) {
  return (
    <span className="flex min-w-0 flex-col gap-1">
      <Tag className="text-[20px] leading-snug font-semibold tracking-tight text-balance">
        <span className="mr-2 font-mono text-[15px] font-medium text-muted-foreground">{r.version}</span>
        {r.title}
      </Tag>
      <span className="text-[13px] text-muted-foreground">
        <time dateTime={r.date}>{releaseDate(r.date)}</time> · {counts(r)}
      </span>
    </span>
  );
}

/** A release that is not folded: a reel of its style kits' and new items' pictures, then its cards by category. */
function OpenRelease({ r, latest }: { r: ReleaseView; latest: boolean }) {
  const groups = groupsOf(r, false);
  const kits = kitsOf(r);
  // Whole sites lead the reel, then the rest in sidebar order.
  const byWeight = [...groups].sort((a, b) => Number(b.section === "Templates") - Number(a.section === "Templates"));
  const reel = byWeight.flatMap((g) => g.items);
  return (
    <section id={anchor(r.version)} aria-labelledby={`${anchor(r.version)}-title`} className="flex scroll-mt-24 flex-col gap-6">
      <div id={`${anchor(r.version)}-title`} className="flex items-start gap-3">
        {latest && <span className="mt-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11.5px] font-medium text-emerald-700 dark:text-emerald-300">Latest</span>}
        <ReleaseHeading r={r} as="h2" />
      </div>
      {r.intro && (
        <div className="max-w-[72ch] text-[14.5px] leading-relaxed text-muted-foreground">
          <FoldedText text={plain(r.intro)} lines={2} more="Read the full summary" />
        </div>
      )}
      {kits.length + reel.length > 2 ? (
        <>
          <ReleaseReel kits={kits} items={reel} label={`New in ${r.version}`} />
          {kits.length > 0 && (
            <p>
              <NextLink href={START_HREF} className={`inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-4.5 text-[14px] font-medium text-background pointer-coarse:h-11 ${FOCUS}`}>
                Pick a style kit
                <span aria-hidden="true">→</span>
              </NextLink>
            </p>
          )}
          {/* The reel is the summary; the same pages by category wait behind one click instead of repeating below it. */}
          {reel.length > 0 && (
            <details className="group/cat rounded-xl border bg-card">
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-2 rounded-xl px-4 py-3 hover:bg-muted/40 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:py-4 [&::-webkit-details-marker]:hidden">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--su-dur-fast) group-open/cat:rotate-90 motion-reduce:transition-none">
                  <path d="M6 4l4 4-4 4" />
                </svg>
                <span className="text-[14px] font-medium">Browse by category</span>
                <span className="flex flex-wrap gap-1.5">
                  {groups.map((g) => (
                    <span key={g.id} className="rounded-full border px-2 text-[12px] leading-[22px] text-muted-foreground">
                      {g.label} <span className="tabular-nums">{g.items.length}</span>
                    </span>
                  ))}
                </span>
              </summary>
              <div className="border-t px-4 py-5">
                <ReleaseBody version={r.version} groups={groups} />
              </div>
            </details>
          )}
        </>
      ) : (
        kits.length + groups.length > 0 && <ReleaseBody version={r.version} kits={kits} groups={groups} />
      )}
    </section>
  );
}

/**
 * /docs/whats-new: the releases in CHANGELOG.md. The newest ones are open, down to the last that added something;
 * earlier ones are folded and build their cards only when opened. A timeline in the rail jumps between releases.
 */
export default function WhatsNewPage() {
  const views = RELEASES.map(releaseView);
  // Open down to the newest release that added something: one that only fixed things must not fold the news away.
  const news = views.findIndex((r) => r.count > 0 || kitsOf(r).length > 0);
  const open = views.slice(0, Math.max(news, 0) + 1);
  const older = views.slice(open.length);
  const rail = views.map((r) => ({ id: anchor(r.version), version: r.version, date: releaseDate(r.date), note: railNote(r) }));
  return (
    <DocsLayout width="wide" toc={<ReleaseRail releases={rail} />}>
      <div className="flex min-w-0 flex-col gap-10">
        <DocsPageHeader
          title="What's new"
          lead={
            <SinceLastVisit releases={views.map((v) => ({ version: v.version, count: v.count, kits: kitsOf(v).length }))}>
              Every release of the kit, newest first. The newest pages carry a green dot in the sidebar, the search and the gallery.
            </SinceLastVisit>
          }
        />
        {open.map((r, i) => (
          <OpenRelease key={r.version} r={r} latest={i === 0} />
        ))}
        {older.length > 0 && (
          <section aria-labelledby="release-earlier" className="flex flex-col gap-3">
            <h2 id="release-earlier" className="text-[13px] font-medium tracking-wide text-muted-foreground uppercase">
              Earlier releases
            </h2>
            {older.map((r) => (
              <LazyRelease key={r.version} id={anchor(r.version)} version={r.version} summary={<ReleaseHeading r={r} as="span" />} intro={r.intro ? plain(r.intro) : undefined} kits={kitsOf(r)} groups={groupsOf(r, true)} />
            ))}
          </section>
        )}
        <p className="text-[13px] text-muted-foreground">
          Changes and fixes to existing pages are in the{" "}
          <a href={`${REPO_URL}/blob/main/CHANGELOG.md`} target="_blank" rel="noopener noreferrer" className="font-medium text-foreground underline underline-offset-4 hover:no-underline">
            full changelog
          </a>
          .
        </p>
      </div>
    </DocsLayout>
  );
}
