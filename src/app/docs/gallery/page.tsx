import type { Metadata } from "next";
import { Gallery, type GalleryGroup } from "@/components/docs/gallery";
import type { Spotlight } from "@/components/docs/gallery-spotlight";
import { EXAMPLES, LATEST_ADDED, PAGES } from "@/content/index.generated";
import { loadMeta } from "@/content/loaders.generated";
import { MOTION } from "@/content/motion.generated";
import { isDoc, visibleNav } from "@/lib/docs";
import { installCommand } from "@/lib/handoff";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Every component, block and template on one page, each with a live preview.",
  // The filters live in the query string: every filtered address is this page.
  alternates: { canonical: "/docs/gallery" },
};

/**
 * Every listed item page in sidebar order (Docs pages left out), grouped by its sidebar category, with its motion tags;
 * and the latest release's listed items for the Spotlight row, the ones that move first.
 */
export default async function GalleryPage() {
  const groups: GalleryGroup[] = visibleNav()
    .filter((s) => s.id !== "docs")
    .flatMap((s) =>
      s.categories.map((c) => {
        const items = c.pages
          .filter((slug) => !isDoc(PAGES[slug]) && EXAMPLES[slug]?.length)
          .map((slug) => {
            const p = PAGES[slug];
            const ex = EXAMPLES[slug];
            return { slug, title: p.title, description: p.description, isNew: p.isNew, usedFor: p.usedFor, example: ex[0].n, examples: ex.length, motion: MOTION[slug] };
          });
        return { id: c.id, sectionId: s.id, section: s.label, label: c.label, href: c.href, total: c.pages.length, items };
      }),
    )
    .filter((g) => g.items.length > 0);

  const listed = new Set(groups.flatMap((g) => g.items.map((i) => i.slug)));
  const release = LATEST_ADDED;
  // The install command names the page's registry item (its meta's first).
  const spotlight: Spotlight | null = release
    ? {
        version: release.version,
        items: (
          await Promise.all(
            release.added
              .filter((slug) => listed.has(slug))
              .map(async (slug) => {
                const p = PAGES[slug];
                const meta = (await loadMeta[slug]()).default;
                const name = meta.registry[0];
                return { slug, title: p.title, description: p.description, category: p.category, example: EXAMPLES[slug][0].n, install: name ? installCommand(name) : undefined };
              }),
          )
        ).sort((a, b) => Number(Boolean(MOTION[b.slug]?.includes("animated"))) - Number(Boolean(MOTION[a.slug]?.includes("animated")))),
      }
    : null;
  return <Gallery groups={groups} spotlight={spotlight?.items.length ? spotlight : null} />;
}
