"use client";

import { BlogGrid } from "@/components/ui/some-uiux/blocks/content/blog-grid";
import { POSTS } from "../data";

export const title = "Blog Grid";
export const flush = true;

export default function BlogGridExample() {
  return (
    <div className="px-8 pt-10 pb-10">
      <BlogGrid title="Blog" description="Notes from the Relaybox team on building with agents." posts={POSTS} pageSize={3} onSelect={() => {}} />
      <p className="mt-6 font-mono text-[11px] text-muted-foreground">Filter by tag, then Load more</p>
    </div>
  );
}
