"use client";

import { ContentTable } from "@/components/ui/some-uiux/blocks/content/content-table";
import { NOW, POSTS } from "../demo";

export const title = "On a phone";

export default function ContentTablePhone() {
  return (
    <div className="mx-auto w-full max-w-[390px]">
      <ContentTable posts={POSTS} now={NOW} onOpen={() => {}} onCreate={() => {}} aria-label="Posts on a phone" />
    </div>
  );
}
