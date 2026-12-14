import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Written once at build time (a static file in the export).
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/api/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
