import type { ReactNode } from "react";
import "../tailwind-full.css";

/** A frame can show any item, so it has every class; the site's own pages have only theirs. */
export default function PreviewLayout({ children }: { children: ReactNode }) {
  return children;
}
