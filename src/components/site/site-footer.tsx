import { NextLink } from "@/components/docs/next-link";
import { SITE_NAME } from "@/lib/site";
import { Mark } from "./brand";
import { siteFooterColumns } from "./site-links";

/** The footer, the same on every page. No data and no script of its own: counts are in the library. */
export function SiteFooter() {
  return (
    <footer className="site-foot">
      <div>
        <NextLink href="/" aria-label="some-uiux, home" className="site-logo w-fit text-(--site-ink)">
          <Mark />
        </NextLink>
        <p className="mt-2 max-w-[30ch]">React components, blocks and whole sites that you or your agent copy into your repo. MIT.</p>
        <p className="mt-3">
          © {process.env.NEXT_PUBLIC_BUILD_YEAR} {SITE_NAME}
        </p>
      </div>
      {siteFooterColumns().map((c) => (
        <nav key={c.title} aria-label={c.title}>
          <h2>{c.title}</h2>
          <ul>
            {c.links.map((l) => (
              <li key={l.label}>
                {l.external || l.href.startsWith("mailto:") || l.href === "/llms.txt" || l.href.startsWith("/#") ? <a href={l.href}>{l.label}</a> : <NextLink href={l.href}>{l.label}</NextLink>}
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </footer>
  );
}
