"use client";

import { useState } from "react";
import { CommentComposer, CommentItem, type CommentAuthor, type CommentData } from "@/components/ui/some-uiux/comment/comment";

export const title = "Composer with @mentions";

const PEOPLE: CommentAuthor[] = [
  { id: "ana", name: "Ana Reyes", note: "Design" },
  { id: "leo", name: "Leo Park", note: "Growth" },
  { id: "mira", name: "Mira Holt", note: "Legal" },
  { id: "agent", name: "Release agent", kind: "agent", role: "Checks" },
];

export default function ComposerMentionsExample() {
  const [comments, setComments] = useState<CommentData[]>([]);
  return (
    <div className="flex w-full max-w-[560px] flex-col gap-2 rounded-2xl border bg-card p-3">
      {comments.map((c) => (
        <CommentItem key={c.id} comment={c} me="leo" people={PEOPLE} onDelete={() => setComments((cs) => cs.filter((x) => x.id !== c.id))} />
      ))}
      <CommentComposer
        people={PEOPLE}
        placeholder="Write a comment, @ to mention"
        onSubmit={async (body) => {
          await new Promise((r) => setTimeout(r, 400));
          setComments((cs) => [...cs, { id: `c${cs.length + 1}`, author: PEOPLE[1], time: "Just now", body }]);
        }}
      />
    </div>
  );
}
