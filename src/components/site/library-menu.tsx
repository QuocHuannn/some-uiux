"use client";

import { NextLink } from "@/components/docs/next-link";
import type { NavPart, SiteNav } from "./site-nav";
import { Tile } from "./tile";

/** A category with its count, as the index, the phone's sheet and the library's rail show it. */
export const CategoryRow = ({ label, href, count, here, rel }: { label: string; href: string; count?: number; here?: string; rel?: string }) => (
  <NextLink href={href} rel={rel} aria-current={here === href ? "page" : undefined} className="site-row">
    <span>{label}</span>
    {count !== undefined && <span>{count.toLocaleString("en")}</span>}
  </NextLink>
);

/** Every category of the library under its part, with counts. */
export function CategoryList({ parts, here }: { parts: NavPart[]; here?: string }) {
  return parts.map((p) => (
    <section key={p.label} aria-label={p.label}>
      <h2>
        <CategoryRow label={p.label} href={p.href} count={p.count} here={here} />
      </h2>
      <ul>
        {p.categories.map((c) => (
          <li key={c.href}>
            <CategoryRow {...c} here={here} />
          </li>
        ))}
      </ul>
    </section>
  ));
}

/** The index that opens under Library: all categories with counts, and the newest things. */
export function LibraryMenu({ nav, here }: { nav: SiteNav; here: string }) {
  return (
    <div className="site-library">
      <nav aria-label="All categories">
        <CategoryList parts={nav.parts} here={here} />
      </nav>
      {nav.release && nav.release.things.length > 0 && (
        <section aria-labelledby="site-fresh" className="site-library-new">
          <h2 id="site-fresh">
            <CategoryRow label={`New in ${nav.release.version}`} href="/docs/whats-new" count={nav.release.count} />
          </h2>
          <div className="mt-1 grid grid-cols-2 gap-2">
            {nav.release.things.map((t) => (
              <Tile key={t.slug} thing={t} style={{ gridArea: "auto" }} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
