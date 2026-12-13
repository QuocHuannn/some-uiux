"use client";

import { MessageActions } from "@/components/ui/some-uiux/message-actions/message-actions";

export const title = "Message Actions";
export const flush = true;

const TEXT =
  "Your trial ends on November 20. To keep your runs and dashboards, pick a plan under Settings, Billing before then. Nothing is deleted on the day: you get 14 more days to decide.";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function MessageActionsExample() {
  return (
    <div className="flex justify-center px-4 py-12">
      <div className="w-full max-w-[546px] rounded-2xl border bg-card px-4 pt-4 pb-3">
        <p className="text-[15px] leading-6 text-foreground">{TEXT}</p>
        <MessageActions text={TEXT} onRegenerate={() => wait(1200)} className="mt-4 -ml-1" />
      </div>
    </div>
  );
}
