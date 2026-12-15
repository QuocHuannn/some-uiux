"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ActionSwap, type ActionSwapState } from "@/components/ui/some-uiux/action-swap/action-swap";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Action Swap";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const UserPlus = () => (
  <svg {...S}>
    <circle cx="6.5" cy="5.5" r="2.5" />
    <path d="M2 13.5a4.5 4.5 0 0 1 9 0M12.5 5v4M10.5 7h4" />
  </svg>
);
const UserCheck = () => (
  <svg {...S}>
    <circle cx="6.5" cy="5.5" r="2.5" />
    <path d="M2 13.5a4.5 4.5 0 0 1 9 0M10.5 7.25l1.5 1.5 2.75-3" />
  </svg>
);
const Plus = () => (
  <svg {...S}>
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const Check = () => (
  <svg {...S} strokeWidth={1.75}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const Send = () => (
  <svg {...S}>
    <path d="M14 2 7 9M14 2l-4.5 12L7 9 2 6.5z" />
  </svg>
);

const FOLLOW: ActionSwapState[] = [
  { id: "follow", label: "Follow", icon: <UserPlus /> },
  { id: "following", label: "Following", icon: <UserCheck />, tone: "secondary" },
];
const SAVE: ActionSwapState[] = [
  { id: "add", label: "Add to library", icon: <Plus />, tone: "secondary" },
  { id: "saved", label: "Saved to library", icon: <Check />, tone: "success", pendingLabel: "Saving" },
];
const INVITE: ActionSwapState[] = [
  { id: "send", label: "Send invite", icon: <Send /> },
  { id: "sent", label: "Sent", icon: <Check />, tone: "success", holdFor: 2200 },
];

const SIZES = [
  { value: "sm", label: "SM" },
  { value: "md", label: "MD" },
  { value: "lg", label: "LG" },
];
const NETWORK = [
  { value: "online", label: "Online" },
  { value: "offline", label: "Offline" },
];

export default function ActionSwapExample() {
  const [size, setSize] = useState<"sm" | "md" | "lg">("md");
  const [network, setNetwork] = useState("online");
  /** A request that takes a moment, and fails while the demo is offline. */
  const request = () => {
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    const fails = network === "offline";
    window.setTimeout(() => (fails ? reject(new Error("offline")) : resolve()), 900);
    return promise;
  };
  const rows = [
    { name: "Mara Lindqvist", meta: "Research lead, evaluation team", states: FOLLOW },
    { name: "Writing prompts that age well", meta: "Article · 8 min read", states: SAVE },
    { name: "Jonah Okafor", meta: "jonah@example.com", states: INVITE },
  ];
  return (
    <>
      <ul className="mx-auto grid w-full max-w-md divide-y divide-border p-4 sm:p-6">
        {rows.map((r) => (
          <li key={r.name} className="flex min-w-0 items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-medium">{r.name}</p>
              <p className="truncate text-[12.5px] text-muted-foreground">{r.meta}</p>
            </div>
            <ActionSwap states={r.states} size={size} onAction={request} />
          </li>
        ))}
      </ul>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Network">
            <SegmentedControl aria-label="Network" size="sm" value={network} onValueChange={setNetwork} options={NETWORK} />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl aria-label="Size" size="sm" value={size} onValueChange={(v) => setSize(v as "sm" | "md" | "lg")} options={SIZES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
