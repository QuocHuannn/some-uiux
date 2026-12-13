"use client";

import { Subscriptions, type Subscription } from "@/components/ui/some-uiux/blocks/expense/subscriptions";

export const title = "Subscriptions";

const SUBSCRIPTIONS: Subscription[] = [
  { id: "quietroom", name: "Quietroom Focus", category: "office", amount: 11.99, cadence: "monthly", next: "2026-12-19", account: "Card 4821", history: [11.99, 11.99, 11.99, 11.99, 11.99, 11.99], lastUsed: "2026-10-18" },
  { id: "tallyform", name: "Tallyform", category: "software", amount: 8.8, cadence: "monthly", next: "2026-12-21", account: "Card 1009", isNew: true },
  { id: "fieldline", name: "Fieldline Mobile", category: "utilities", amount: 45, cadence: "monthly", next: "2026-12-22", account: "Bank 7730", history: [45, 45, 45, 45, 45, 45], lastUsed: "2026-12-17" },
  { id: "northline", name: "Northline Pass", category: "transport", amount: 64, cadence: "monthly", next: "2027-01-01", account: "Card 4821", history: [64, 64, 64, 64, 64, 64], lastUsed: "2026-12-16" },
  { id: "lumen", name: "Lumen Notes", category: "software", amount: 12, cadence: "monthly", next: "2027-01-02", account: "Card 1009", isNew: true },
  { id: "pinewire", name: "Pinewire Cloud", category: "software", amount: 23.2, cadence: "monthly", next: "2027-01-03", account: "Card 1009", history: [19, 19, 19, 19, 19, 23.2], lastUsed: "2026-12-18" },
  { id: "inkbook", name: "Inkbook Team", category: "software", amount: 122.19, cadence: "monthly", next: "2027-01-08", account: "Card 1009", history: [122.19, 122.19, 122.19, 122.19, 122.19, 122.19], lastUsed: "2026-12-17" },
  { id: "brightdesk", name: "Brightdesk Design", category: "software", amount: 180, cadence: "yearly", next: "2027-01-14", account: "Card 1009", history: [180, 180], lastUsed: "2026-12-15" },
];

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <Subscriptions subscriptions={SUBSCRIPTIONS} today="2026-12-18" defaultReminders={["brightdesk"]} onKeep={() => undefined} onCancel={() => undefined} />
    </div>
  );
}
