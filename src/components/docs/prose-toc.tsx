"use client";

import { DocsToc, useDocHeadings } from "@/components/ui/some-uiux/blocks/docs/docs-toc";

/**
 * What is on a prose page: its h2 / h3 headings, read from the rendered article. Beside the page from 1280px; below that a
 * button at the foot of the screen opens the same list. A page with three headings or fewer is short enough to scroll, so
 * it has no button (it would only cover the text).
 */
export function ProseToc() {
  const items = useDocHeadings("article");
  return (
    <div className="site-doc-toc site-kit">
      <DocsToc items={items} noPill={items.length <= 3} stickyClassName="top-[calc(var(--site-head)+18px)]" />
    </div>
  );
}
