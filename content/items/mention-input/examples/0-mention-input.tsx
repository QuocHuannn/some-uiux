"use client";

import { useState } from "react";
import { MentionInput, findMentions, type Mention, type MentionOption } from "@/components/ui/some-uiux/mention-input/mention-input";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Mention Input";

const PEOPLE: MentionOption[] = [
  { value: "u1", label: "Noor Haddad", description: "Design lead" },
  { value: "u2", label: "Lena Park", description: "Research" },
  { value: "u3", label: "Omar Reyes", description: "Finance" },
  { value: "u4", label: "Ines Moreau", description: "Support" },
  { value: "u5", label: "Kai Tanaka", description: "Engineering" },
  { value: "u6", label: "Research agent", description: "Agent · runs weekly" },
];
const CHANNELS: MentionOption[] = [
  { value: "c1", label: "launch", description: "42 members" },
  { value: "c2", label: "finance-weekly", description: "9 members" },
  { value: "c3", label: "support-escalations", description: "17 members" },
];

const START = "Draft is ready for review. @Lena Park can you check the numbers before we post in #launch?";

export default function MentionInputExample() {
  const [mentions, setMentions] = useState<Mention[]>(() =>
    findMentions(START, [...PEOPLE.map((p) => ({ char: "@", value: p.value, label: p.label })), ...CHANNELS.map((c) => ({ char: "#", value: c.value, label: c.label }))]),
  );
  const [text, setText] = useState(START);
  const [sent, setSent] = useState<string | null>(null);

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-2 px-[18px] pt-[17px] pb-5">
      <label htmlFor="mention-comment" className="text-[13px] font-medium">
        Comment
      </label>
      <MentionInput
        id="mention-comment"
        value={text}
        onValueChange={(t, m) => {
          setText(t);
          setMentions(m);
        }}
        triggers={[
          { char: "@", options: PEOPLE, label: "People", emptyText: "No one by that name" },
          { char: "#", options: CHANNELS, label: "Channels", shape: "square", emptyText: "No channel by that name" },
        ]}
        placeholder="Write a comment. Type @ for people, # for channels."
        aria-describedby="mention-hint"
      />
      <div className="flex items-center justify-between gap-3">
        <p id="mention-hint" className="min-w-0 text-xs text-muted-foreground">
          {mentions.length ? `Mentions: ${mentions.map((m) => m.char + m.label).join(", ")}` : "Type @ or # to mention. Backspace removes a mention whole."}
        </p>
        <Button
          size="sm"
          disabled={!text.trim()}
          onClick={() => {
            setSent(text);
            setText("");
            setMentions([]);
          }}
        >
          Comment
        </Button>
      </div>
      <p aria-live="polite" className="truncate text-xs text-muted-foreground">
        {sent ? `Posted: ${sent}` : ""}
      </p>
    </div>
  );
}
