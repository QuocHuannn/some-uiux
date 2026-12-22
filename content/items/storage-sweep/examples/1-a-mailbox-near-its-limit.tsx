"use client";

import { useState } from "react";
import { StorageSweep, type StorageItem } from "@/components/ui/some-uiux/storage-sweep/storage-sweep";

export const title = "A mailbox near its limit";

const START: StorageItem[] = [
  { id: "attachments", label: "Attachments", detail: "Contracts, scans, drawings", size: 6.84, color: "var(--foreground)" },
  { id: "messages", label: "Messages", size: 3.12, color: "color-mix(in oklab, var(--foreground) 48%, var(--card))" },
  { id: "bin", label: "Deleted mail", detail: "Goes by itself after 30 days", size: 3.46, clearable: true, color: "var(--chart-5)" },
  { id: "spam", label: "Spam", size: 0.71, clearable: true, color: "var(--chart-4)" },
];

export default function MailboxExample() {
  const [items, setItems] = useState(START);
  return (
    <div className="mx-auto w-full max-w-[460px] py-4">
      <StorageSweep
        title="orders@lindqvist-joinery.example"
        items={items}
        capacity={15}
        format={(n) => (n < 1 ? `${Math.round(n * 1000)} MB` : `${n.toFixed(1)} GB`)}
        defaultSelected={["spam"]}
        onClear={async (ids) => {
          await new Promise((r) => setTimeout(r, 700));
          setItems((all) => all.map((i) => (ids.includes(i.id) ? { ...i, size: 0 } : i)));
        }}
      />
    </div>
  );
}
