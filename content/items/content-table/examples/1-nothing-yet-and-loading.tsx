"use client";

import { ContentTable } from "@/components/ui/some-uiux/blocks/content/content-table";
import { NOW, POSTS } from "../demo";

export const title = "Nothing yet and loading";

export default function ContentTableStates() {
  return (
    <div className="flex flex-col gap-6">
      <ContentTable posts={[]} now={NOW} onCreate={() => {}} aria-label="Posts, none yet" />
      <ContentTable posts={POSTS} now={NOW} loading aria-label="Posts, loading" />
    </div>
  );
}
