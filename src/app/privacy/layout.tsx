import type { ReactNode } from "react";
import { SiteFrame } from "@/components/site/site-frame";

/** The /privacy page: the site header, the page, the site footer. */
export default function PrivacyLayout({ children }: { children: ReactNode }) {
  return <SiteFrame mainClassName="overflow-x-clip">{children}</SiteFrame>;
}
