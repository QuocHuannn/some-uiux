"use client";

import { MorphingText } from "@/components/ui/some-uiux/morphing-text/morphing-text";

export const title = "In a headline";

export default function InAHeadlineExample() {
  return (
    <div className="flex flex-col gap-3 py-6">
      <h3 className="text-[32px] leading-tight font-semibold tracking-tight sm:text-[40px]">
        One inbox for every{" "}
        <MorphingText texts={["question", "ticket", "refund", "review"]} align="start" className="text-primary" />
      </h3>
      <p className="max-w-[460px] text-[14px] leading-relaxed text-muted-foreground">
        The agent drafts an answer for each message and waits for a person to approve anything that changes an order.
      </p>
    </div>
  );
}
