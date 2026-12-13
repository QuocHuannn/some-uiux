"use client";

import { SecurityCheckpoint } from "@/components/ui/some-uiux/security-checkpoint/security-checkpoint";
import { GatewayIllustration } from "@/components/ui/some-uiux/gateway-illustration/gateway-illustration";

export const title = "Bento with a gateway";
export const flush = true;

function Key() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="5.5" cy="10.5" r="3" />
      <path d="m7.6 8.4 6-6M11.5 4.5l1.6 1.6M10 6l1.2 1.2" />
    </svg>
  );
}

export default function SecurityCheckpointBento() {
  return (
    <div className="mx-auto grid w-full max-w-[860px] gap-4 px-4 py-8 md:grid-cols-[1.35fr_1fr]">
      <article className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border bg-muted/40">
          <SecurityCheckpoint
            title="Secrets"
            subtitle="Key scanning"
            icon={<Key />}
            color="chart-3"
            lanes={["allow", "allow", "block", "allow", "block"]}
            message="API keys, tokens and card numbers are redacted from prompts and tool output before anything is logged."
          />
        </div>
        <div className="px-4 pt-3.5 pb-4">
          <h3 className="text-[14px] font-semibold text-foreground">Nothing sensitive leaves your workspace</h3>
          <p className="mt-1 text-[13px] leading-5 text-muted-foreground">Redaction runs on every call, in both directions, with a log of what was caught.</p>
        </div>
      </article>
      <article className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="grid min-h-[200px] place-items-center border-b border-border bg-muted/40 px-3 py-5">
          <GatewayIllustration variant="route" />
        </div>
        <div className="px-4 pt-3.5 pb-4">
          <h3 className="text-[14px] font-semibold text-foreground">Always a model to answer</h3>
          <p className="mt-1 text-[13px] leading-5 text-muted-foreground">When the primary is down, the call moves to the next provider.</p>
        </div>
      </article>
    </div>
  );
}
