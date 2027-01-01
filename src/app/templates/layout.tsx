import type { ReactNode } from "react";
import { SiteFrame } from "@/components/site/site-frame";

/** The /templates pages: the site header, the page, the site footer. */
export default function TemplatesLayout({ children }: { children: ReactNode }) {
  return <SiteFrame>{children}</SiteFrame>;
}
