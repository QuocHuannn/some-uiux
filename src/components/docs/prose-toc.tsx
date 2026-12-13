"use client";

import { DocsToc, useDocHeadings } from "@/components/ui/some-uiux/blocks/docs/docs-toc";

/**
 * The right rail of a prose page: its h2 / h3 headings, read from the rendered article. Below the rail's breakpoint a
 * floating pill opens the same list; a page with three headings or fewer is short enough to scroll, so it has none
 * (the pill would only cover the text).
 */
export function ProseToc() {
  const items = useDocHeadings("article");
  return <DocsToc items={items} noPill={items.length <= 3} />;
}
