"use client";

import type { CSSProperties } from "react";
import { RefreshCw } from "lucide-react";
import { PaymentFlow } from "@/components/ui/some-uiux/payment-flow/payment-flow";

export const title = "Yearly renewal";

export default function YearlyRenewalExample() {
  return (
    <PaymentFlow
      className="mx-auto"
      title="Plan renewal"
      amount={129}
      fee={2.14}
      balance={40210}
      currency="GBP"
      locale="en-GB"
      authorizationMs={1120}
      nodes={{ customer: { label: "Subscriber", meta: "Saved card", icon: <RefreshCw /> }, merchant: { label: "Studio account", meta: "Payouts" } }}
      style={{ "--su-payment-accent": "var(--chart-3)" } as CSSProperties}
    />
  );
}
