import type { Metadata } from "next";
import { everySection } from "@/components/docs/library/library-data";
import { LibraryWall } from "@/components/docs/library/library-wall";
import { KITS_LIVE } from "@/content/kits.generated";

export const metadata: Metadata = {
  title: "Library",
  description: "Every component, block, whole site and flow in one place, each with its picture. Filter by what it does, how it moves or its colour.",
  // The filters live in the query string: every filtered address is this page.
  alternates: { canonical: "/docs/gallery" },
};

/** Everything: what is new, then the best of each part. All names and filters are one step away. */
export default function LibraryPage() {
  return <LibraryWall sections={everySection()} kits={KITS_LIVE} />;
}
