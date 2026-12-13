"use client";

import { useState } from "react";
import { QuotaBanner, quotaLevel } from "@/components/ui/some-uiux/quota-banner/quota-banner";
import { ChatMessage } from "@/components/ui/some-uiux/chat-thread/chat-thread";
import { ChatComposer } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Quota Banner";
export const flush = true;

const LIMIT = 40;

export default function QuotaBannerExample() {
  const [used, setUsed] = useState(33);
  const [model, setModel] = useState<"Model L" | "Model S">("Model L");
  const [dismissedAt, setDismissedAt] = useState<number | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  const onSmall = model === "Model S";
  const level = onSmall ? "ok" : quotaLevel(used, LIMIT);
  const locked = level === "out";

  return (
    <div className="flex justify-center px-4 py-10">
      <div className="flex w-full max-w-[600px] flex-col gap-4 rounded-2xl border bg-card p-4">
        <ChatMessage role="user">Draft a reply to the customer about the late shipment.</ChatMessage>
        <ChatMessage role="assistant" bubble={false}>
          Here is a short, warm reply that owns the delay, gives the new delivery date and offers free shipping on the next order.
        </ChatMessage>
        {notes.map((n, i) => (
          <ChatMessage key={i} role="user">
            {n}
          </ChatMessage>
        ))}
        {!onSmall && !(level === "warn" && dismissedAt !== null && used < LIMIT) && (
          <QuotaBanner
            used={used}
            limit={LIMIT}
            unit="messages"
            plan="Free"
            resetsIn="in 3h 12m"
            onUpgrade={() => setUsed(0)}
            upgradeLabel={locked ? "Upgrade to Pro" : "Upgrade"}
            onFallback={() => setModel("Model S")}
            fallbackNote="Model S has 200 messages left today"
            onDismiss={() => setDismissedAt(used)}
          />
        )}
        {onSmall && <p className="px-1 text-[12.5px] text-muted-foreground">Now on Model S. Switch back when your allowance resets.</p>}
        <ChatComposer
          frame={false}
          footer={false}
          attachMenu={false}
          modeMenu={false}
          disabled={locked}
          placeholder={locked ? "You're out of messages on this model" : `Message ${model}…`}
          onSubmit={(m) => {
            setNotes((n) => [...n, m.text].slice(-3));
            if (!onSmall) setUsed((u) => Math.min(LIMIT, u + 1));
          }}
        />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" disabled={used >= LIMIT || onSmall} onClick={() => setUsed((u) => Math.min(LIMIT, u + 4))}>
            Use 4 messages
          </Button>
          <Button size="sm" variant="secondary" onClick={() => (setUsed(33), setModel("Model L"), setDismissedAt(null))}>
            Reset
          </Button>
          <span className="font-mono text-[12px] text-muted-foreground tabular-nums">{onSmall ? "Model S" : `${used} / ${LIMIT} used`}</span>
        </div>
      </ExamplePanel>
    </div>
  );
}
