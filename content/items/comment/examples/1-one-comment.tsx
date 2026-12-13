"use client";

import { CommentItem, type CommentData } from "@/components/ui/some-uiux/comment/comment";

export const title = "One comment";

const ONE: CommentData = {
  id: "c1",
  author: { id: "ana", name: "Ana Reyes", role: "Design" },
  time: "Dec 9",
  body: "This table needs a sticky header on mobile. The totals row scrolls away on a phone, see [the audit notes](https://example.com/audit).",
};

export default function OneCommentExample() {
  return (
    <div className="w-full max-w-[560px] rounded-2xl border bg-card p-2">
      <CommentItem comment={ONE} me="leo" onReply={() => {}} />
    </div>
  );
}
