import type { MetadataRoute } from "next";
import { visibleGroupSlugs, visiblePages } from "@/lib/docs";
import { SITE_URL } from "@/lib/site";
import { listFlows } from "./flows/_lib/data";

// Written once at build time (a static file in the export).
export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = [
    "/",
    "/docs/gallery",
    "/docs/whats-new",
    "/flows",
    "/wallpapers",
    "/sponsor",
    "/privacy",
    ...visiblePages().map((p) => `/docs/${p.slug}`),
    ...visibleGroupSlugs().map((g) => `/docs/group/${g}`),
    ...(await listFlows()).map((f) => `/flows/${f.slug}`),
  ];
  return paths.map((p) => ({ url: `${SITE_URL}${p}` }));
}
