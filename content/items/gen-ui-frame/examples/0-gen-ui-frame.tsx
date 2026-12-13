"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { GenUiFrame, type GenUiAction } from "@/components/ui/some-uiux/gen-ui-frame/gen-ui-frame";

export const title = "Gen UI frame";
export const flush = true;

const SPEC = {
  type: "card",
  title: "Refund requests this week",
  description: "14 open, oldest from Monday. Review the batch, then decide.",
  children: [
    {
      type: "stack",
      direction: "row",
      children: [
        { type: "stat", label: "Open requests", value: "14", delta: "+3 since Monday", trend: "up" },
        { type: "stat", label: "Total to refund", value: "$1,284", delta: "-$96 vs last week", trend: "down" },
        { type: "stat", label: "Median wait", value: "9 h", trend: "flat" },
      ],
    },
    {
      type: "table",
      columns: [
        { key: "id", label: "Request" },
        { key: "item", label: "Item" },
        { key: "amount", label: "Amount", align: "end" },
      ],
      rows: [
        { id: "rf_1041", item: "Linen shirt, M", amount: "$68.00" },
        { id: "rf_1042", item: "Canvas tote", amount: "$24.50" },
        { id: "rf_1043", item: "Ceramic mug set", amount: "$42.00" },
        { id: "rf_1044", item: "Wool scarf", amount: "$55.00" },
      ],
    },
    {
      type: "chart",
      kind: "bar",
      label: "Refund requests per day",
      x: "day",
      series: [{ key: "requests", label: "Requests" }],
      data: [
        { day: "Mon", requests: 5 },
        { day: "Tue", requests: 3 },
        { day: "Wed", requests: 7 },
        { day: "Thu", requests: 2 },
        { day: "Fri", requests: 4 },
      ],
      height: 160,
    },
    { type: "select", name: "reason", label: "Reason to record", options: ["Damaged in transit", { value: "late", label: "Arrived late" }, "Not as described"], value: "late" },
    { type: "textarea", name: "note", label: "Note for the customer", placeholder: "Thanks for your patience. Your refund is on its way." },
    { type: "switch", name: "notify", label: "Email the customer", checked: true },
    {
      type: "stack",
      direction: "row",
      children: [
        { type: "button", label: "Approve all", action: "approve_batch", variant: "primary", payload: { batch: "week-47" } },
        { type: "button", label: "Review one by one", action: "open_queue", variant: "secondary" },
        { type: "button", label: "Reject", action: "reject_batch", variant: "destructive" },
      ],
    },
  ],
};
const TEXT = JSON.stringify(SPEC);

export default function Example() {
  const [shown, setShown] = useState(TEXT.length);
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const streaming = shown < TEXT.length;

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  const stream = useCallback(() => {
    stop();
    setMessage("");
    setShown(0);
    timer.current = setInterval(() => {
      setShown((n) => {
        const next = Math.min(TEXT.length, n + 28);
        if (next >= TEXT.length) stop();
        return next;
      });
    }, 45);
  }, []);
  useEffect(() => stop, []);

  const onAction = (a: GenUiAction) => setMessage(`onAction: ${a.action} ${JSON.stringify(a.payload ?? {})}, reason ${String(a.values.reason ?? "")}, notify ${String(a.values.notify ?? "")}`);

  return (
    <div className="p-4 @2xl:p-8">
      <div className="mx-auto flex max-w-[860px] flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate rounded-xl bg-muted px-3 py-2 text-[13px] text-foreground">Show me this week&apos;s refund requests</p>
          <Button variant="secondary" size="sm" disabled={streaming} onClick={stream}>
            Stream again
          </Button>
        </div>
        <GenUiFrame spec={TEXT.slice(0, shown)} streaming={streaming} onAction={onAction} />
        <p className="text-[13px] text-muted-foreground" role="status">
          {message || "Press Stream again to watch it build. Once it ends, change a field and press a button: the agent gets the action and every value."}
        </p>
      </div>
    </div>
  );
}
