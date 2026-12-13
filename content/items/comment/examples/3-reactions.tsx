"use client";

import { useState } from "react";
import { CommentItem, toggleReaction, type CommentData } from "@/components/ui/some-uiux/comment/comment";

export const title = "Reactions";

const INITIAL: CommentData = {
  id: "c1",
  author: { id: "ana", name: "Ana Reyes", role: "Design" },
  time: "10:24",
  body: "The new onboarding flow is live for 10% of sign-ups. First numbers look good.",
  reactions: [
    { emoji: "🎉", count: 3, mine: true },
    { emoji: "👀", count: 1 },
  ],
};

export default function ReactionsExample() {
  const [comment, setComment] = useState(INITIAL);
  return (
    <div className="w-full max-w-[560px] rounded-2xl border bg-card p-2">
      <CommentItem comment={comment} me="leo" onReact={(emoji) => setComment((c) => ({ ...c, reactions: toggleReaction(c.reactions, emoji) }))} />
    </div>
  );
}
