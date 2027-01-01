import type { ReactNode } from "react";
import "../../../tailwind-full.css";

/** A kit's screens are items: they need every class, as the preview frames do. */
export default function KitFrameLayout({ children }: { children: ReactNode }) {
  return children;
}
