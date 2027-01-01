"use client";

import { NextLink } from "@/components/docs/next-link";
import type { NavPart, SiteNav } from "./site-nav";
import { groundVars } from "./thing";
import { ThingPic } from "./thing-pic";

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
        {/* No sum: some things stand in two parts, so the sums would not add up to the whole. */}
        <CategoryRow label={p.label} href={p.href} here={here} />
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
        <p className="site-library-all">
          <CategoryRow label="Everything in the library" href="/docs/gallery" count={nav.total} here={here} />
        </p>
        {/* Templates have their own place in the header. */}
        <CategoryList parts={nav.parts.filter((p) => p.label !== "Templates")} here={here} />
      </nav>
      {nav.release && nav.release.things.length > 0 && (
        <section aria-labelledby="site-fresh" className="site-library-new">
          <h2 id="site-fresh">
            <CategoryRow label={`New in ${nav.release.month}`} href="/docs/whats-new" count={nav.release.count} />
          </h2>
          <ul>
            {nav.release.things.map((t) => (
              <li key={t.slug}>
                <NextLink href={`/docs/${t.slug}`}>
                  <span className="site-pic site-g" style={groundVars(t.ground)}>
                    <ThingPic thing={t} sizes="96px" />
                  </span>
                  <span>
                    <b>{t.title}</b>
                    <span>{t.line}</span>
                  </span>
                </NextLink>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
