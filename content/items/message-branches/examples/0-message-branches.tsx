"use client";

import { useState } from "react";
import { MessageBranches } from "@/components/ui/some-uiux/message-branches/message-branches";
import { MessageActions } from "@/components/ui/some-uiux/message-actions/message-actions";

export const title = "Message Branches";
export const flush = true;

/** A small conversation tree: each version of the question has its own replies. */
const TREE = [
  {
    ask: "Write a release note for the export fix.",
    replies: ["Fixed: exports with more than 10,000 rows no longer stop halfway. Large exports now run in the background and you get an email with the file when they finish."],
  },
  {
    ask: "Write a release note for the export fix, two sentences, for customers.",
    replies: [
      "Big exports work again. Files with more than 10,000 rows now finish in the background, and we email you when they are ready.",
      "Exports of any size now finish reliably. Anything over 10,000 rows is prepared in the background and arrives by email, so you can keep working while it runs.",
      "We fixed exports that stopped partway through. Large files are now built in the background and sent to your inbox when done.",
    ],
  },
];

export default function MessageBranchesExample() {
  const [ask, setAsk] = useState(TREE.length);
  const [reply, setReply] = useState<number[]>(TREE.map((t) => t.replies.length));
  const branch = TREE[ask - 1]!;
  const current = reply[ask - 1] ?? 1;
  const text = branch.replies[current - 1] ?? "";

  return (
    <div className="flex justify-center px-4 py-10">
      <div className="flex w-full max-w-[600px] flex-col gap-6 rounded-2xl border bg-card px-5 py-5">
        <MessageBranches
          align="end"
          noun="Message"
          value={ask}
          onValueChange={setAsk}
          branches={TREE.map((t) => (
            <div key={t.ask} className="ml-auto w-fit max-w-[85%] rounded-2xl bg-muted px-4 py-2.5 text-[14.5px] leading-6 text-foreground">
              {t.ask}
            </div>
          ))}
        />
        <MessageBranches
          key={ask}
          value={current}
          onValueChange={(v) => setReply((r) => r.map((x, i) => (i === ask - 1 ? v : x)))}
          branches={branch.replies.map((r) => (
            <p key={r} className="text-[14.5px] leading-6 text-foreground">
              {r}
            </p>
          ))}
          extra={<MessageActions text={text} readAloud={false} className="ml-1.5" />}
        />
      </div>
    </div>
  );
}
