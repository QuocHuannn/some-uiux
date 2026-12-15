"use client";

import { useState, type ReactNode } from "react";
import { Archive, Ellipsis, Flag, Pin, Share2, Tag } from "lucide-react";
import { GlassMenu } from "@/components/ui/some-uiux/glass-menu/glass-menu";

export const title = "Edge cases";
export const flush = true;

function Stage({ title, note, children, image }: { title: string; note: string; children: ReactNode; image?: string }) {
  return (
    <section className="grid gap-2">
      <div>
        <h3 className="text-[13px] font-semibold">{title}</h3>
        <p className="text-[12.5px] text-muted-foreground">{note}</p>
      </div>
      <div className="relative isolate h-[29rem] overflow-hidden rounded-[18px] shadow-[0_0_0_1px_var(--border)]">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10"
            style={{ background: "radial-gradient(50% 60% at 20% 30%, var(--chart-2), transparent 70%), radial-gradient(45% 55% at 85% 75%, var(--chart-4), transparent 70%), var(--muted)" }}
          />
        )}
        {children}
      </div>
    </section>
  );
}

const LABELS = ["Inbox triage", "Billing questions", "Enterprise onboarding", "Refund requests over the monthly limit", "Partner escalations", "Bug reports", "Feature requests", "Security disclosures", "Churn interviews", "Weekly digest"];

export default function GlassMenuEdgeCases() {
  const [pinned, setPinned] = useState(false);
  const [flagged, setFlagged] = useState(true);
  const [queue, setQueue] = useState("Inbox triage");

  return (
    <div className="mx-auto grid w-full max-w-[640px] gap-8 px-3 py-8 sm:px-6">
      <Stage title="Icon trigger, end aligned, checkable rows" note="The panel grows leftward from the trigger. Checkable rows keep the menu open; a disabled row is skipped by the keyboard." image="/demo/workspace/market-stalls.webp">
        <div className="absolute top-3 right-3">
          <GlassMenu
            label="Conversation actions"
            triggerLabel="More actions"
            chevron={false}
            align="end"
            width={240}
            onSelect={(id) => {
              if (id === "pin") setPinned((v) => !v);
              if (id === "flag") setFlagged((v) => !v);
            }}
            sections={[
              {
                id: "state",
                items: [
                  { id: "pin", label: "Pin to top", icon: <Pin />, checked: pinned, keepOpen: true },
                  { id: "flag", label: "Flag for review", icon: <Flag />, checked: flagged, keepOpen: true },
                ],
              },
              {
                id: "move",
                items: [
                  { id: "share", label: "Share transcript", icon: <Share2 />, shortcut: "⌘⇧S" },
                  { id: "label", label: "Add label", icon: <Tag />, disabled: true },
                  { id: "archive", label: "Archive", icon: <Archive />, shortcut: "E" },
                ],
              },
            ]}
          >
            <Ellipsis aria-hidden="true" />
          </GlassMenu>
        </div>
      </Stage>
      <Stage title="Long labels and many rows" note="Long rows are cut with an ellipsis, a ten-row submenu sets the panel's height, and typeahead finds rows by their first letters.">
        <div className="absolute top-3 left-3 max-w-[calc(100%-1.5rem)]">
          <GlassMenu
            label="Routing"
            width={300}
            onSelect={(id, item) => id.startsWith("q-") && setQueue(item.label)}
            sections={[
              {
                id: "route",
                label: "Routing",
                items: [
                  { id: "queue", label: "Send to queue", items: LABELS.map((l) => ({ id: `q-${l}`, label: l, checked: l === queue })) },
                  { id: "assign", label: "Assign to the agent with the fewest open conversations this week" },
                  { id: "snooze", label: "Snooze until the customer replies", shortcut: "H" },
                ],
              },
            ]}
          >
            Queue: {queue}
          </GlassMenu>
        </div>
      </Stage>
    </div>
  );
}
