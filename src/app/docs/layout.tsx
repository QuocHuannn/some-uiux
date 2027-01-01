import type { ReactNode } from "react";
import { SiteFrame } from "@/components/site/site-frame";

/** Every /docs page: the site's frame. A page that wants the sidebar puts itself in a DocsFrame. */
export default function DocsLayout({ children }: { children: ReactNode }) {
  return <SiteFrame>{children}</SiteFrame>;
}
