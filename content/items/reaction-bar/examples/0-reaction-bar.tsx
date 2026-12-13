"use client";

import { useState } from "react";
import { ReactionBar, type Reaction } from "@/components/ui/some-uiux/reaction-bar/reaction-bar";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";

export const title = "Reaction Bar";

interface Msg {
  id: string;
  author: string;
  time: string;
  text: string;
  reactions: Reaction[];
  agent?: boolean;
}

const MESSAGES: Msg[] = [
  {
    id: "m1",
    author: "Maya Lindqvist",
    time: "09:12",
    text: "Eval run 418 finished overnight: retrieval recall is up from 0.81 to 0.87 on the support set, and p95 latency held at 1.9 s.",
    reactions: [
      { emoji: "🎉", count: 4, reacted: true, people: ["Theo", "Ana", "Kofi"] },
      { emoji: "🚀", count: 2, people: ["Theo", "Lena"] },
      { emoji: "👀", count: 1, people: ["Ana"] },
    ],
  },
  {
    id: "m2",
    author: "Triage agent",
    time: "09:14",
    agent: true,
    text: "I opened 3 tickets for the regressions in the billing set and assigned them to the owners of each prompt.",
    reactions: [
      { emoji: "👍", count: 6, people: ["Maya", "Theo", "Ana", "Kofi", "Lena", "Omar"] },
      { emoji: "🙏", count: 1, reacted: true },
    ],
  },
  {
    id: "m3",
    author: "Theo Brandt",
    time: "09:20",
    text: "Can someone review the new reranker prompt before we roll it to 10%?",
    reactions: [],
  },
];

export default function ReactionBarExample() {
  const [size, setSize] = useState<"sm" | "md">("md");
  const [msgs, setMsgs] = useState(MESSAGES);

  return (
    <>
      <div className="flex justify-center px-4 py-8">
        <ol className="flex w-full max-w-[560px] flex-col gap-5">
          {msgs.map((m) => (
            <li key={m.id} className="flex gap-3">
              <Avatar label={m.author} size="sm" initials={m.agent ? "TA" : undefined} hue={m.agent ? "var(--chart-2)" : undefined} decorative />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <p className="flex items-baseline gap-2 text-[13px]">
                  <span className="font-medium">{m.author}</span>
                  <time className="text-[11.5px] text-muted-foreground tabular-nums">{m.time}</time>
                </p>
                <p className="text-[14px] leading-[22px] text-foreground/90">{m.text}</p>
                <ReactionBar
                  size={size}
                  aria-label={`Reactions to ${m.author}`}
                  reactions={m.reactions}
                  onReactionsChange={(next) => setMsgs((all) => all.map((x) => (x.id === m.id ? { ...x, reactions: next } : x)))}
                />
              </div>
            </li>
          ))}
          <li className="flex gap-3 border-t pt-5">
            <Avatar label="Release bot" size="sm" initials="RB" hue="var(--chart-4)" decorative />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <p className="flex items-baseline gap-2 text-[13px]">
                <span className="font-medium">Release bot</span>
                <span className="text-[11.5px] text-muted-foreground">Archived thread · read-only</span>
              </p>
              <p className="text-[14px] leading-[22px] text-foreground/90">v2.14 is live in all regions.</p>
              <ReactionBar
                readOnly
                size={size}
                aria-label="Reactions to Release bot"
                reactions={[
                  { emoji: "🎉", count: 12, people: ["Maya", "Theo"] },
                  { emoji: "❤️", count: 3, people: ["Ana", "Kofi", "Lena"] },
                ]}
              />
            </div>
          </li>
        </ol>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={(v) => setSize(v as "sm" | "md")}
              options={[
                { value: "sm", label: "Small" },
                { value: "md", label: "Medium" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
