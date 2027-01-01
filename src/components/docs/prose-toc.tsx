"use client";

import { DocsToc, useDocHeadings } from "@/components/ui/some-uiux/blocks/docs/docs-toc";

/**
 * What is on a prose page: its h2 / h3 headings, read from the rendered article. Beside the page from 1280px; below that
 * the same list opens from the bar above the page (DocsShell).
 */
export function ProseToc() {
  const items = useDocHeadings("article");
  return (
    <div className="site-doc-toc site-kit">
      <DocsToc items={items} noPill stickyClassName="top-[calc(var(--site-head)+18px)]" />
    </div>
  );
}
