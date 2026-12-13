import type { Metadata } from "next";
import { NotFoundPage } from "@/components/site/not-found-view";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

/**
 * Any missing path: in a static export this is the 404.html the host serves, for docs paths too. Next sends it with
 * every page's data, so it carries no server data (the footer and menus fill in from the search index).
 */
export default function NotFound() {
  return <NotFoundPage />;
}
