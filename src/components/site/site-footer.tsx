import { SITE_NAME } from "@/lib/site";
import { SiteFooterView } from "./site-footer-client";
import { groupCounts } from "./site-data";
import { siteFooterColumns } from "./site-links";

/** The site footer, the same on the homepage and every docs page, with this build's counts. */
export function SiteFooter() {
  return <SiteFooterView columns={siteFooterColumns(groupCounts())} copyright={`© 2026 ${SITE_NAME}`} />;
}
