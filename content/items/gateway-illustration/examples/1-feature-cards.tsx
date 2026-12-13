"use client";

import { GatewayIllustration } from "@/components/ui/some-uiux/gateway-illustration/gateway-illustration";

export const title = "Feature cards";
export const flush = true;

const CARDS = [
  {
    variant: "endpoint" as const,
    failover: true,
    title: "Load balanced",
    body: "Calls rotate across four providers; a failed call is retried on the next one before your user sees an error.",
  },
  {
    variant: "route" as const,
    failover: false,
    title: "Primary, then fallback",
    body: "Pick an order once. The gateway tries the primary first and moves on only when it fails.",
  },
];

export default function GatewayFeatureCards() {
  return (
    <div className="mx-auto grid w-full max-w-[760px] gap-4 px-4 py-8 sm:grid-cols-2">
      {CARDS.map((c) => (
        <article key={c.title} className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border bg-muted/40 px-3 py-5">
            <GatewayIllustration variant={c.variant} failover={c.failover} />
          </div>
          <div className="px-4 pt-3.5 pb-4">
            <h3 className="text-[14px] font-semibold text-foreground">{c.title}</h3>
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{c.body}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
