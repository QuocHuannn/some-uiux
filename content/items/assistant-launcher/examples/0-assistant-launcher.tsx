"use client";

import { useState } from "react";
import { AssistantLauncher } from "@/components/ui/some-uiux/assistant-launcher/assistant-launcher";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Assistant Launcher";
export const flush = true;

const PROMPTS = ["How do I change my plan?", "Why was my card declined?", "Can I export my invoices?"];

export default function Example() {
  const [open, setOpen] = useState(true);
  const [unread, setUnread] = useState(0);
  const [teaser, setTeaser] = useState(false);
  const [said, setSaid] = useState("");
  return (
    <>
      <div className="relative h-[36rem] overflow-hidden bg-[color-mix(in_srgb,var(--muted)_45%,var(--background))]">
        {/* A page behind the launcher. */}
        <div aria-hidden="true" className="mx-auto max-w-3xl px-6 pt-8 sm:px-10">
          <div className="h-3 w-24 rounded-full bg-foreground/10" />
          <div className="mt-6 h-6 w-2/3 rounded-md bg-foreground/12" />
          <div className="mt-3 h-3 w-5/6 rounded-full bg-foreground/8" />
          <div className="mt-2 h-3 w-3/5 rounded-full bg-foreground/8" />
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-28 rounded-xl border bg-card" />
            ))}
          </div>
        </div>
        <p aria-live="polite" className="absolute top-3 left-4 text-[12.5px] text-muted-foreground">
          {said}
        </p>
        <AssistantLauncher
          contained
          name="Help desk"
          status="online"
          replyTime="Replies in about a minute"
          greeting="Hi! I can answer questions about billing, plans and invoices, or hand you to a person."
          prompts={PROMPTS}
          onPick={(p) => setSaid(`Asked: ${p}`)}
          onStart={(m) => setSaid(`Sent: ${m}`)}
          unread={unread}
          teaser={teaser ? "Your invoice for March is ready. Questions about it?" : undefined}
          onDismissTeaser={() => setTeaser(false)}
          open={open}
          onOpenChange={(o) => {
            setOpen(o);
            if (o) {
              setUnread(0);
              setTeaser(false);
            }
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Panel">
            <SegmentedControl
              size="sm"
              aria-label="Panel"
              value={open ? "open" : "closed"}
              onValueChange={(v) => {
                setOpen(v === "open");
                if (v === "closed") {
                  setUnread(2);
                  setTeaser(true);
                } else {
                  setUnread(0);
                  setTeaser(false);
                }
              }}
              options={[
                { value: "open", label: "Open" },
                { value: "closed", label: "Closed with a nudge" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
