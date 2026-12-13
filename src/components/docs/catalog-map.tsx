import Link from "next/link";
import { PicFallback, Thumb } from "@/components/landing/wall/thumb";
import { EXAMPLES, GROUPS } from "@/content/index.generated";
import { getGroup, visibleNav } from "@/lib/docs";
import { ALL_TEMPLATES_HREF } from "@/components/site/site-links";

/*
 * The Introduction's map of the kit: Components, Blocks and Templates, each with its real page count (counted as the
 * section pages count them: the visible pages of each sidebar category), a mosaic of three of its pictures, and its
 * categories as links. Everything comes from the content index.
 */

const SECTIONS: { id: string; href: string; description?: string }[] = [
  { id: "components", href: "/docs/group/components" },
  { id: "blocks", href: "/docs/group/blocks" },
  // Templates has no section page; its whole set is one filter away in the gallery.
  { id: "templates", href: ALL_TEMPLATES_HREF, description: "Whole screens built from the blocks: landing pages, dashboards, admin, mail, chat and agent apps, ready to adapt." },
];

/** Categories shown as chips before "N more". */
const CHIPS = 7;

interface MapSection {
  id: string;
  label: string;
  href: string;
  description: string;
  total: number;
  /** Pages with a live preview (what the gallery lists). */
  previews: number;
  categories: { id: string; label: string; href: string; count: number }[];
  pics: { slug: string; n: number; category: string }[];
}

function mapSections(): MapSection[] {
  const nav = visibleNav();
  return SECTIONS.flatMap(({ id, href, description }) => {
    const s = nav.find((x) => x.id === id);
    if (!s) return [];
    const groups = s.categories.map((c) => ({ c, pages: getGroup(c.id)?.pages ?? [] })).filter((g) => g.pages.length > 0);
    const pages = groups.flatMap((g) => g.pages);
    // One picture from each of the first categories that have one, so the mosaic shows range, not three of a kind.
    const pics = groups
      .map(({ pages }) => pages.find((p) => EXAMPLES[p.slug]?.length))
      .filter((p) => p !== undefined)
      .slice(0, 3)
      .map((p) => ({ slug: p.slug, n: EXAMPLES[p.slug][0].n, category: p.category }));
    return [
      {
        id,
        label: s.label,
        href,
        description: description ?? GROUPS.find((g) => g.slug === id)?.description ?? "",
        total: pages.length,
        previews: pages.filter((p) => EXAMPLES[p.slug]?.length).length,
        categories: groups.map(({ c, pages }) => ({ id: c.id, label: c.label, href: c.href, count: pages.length })),
        pics,
      },
    ];
  });
}

function Mosaic({ pics }: { pics: MapSection["pics"] }) {
  const tile = "size-full rounded-lg border shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none";
  return (
    <div aria-hidden="true" className="grid aspect-[16/9] grid-cols-[3fr_2fr] grid-rows-2 gap-2 border-b bg-muted/50 p-3 @2xl:aspect-auto @2xl:min-h-[220px] @2xl:border-r @2xl:border-b-0">
      {pics.map((p, i) => (
        <div key={p.slug} className={i === 0 ? "row-span-2 min-h-0" : "min-h-0"}>
          <Thumb slug={p.slug} n={p.n} small fallback={<PicFallback category={p.category} />} className={`${tile} ${i === 0 ? "group-hover/map:scale-[1.02]" : "group-hover/map:-translate-y-0.5"}`} />
        </div>
      ))}
    </div>
  );
}

/** Components, Blocks and Templates as cards: count, a picture mosaic, categories, and the way in. */
export function CatalogMap() {
  const sections = mapSections();
  const previews = sections.reduce((n, s) => n + s.previews, 0);
  return (
    <div className="my-8 grid gap-4">
      {sections.map((s) => (
        <section key={s.id} aria-labelledby={`map-${s.id}`} className="group/map relative @container overflow-hidden rounded-2xl border bg-card transition-[border-color,box-shadow] duration-(--su-dur-slow) hover:border-foreground/15 hover:shadow-[0_18px_40px_-24px_rgb(0_0_0/0.3)] dark:hover:shadow-[0_18px_40px_-20px_rgb(0_0_0/0.8)]">
          <div className="grid @2xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <Mosaic pics={s.pics} />
            <div className="flex min-w-0 flex-col gap-3 p-5">
              <h3 id={`map-${s.id}`} data-toc="false" className="flex flex-wrap items-baseline gap-x-2.5 text-[18px] font-semibold tracking-tight">
                {/* The title's link covers the card; the category links sit above it. */}
                <Link href={s.href} className="after:absolute after:inset-0 after:rounded-2xl hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:after:outline-solid focus-visible:after:outline-2 focus-visible:after:outline-ring">
                  {s.label}
                </Link>
                <span className="text-[14px] font-normal text-muted-foreground tabular-nums">
                  {s.total}
                </span>
              </h3>
              <p className="text-[13.5px] leading-relaxed text-muted-foreground">{s.description}</p>
              <ul aria-label={`${s.label} categories`} className="relative z-[1] flex flex-wrap gap-1.5">
                {s.categories.slice(0, CHIPS).map((c) => (
                  <li key={c.id}>
                    <Link
                      href={c.href}
                      prefetch={false}
                      className="inline-flex h-7 items-center gap-1.5 rounded-full border bg-background px-2.5 text-[12.5px] transition-colors hover:bg-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:h-10"
                    >
                      {c.label}
                      <span className="text-muted-foreground tabular-nums">{c.count}</span>
                    </Link>
                  </li>
                ))}
                {s.categories.length > CHIPS && (
                  <li>
                    <Link
                      href={s.href}
                      prefetch={false}
                      className="inline-flex h-7 items-center rounded-full px-2.5 text-[12.5px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:h-10"
                    >
                      +{s.categories.length - CHIPS} more<span className="sr-only"> {s.label} categories</span>
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </section>
      ))}
      <p className="text-[14px] text-muted-foreground">
        Rather look than read? The{" "}
        <Link href="/docs/gallery" className="font-medium text-foreground underline underline-offset-4 hover:no-underline">
          Gallery
        </Link>{" "}
        shows {previews} of them side by side with live previews, and{" "}
        <Link href="/docs/whats-new" className="font-medium text-foreground underline underline-offset-4 hover:no-underline">
          What’s new
        </Link>{" "}
        lists each release.
      </p>
    </div>
  );
}
