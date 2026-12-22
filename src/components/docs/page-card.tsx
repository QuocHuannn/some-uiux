import { NextLink } from "./next-link";
import { PicFallback, Thumb } from "@/components/landing/wall/thumb";
import { cn } from "@/lib/some-uiux/utils";

/*
 * A page as a card for the group pages and What's new. It stays free of the content index (only plain data comes in),
 * so the same card renders on the server and inside client components such as a release that opens on demand.
 */

/** What a card shows. `n` is the example whose picture fronts the card; null for pages without one (docs). */
export interface CardItem {
  slug: string;
  title: string;
  description: string;
  category: string;
  isNew: boolean;
  n: number | null;
  /** What it is used for; the featured tile lists a few. */
  usedFor?: string[];
}

/** The green dot the sidebar, search and gallery use for pages of the latest release. */
export function NewDot() {
  return (
    <span className="relative inline-flex size-1.5 flex-none rounded-full bg-emerald-500">
      <span className="sr-only">New</span>
    </span>
  );
}

/*
 * The card's look as one stylesheet (React hoists it once per page), not class lists repeated on every card: a section
 * page has a hundred and more of them, and each class list is sent twice, in the HTML and in the page data.
 * Hover lifts the card and grows its picture a little, transform only; reduced motion keeps both still.
 */
const CSS = `
.su-pc { position: relative; display: flex; flex-direction: column; height: 100%; overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-xl, 0.75rem); background: var(--card); transition: transform var(--su-dur-slow) var(--su-ease-out), box-shadow var(--su-dur-slow) var(--su-ease-out), border-color var(--su-dur-slow) var(--su-ease-out); }
.su-pc:hover { transform: translateY(-4px); border-color: color-mix(in oklab, var(--foreground) 16%, transparent); box-shadow: 0 18px 40px -22px rgb(0 0 0 / 0.35); }
.dark .su-pc:hover { box-shadow: 0 18px 40px -20px rgb(0 0 0 / 0.8); }
.su-pc:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
.su-pc-pic { position: relative; display: block; overflow: hidden; border-bottom: 1px solid var(--border); }
.su-pc-pic > div { width: 100%; height: 100%; aspect-ratio: 16 / 10; transition: transform var(--su-dur-slow) var(--su-ease-out); }
.su-pc:hover .su-pc-pic > div { transform: scale(1.025); }
.su-pc-cap { display: flex; min-width: 0; flex-direction: column; gap: 4px; padding: 12px 16px; }
.su-pc-t { display: flex; min-width: 0; align-items: center; gap: 8px; font-size: 14.5px; font-weight: 500; }
.su-pc-t > b { min-width: 0; overflow: hidden; font-weight: inherit; text-overflow: ellipsis; white-space: nowrap; }
.su-pc-d { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; font-size: 13px; line-height: 1.375; color: var(--muted-foreground); }
.su-pc-x { margin-left: auto; flex: none; width: 14px; height: 14px; color: var(--muted-foreground); transition: transform var(--su-dur-fast) var(--su-ease-out); }
.su-pc:hover .su-pc-x { transform: translateX(2px); }
/* The featured tile: beside the text once the grid has two columns, filling two rows once it has three. */
@container (min-width: 36rem) {
  .su-pc-f { grid-column: span 2; }
  .su-pc-f > .su-pc { flex-direction: row; }
  .su-pc-f .su-pc-pic { width: 58%; flex: none; border-bottom: 0; border-right: 1px solid var(--border); }
  .su-pc-f .su-pc-cap { justify-content: center; gap: 8px; padding: 20px 24px; }
  .su-pc-f .su-pc-d { font-size: 13.5px; }
}
@container (min-width: 56rem) {
  .su-pc-f { grid-row: span 2; }
  .su-pc-f > .su-pc { flex-direction: column; }
  .su-pc-f .su-pc-pic { width: 100%; border-right: 0; border-bottom: 1px solid var(--border); }
  .su-pc-f .su-pc-cap { flex: 1 1 auto; justify-content: flex-start; gap: 6px; padding: 16px 20px; }
}
.su-pc-f .su-pc-t { font-size: 16px; letter-spacing: -0.01em; }
.su-pc-f .su-pc-d { -webkit-line-clamp: 3; }
@container (min-width: 56rem) {
  .su-pc-f .su-pc-d { -webkit-line-clamp: 6; }
}
.su-pc-u { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.su-pc-u > span { border-radius: 999px; background: color-mix(in oklab, var(--foreground) 6%, transparent); padding: 2px 9px; font-size: 12px; line-height: 18px; color: var(--muted-foreground); }
@media (prefers-reduced-motion: reduce) {
  .su-pc, .su-pc-pic > div, .su-pc-x { transition: none; }
  .su-pc:hover, .su-pc:hover .su-pc-pic > div, .su-pc:hover .su-pc-x { transform: none; }
}
`;

/**
 * One page: its picture in a fixed 16:10 box (nothing moves while it loads; a build without pictures shows the
 * category-tinted fallback), then the title with the New dot, and two lines of description. A page
 * without a picture (docs) is its words and an arrow.
 *
 * `featured`: the large tile a category opens with; the grid's parent must be an `@container` (see the stylesheet).
 * `priority`: on the first screen, so its picture loads with the page.
 */
export function PageCard({ item, featured = false, priority = false }: { item: CardItem; featured?: boolean; priority?: boolean }) {
  const { slug, title, description, category, isNew, n } = item;
  return (
    <li className={cn(featured && n !== null && "su-pc-f")}>
      <style href="su-page-card" precedence="default">
        {CSS}
      </style>
      <NextLink href={`/docs/${slug}`} className="su-pc">
        {n !== null && (
          <span className="su-pc-pic">
            <Thumb slug={slug} n={n} small={!featured} priority={priority} fallback={<PicFallback category={category} />} />
          </span>
        )}
        <span className="su-pc-cap">
          <span className="su-pc-t">
            <b>{title}</b>
            {isNew && <NewDot />}
            {n === null && (
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="su-pc-x">
                <path d="M6 4l4 4-4 4" />
              </svg>
            )}
          </span>
          <span className="su-pc-d">{description}</span>
          {featured && item.usedFor && item.usedFor.length > 0 && (
            <span className="su-pc-u">
              <span className="sr-only">Used for: </span>
              {item.usedFor.map((u) => (
                <span key={u}>{u}</span>
              ))}
            </span>
          )}
        </span>
      </NextLink>
    </li>
  );
}
