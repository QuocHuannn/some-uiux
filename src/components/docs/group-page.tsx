import { DocsLayout } from "@/components/ui/some-uiux/blocks/docs/docs-layout";
import { DocsPageHeader } from "@/components/ui/some-uiux/blocks/docs/docs-page-header";
import type { PageEntry } from "@/content/index.generated";
import { visibleNav, type VisibleGroup } from "@/lib/docs";
import { TEMPLATES_HREF } from "@/lib/templates";
import { NextLink } from "./next-link";
import { PageCard } from "./page-card";
import { toCard } from "./page-card-data";

/** Cards a section page shows per category: the featured tile and five more fill two rows of three. */
const SECTION_PREVIEW = 6;

/**
 * A grid of page cards. When the first page has a picture it opens as the featured tile; pages without pictures (docs)
 * stay a plain list of text cards. `eager`: the grid is the first thing on the page, so its first pictures load first.
 */
function CardGrid({ pages, eager = false, label }: { pages: PageEntry[]; eager?: boolean; label?: string }) {
  const featured = pages.length > 2 && toCard(pages[0]).n !== null;
  const cards = pages.map((p, i) => (featured && i === 0 ? { ...toCard(p, 420), usedFor: p.usedFor.slice(0, 3) } : toCard(p)));
  return (
    <div className="@container">
      <ul aria-label={label} className="grid grid-flow-row-dense gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
        {cards.map((c, i) => (
          <PageCard key={c.slug} item={c} featured={featured && i === 0} priority={eager && i < (featured ? 3 : 4)} />
        ))}
      </ul>
    </div>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5 transition-transform duration-(--su-dur-fast) group-hover/more:translate-x-0.5 motion-reduce:transition-none">
      <path d="M3.5 8h9M8.5 4l4 4-4 4" />
    </svg>
  );
}

/**
 * A category or section page. A category page lists every page as a picture card, opening with a featured tile. A
 * section page (Components, Blocks, Docs) has a jump row of its categories, then each category's first few cards and a
 * link to the category page for the rest, so a section of hundreds of items stays one quick page.
 */
export function GroupPage({ group }: { group: VisibleGroup }) {
  const sections = group.childGroups;
  const total = sections.length ? sections.reduce((n, c) => n + c.pages.length, 0) : group.pages.length;
  const inTemplates = visibleNav().some((s) => s.id === "templates" && s.categories.some((c) => c.id === group.slug));
  const parent = inTemplates ? { label: "Templates", href: TEMPLATES_HREF } : group.parent && { label: group.parent.title, href: `/docs/group/${group.parent.slug}` };
  return (
    <DocsLayout width="wide">
      <div className="flex min-w-0 flex-col gap-10">
        <DocsPageHeader title={group.title} lead={`${group.description} ${total} page${total === 1 ? "" : "s"}.`} breadcrumb={parent ? [parent, { label: group.title }] : undefined} />
        {sections.length > 0 ? (
          <>
            {sections.length > 3 && (
              <nav aria-label={`${group.title} categories`} className="-mt-4">
                {/* One swipeable line on a phone (the full set would fill the first screen), wrapped from sm. */}
                <ul className="flex gap-2 max-sm:-mx-5 max-sm:overflow-x-auto max-sm:px-5 max-sm:pb-1 max-sm:[mask-image:linear-gradient(to_right,#000_85%,transparent)] max-sm:[scrollbar-width:none] sm:flex-wrap">
                  {sections.map((c) => (
                    <li key={c.slug} className="flex-none">
                      <a
                        href={`#${c.slug}`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border bg-card px-3 text-[13px] text-foreground transition-colors duration-(--su-dur-fast) hover:bg-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:h-10"
                      >
                        {c.title}
                        <span className="text-[12px] text-muted-foreground tabular-nums">{c.pages.length}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            {sections.map((c, i) => {
              const more = c.pages.length - SECTION_PREVIEW;
              return (
                <section key={c.slug} aria-labelledby={c.slug} className="flex scroll-mt-24 flex-col gap-4">
                  <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b pb-3">
                    <div className="flex min-w-0 flex-col gap-1">
                      <h2 id={c.slug} className="scroll-mt-24 text-[19px] font-semibold tracking-tight">
                        <NextLink href={`/docs/group/${c.slug}`} className="hover:underline hover:underline-offset-4 focus-visible:rounded-sm focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring">
                          {c.title}
                        </NextLink>
                        <span className="ml-2 text-[13px] font-normal text-muted-foreground tabular-nums">{c.pages.length}</span>
                      </h2>
                      <p className="max-w-[72ch] text-[13.5px] leading-snug text-muted-foreground">{c.description}</p>
                    </div>
                    {more > 0 && (
                      <NextLink
                        href={`/docs/group/${c.slug}`}
                        className="group/more inline-flex h-8 flex-none items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-foreground hover:bg-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:h-10"
                      >
                        View all {c.pages.length}
                        <span className="sr-only"> in {c.title}</span>
                        <Arrow />
                      </NextLink>
                    )}
                  </div>
                  <CardGrid pages={c.pages.slice(0, SECTION_PREVIEW)} eager={i === 0} label={c.title} />
                  {more > 0 && (
                    <NextLink
                      href={`/docs/group/${c.slug}`}
                      className="group/more inline-flex h-10 items-center justify-center gap-1.5 self-start rounded-xl border border-dashed px-4 text-[13px] text-muted-foreground transition-colors hover:border-solid hover:bg-muted/50 hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      {more} more in {c.title}
                      <Arrow />
                    </NextLink>
                  )}
                </section>
              );
            })}
          </>
        ) : (
          <CardGrid pages={group.pages} eager label={group.title} />
        )}
      </div>
    </DocsLayout>
  );
}
