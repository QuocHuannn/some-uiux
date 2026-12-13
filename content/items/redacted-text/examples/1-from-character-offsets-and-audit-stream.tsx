"use client";

import { useState } from "react";
import { RedactedText, type RedactionEvent, type RedactionRange } from "@/components/ui/some-uiux/redacted-text/redacted-text";

export const title = "From character offsets and audit stream";

const TEXT = "Verified caller Tomas Lindqvist via callback to +46 8 501 2409 and updated billing email to tomas.lindqvist@nordic-freight.example for account token sk_live_98f2a41c.";
const at = (s: string) => TEXT.indexOf(s);
const span = (s: string, kind: string): RedactionRange => ({ start: at(s), end: at(s) + s.length, kind });
const RANGES: RedactionRange[] = [span("Tomas Lindqvist", "name"), span("+46 8 501 2409", "phone"), span("tomas.lindqvist@nordic-freight.example", "email"), span("sk_live_98f2a41c", "token")];

export default function OffsetsExample() {
  const [log, setLog] = useState<RedactionEvent[]>([]);
  return (
    <div className="mx-auto w-full max-w-[544px] py-6">
      <RedactedText title="Call verification note" subtitle="Compliance classifier" text={TEXT} redactions={RANGES} tone="tinted" allowCopy showAudit={false} onReveal={(e) => setLog((l) => [e, ...l].slice(0, 4))} />
      <div role="log" aria-label="Audit stream" className="mt-10 min-h-[54px] rounded-[10px] bg-[color-mix(in_srgb,var(--foreground)_5%,var(--card))] px-3.5 py-2.5 font-mono text-[12px] leading-5 text-muted-foreground">
        {log.length === 0
          ? "Audit stream idle. Reveal a span or press Copy text to inspect logged events."
          : log.map((e) => (
              <div key={e.timestamp + e.action + (e.item?.id ?? e.kind ?? "")}>
                {new Date(e.timestamp).toLocaleTimeString("en-GB")} {e.action}
                {e.item ? ` ${e.item.kind}` : e.kind ? ` ${e.kind}` : ""} · {e.hiddenCount}/{e.totalCount} hidden
              </div>
            ))}
      </div>
    </div>
  );
}
