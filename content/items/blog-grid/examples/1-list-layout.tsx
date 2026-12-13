"use client";

import { BlogGrid } from "@/components/ui/some-uiux/blocks/content/blog-grid";
import { POSTS } from "../data";

export const title = "List layout";
export const flush = true;

export default function BlogGridListExample() {
  return (
    <div className="px-8 pt-8 pb-8">
      <BlogGrid layout="list" filter={false} posts={POSTS.slice(1)} pageSize={4} onSelect={() => {}} />
    </div>
  );
}
