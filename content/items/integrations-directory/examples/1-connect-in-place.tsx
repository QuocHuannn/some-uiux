"use client";

import { useRef } from "react";
import { IntegrationsDirectory, type Integration, type IntegrationConnectContext } from "@/components/ui/some-uiux/integrations-directory/integrations-directory";

export const title = "Connect in place";

const TOOLS: Integration[] = [
  { id: "quillnote", name: "Quillnote", category: "Docs", tint: "var(--chart-1)", description: "Let the assistant search meeting notes and team wikis.", permissions: ["Read pages you can see", "Search titles and text"] },
  { id: "tallybook", name: "Tallybook", category: "Finance", tint: "var(--chart-4)", description: "Answer questions about invoices and spend.", permissions: ["Read invoices and bills", "Read vendor names"], connected: true, account: "harbour-bakery", lastSync: "2026-12-04T09:20:00Z" },
  { id: "shiftboard", name: "Shiftboard", category: "Operations", tint: "var(--chart-3)", description: "Check who is on shift and swap requests waiting.", permissions: ["Read rotas", "Read swap requests"] },
  { id: "parcelpost", name: "Parcelpost", category: "Operations", tint: "var(--chart-5)", description: "Look up where an order is and when it lands.", permissions: ["Read shipments", "Read tracking events"] },
];

/** Demo "now", so the sync times stay put. */
const NOW = Date.parse("2026-12-04T10:00:00Z");

const SIZES: Record<string, number> = { quillnote: 1840, shiftboard: 312, parcelpost: 7605 };

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

export default function ConnectInPlaceExample() {
  // Shiftboard needs an admin the first time, to show the failure and Try again.
  const tries = useRef<Record<string, number>>({});

  // A stand-in for your sign-in popup and first sync. Nothing is sent.
  const connect = async (i: Integration, { signal, report }: IntegrationConnectContext) => {
    await wait(700, signal);
    report({ step: "authorizing" });
    await wait(1100, signal);
    tries.current[i.id] = (tries.current[i.id] ?? 0) + 1;
    if (i.id === "shiftboard" && tries.current[i.id] === 1) throw new Error("A workspace admin has to approve this app first.");
    const total = SIZES[i.id] ?? 500;
    for (let k = 1; k <= 12; k++) {
      await wait(160, signal);
      report({ step: "syncing", synced: Math.round((total * k) / 12), total });
    }
    return { account: "harbour-bakery", synced: total };
  };

  return (
    <IntegrationsDirectory
      title="What the assistant can read"
      description="Pick what it may read. Each app signs in and syncs right here."
      integrations={TOOLS}
      onConnect={connect}
      onDisconnect={() => wait(400, new AbortController().signal)}
      progress
      now={NOW}
    />
  );
}
