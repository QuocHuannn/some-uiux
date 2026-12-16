"use client";

import { useState } from "react";
import { ZoomIntoUi, type ZoomLevel } from "@/components/ui/some-uiux/zoom-into-ui/zoom-into-ui";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own screen";

const LEVELS: ZoomLevel[] = [
  {
    id: "desk",
    target: "screen",
    title: "Every request in one queue",
    body: "Mail, chat and the contact form land in the same list.",
  },
  {
    id: "ticket",
    target: "ticket",
    title: "The context comes with it",
    body: "Order, plan and the last three conversations sit beside the message.",
  },
  {
    id: "draft",
    target: "draft",
    title: "A reply that is nearly done",
    body: "The draft quotes the right policy; you only check it and send.",
  },
];

const QUEUE: [string, string, string][] = [
  ["Parcel stuck in Utrecht", "Mail", "4m"],
  ["Change billing address", "Chat", "12m"],
  ["Refund for duplicate order", "Form", "31m"],
  ["Gift card not applied", "Mail", "1h"],
  ["Size swap for boots", "Chat", "2h"],
];

/** A support desk drawn at 720 × 450; the two framed parts carry data-zone. */
function DeskScreen() {
  return (
    <div className="flex size-full overflow-hidden rounded-xl border bg-background text-[12px] shadow-lg">
      <div className="w-[230px] flex-none border-r p-3">
        <p className="mb-2 text-[13px] font-semibold">Queue</p>
        {QUEUE.map(([t, ch, age], i) => (
          <div key={t} className={`mb-1 rounded-md px-2 py-1.5 ${i === 2 ? "bg-muted" : ""}`}>
            <p className="truncate font-medium">{t}</p>
            <p className="text-[11px] text-muted-foreground">
              {ch} · {age}
            </p>
          </div>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        <div data-zone="ticket" className="rounded-lg border p-3">
          <p className="font-semibold">Refund for duplicate order</p>
          <p className="mt-1 text-muted-foreground">I was charged twice for order 50-1182 this morning, can you refund one of them?</p>
          <div className="mt-2 grid grid-cols-3 gap-2 text-[11px]">
            {[
              ["Order", "50-1182"],
              ["Plan", "Member"],
              ["Past chats", "3"],
            ].map(([k, v]) => (
              <div key={k} className="rounded-md bg-muted/60 px-2 py-1">
                <p className="text-muted-foreground">{k}</p>
                <p className="font-medium">{v}</p>
              </div>
            ))}
          </div>
        </div>
        <div data-zone="draft" className="flex-1 rounded-lg border border-dashed p-3">
          <p className="text-[11px] font-medium text-muted-foreground">Draft reply</p>
          <p className="mt-1">Hi Noor, you were right: the payment went through twice. I have refunded the second charge; it shows on your card in 3 to 5 days.</p>
          <div className="mt-3 flex gap-2">
            <span className="rounded-md bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-foreground">Send</span>
            <span className="rounded-md border px-2.5 py-1 text-[11px]">Edit</span>
          </div>
        </div>
        <div className="mt-auto flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
          {["Refund policy", "Card timings", "Duplicate charge"].map((t) => (
            <span key={t} className="rounded-full border px-2 py-0.5">
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ZoomIntoUiOwnScreenExample() {
  const [at, setAt] = useState(0);
  return (
    <>
      <ZoomIntoUi className="mx-auto max-w-3xl" label="Support desk tour" levels={LEVELS} screen={<DeskScreen />} screenSize={[720, 450]} onLevelChange={setAt} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="onLevelChange">
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {at} ({LEVELS[at]?.id})
            </span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
