import fs from "node:fs";
import path from "node:path";
import type { MetadataRoute } from "next";
import { RELEASES } from "@/content/index.generated";
import { getGroup, isDoc, visibleGroupSlugs, visiblePages } from "@/lib/docs";
import { kitPath, kitTypePath, START_HREF } from "@/lib/kit-paths";
import { KITS_LIVE, signatureOf, signedKits } from "@/lib/kits";
import { SITE_URL } from "@/lib/site";
import { kindHref, templateGroups, TEMPLATES_HREF } from "@/lib/templates";
import { listFlows } from "./flows/_lib/data";

// Written once at build time (a static file in the export).
export const dynamic = "force-static";

/**
 * When each item last changed, by the changelog: the date of the newest release with a line about it ("- **Slider**
 * `slider` takes …", under Added, Changed or Fixed; "The site" only borrows items' pictures). An item no line names has no date;
 * neither has a prose page, whose edits the changelog does not record.
 */
function changedOn(): Map<string, string> {
  const out = new Map<string, string>();
  let date: string | undefined;
  let site = false;
  for (const line of fs.readFileSync(path.join(process.cwd(), "CHANGELOG.md"), "utf8").split("\n")) {
    if (line.startsWith("#")) site = line === "### The site";
    if (line.startsWith("## ")) date = line.match(/^## \S+ \((\d{4}-\d{2}-\d{2})\)/)?.[1];
    // Newest release first, so the first date found stands.
    else if (date && !site && line.startsWith("- ")) for (const [, slug] of line.matchAll(/\*\*[^*]+\*\* `([a-z0-9-]+)`/g)) if (!out.has(slug)) out.set(slug, date);
  }
  return out;
}

/** `lastmod` only where the changelog says it: an item's last line, a category's newest item, a release for What's new. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const changed = changedOn();
  const added = new Map(RELEASES.flatMap((r) => r.added.map((slug) => [slug, r.date] as const)));
  // Lists of items change when one is added.
  const newest = (slugs: string[]) => slugs.map((s) => added.get(s)).reduce((a, b) => (b && (!a || b > a) ? b : a), undefined);
  const pages = visiblePages();
  // None until the kits are out; a draft never. A kit last changed when it was signed.
  const kits = KITS_LIVE ? signedKits() : [];
  const entries: [path: string, lastmod?: string][] = [
    ["/"],
    [TEMPLATES_HREF],
    ...templateGroups().map((g): [string] => [kindHref(g.id)]),
    ...(kits.length ? [[START_HREF] as [string]] : []),
    ...[...new Set(kits.map((k) => k.siteType))].map((t): [string] => [kitTypePath(t)]),
    ...kits.map((k): [string, string?] => [kitPath(k.id), signatureOf(k)?.signedAt]),
    ["/docs/gallery", newest(pages.map((p) => p.slug))],
    ["/docs/whats-new", RELEASES[0]?.date],
    ["/flows"],
    ["/wallpapers"],
    ["/sponsor"],
    ["/privacy"],
    ...pages.map((p): [string, string?] => [`/docs/${p.slug}`, isDoc(p) ? undefined : changed.get(p.slug)]),
    ...visibleGroupSlugs().map((g): [string, string?] => {
      const group = getGroup(g);
      return [`/docs/group/${g}`, newest([...(group?.pages ?? []), ...(group?.childGroups.flatMap((c) => c.pages) ?? [])].map((p) => p.slug))];
    }),
    ...(await listFlows()).map((f): [string] => [`/flows/${f.slug}`]),
  ];
  return entries.map(([p, lastModified]) => ({ url: `${SITE_URL}${p}`, ...(lastModified ? { lastModified } : {}) }));
}
