"use client";

import { useRef, useState } from "react";
import { WebhookTester, type EndpointReply, type SignedTestEvent } from "@/components/ui/some-uiux/webhook-tester/webhook-tester";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your backend";

type Mode = "ok" | "error" | "silent";

const EVENTS = [
  { type: "invoice.finalized", payload: { id: "ev_91a", type: "invoice.finalized", data: { invoice: "INV-0412", total_cents: 18900, currency: "EUR" } } },
  { type: "payout.sent", payload: { id: "ev_91b", type: "payout.sent", data: { payout: "po_77", amount_cents: 532000, arrives: "2026-12-18" } } },
];

const LedgerMark = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
    <rect x="2.75" y="2.25" width="10.5" height="11.5" rx="2" />
    <path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3" />
  </svg>
);

/** Stands in for your server: it would POST `event.body` with `event.headers` and report what came back. */
function fakeServer(mode: Mode, event: SignedTestEvent, signal: AbortSignal): Promise<EndpointReply> {
  const { promise, resolve, reject } = Promise.withResolvers<EndpointReply>();
  const ms = mode === "silent" ? 1600 : 120 + event.body.length;
  const t = setTimeout(() => {
    if (mode === "silent") reject(new Error("Gave up after 1.6 s without a reply"));
    else if (mode === "error") resolve({ status: 500, ms, headers: { "content-type": "text/plain" }, body: "worker crashed: KeyError 'total_cents'" });
    else resolve({ status: 200, ms, headers: { "content-type": "application/json" }, body: JSON.stringify({ stored: event.id }) });
  }, ms);
  signal.addEventListener("abort", () => clearTimeout(t));
  return promise;
}

export default function YourBackendExample() {
  const [mode, setMode] = useState<Mode>("error");
  const modeRef = useRef(mode);
  const [last, setLast] = useState("Nothing sent yet");
  const send = (event: SignedTestEvent, signal: AbortSignal) => {
    setLast(`${event.eventType} · ledger-signature ${event.signature.slice(0, 18)}…`);
    return fakeServer(modeRef.current, event, signal);
  };
  return (
    <>
      <WebhookTester
        className="mx-auto"
        title="Billing webhooks"
        sender={{ name: "Ledgerline", mark: <LedgerMark /> }}
        defaultEndpoint="http://localhost:8787/hooks/ledger"
        events={EVENTS}
        secret="local-dev-secret-not-for-production"
        headerPrefix="ledger"
        defaultLog={[]}
        onSend={send}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Endpoint answers">
            <SegmentedControl
              size="sm"
              value={mode}
              aria-label="Endpoint answers"
              onValueChange={(v) => {
                modeRef.current = v as Mode;
                setMode(v as Mode);
              }}
              options={[
                { value: "ok", label: "200" },
                { value: "error", label: "500" },
                { value: "silent", label: "Nothing" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Last onSend">
            <span className="truncate font-mono text-xs text-muted-foreground">{last}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
