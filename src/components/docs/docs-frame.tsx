import type { ReactNode } from "react";
import { PAGES } from "@/content/index.generated";
import { visibleNav } from "@/lib/docs";
import { DocsShell, type DocsTree } from "./docs-shell";
import "./docs.css";

/** A docs page beside the tree of the docs. Only the docs: the library has its own page and its own menu. */
export function DocsFrame({ children }: { children: ReactNode }) {
  const docs = visibleNav().find((s) => s.id === "docs");
  const tree: DocsTree = (docs?.categories ?? []).map((c) => ({
    label: c.label,
    pages: c.pages.map((slug) => [slug, PAGES[slug].title, slug.startsWith("adapter-") ? 1 : 0]),
  }));
  return <DocsShell tree={tree}>{children}</DocsShell>;
}
