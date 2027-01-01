import type { ReactNode } from "react";
import { SiteFrame } from "@/components/site/site-frame";

/** The /sponsor page: the site header, the page, the site footer. */
export default function SponsorLayout({ children }: { children: ReactNode }) {
  return <SiteFrame mainClassName="overflow-x-clip">{children}</SiteFrame>;
}
