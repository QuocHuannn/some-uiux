"use client";

import { Button } from "@/components/ui/some-uiux/button";
import { ToastProvider, useToast } from "@/components/ui/some-uiux/toast";

export const title = "Toast";
export const flush = true;

function ToastButtons() {
  const toast = useToast();
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10">
      <div className="text-xs text-muted-foreground">Bottom right, pauses on hover</div>
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <Button variant="secondary" onClick={() => toast({ title: "Run finished", description: "support-agent · 14 steps, 38 s", tone: "success" })}>
          Success
        </Button>
        <Button
          variant="secondary"
          onClick={() => toast({ title: "Approval needed", description: "refund-agent wants to refund $184.00", tone: "warning", action: { label: "Review", onClick: () => undefined } })}
        >
          Needs you
        </Button>
        <Button variant="secondary" onClick={() => toast({ title: "Run failed", description: "The tool call timed out after 30 s.", tone: "danger" })}>
          Failure
        </Button>
      </div>
    </div>
  );
}

export default function ToastExample() {
  return (
    <ToastProvider>
      <ToastButtons />
    </ToastProvider>
  );
}
