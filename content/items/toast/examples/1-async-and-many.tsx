"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ToastProvider, useToast, type ToastPosition } from "@/components/ui/some-uiux/toast";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Loading, updates and many at once";
export const flush = true;

const FLOOD = ["Indexed handbook.pdf", "Indexed pricing.md", "Indexed changelog.md", "Indexed onboarding-checklist-for-new-support-agents.docx", "Indexed refunds.md", "Indexed api-reference.md", "Indexed glossary.md", "Indexed faq.md"];

function Buttons({ outcome }: { outcome: string }) {
  const toast = useToast();
  const n = useRef(0);
  const deploy = () => {
    const id = toast({ tone: "loading", title: "Deploying support-agent", description: "Building the new prompt version" });
    window.setTimeout(() => toast.update(id, { description: "Running 42 evaluation cases" }), 1200);
    window.setTimeout(
      () =>
        outcome === "fail"
          ? toast.update(id, { tone: "danger", title: "Deploy failed", description: "3 of 42 cases regressed; nothing was shipped.", action: { label: "Open report", onClick: () => undefined } })
          : toast.update(id, { tone: "success", title: "Deployed v14", description: "42 of 42 cases passed", action: { label: "View", onClick: () => undefined } }),
      2600,
    );
  };
  const archive = () => {
    n.current += 1;
    toast({
      tone: "neutral",
      title: n.current > 1 ? `${n.current} conversations archived` : "Conversation archived",
      // One id for every archive in a row: the toast counts up instead of stacking copies.
      id: "archive",
      action: { label: "Undo", onClick: () => (n.current = 0) },
      duration: 6000,
    });
  };
  const flood = () => FLOOD.forEach((title, i) => window.setTimeout(() => toast({ tone: i % 4 === 3 ? "warning" : "success", title, description: i % 4 === 3 ? "Two pages had no text layer" : undefined }), i * 90));
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10">
      <div className="max-w-sm text-center text-xs text-muted-foreground">Hover or focus the stack to pause every timer. Alt+T jumps into it, Escape closes the focused toast.</div>
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <Button variant="secondary" onClick={deploy}>
          Deploy
        </Button>
        <Button variant="secondary" onClick={archive}>
          Archive
        </Button>
        <Button variant="secondary" onClick={flood}>
          Index 8 files
        </Button>
        <Button variant="ghost" onClick={() => toast.dismiss()}>
          Dismiss all
        </Button>
      </div>
    </div>
  );
}

export default function AsyncToastExample() {
  const [outcome, setOutcome] = useState("ok");
  const [position, setPosition] = useState<ToastPosition>("bottom-right");
  return (
    <ToastProvider position={position} limit={5}>
      <Buttons outcome={outcome} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Deploy">
            <SegmentedControl
              aria-label="Deploy"
              size="sm"
              value={outcome}
              onValueChange={setOutcome}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "fail", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Position">
            <SegmentedControl
              aria-label="Position"
              size="sm"
              value={position}
              onValueChange={(v) => setPosition(v as ToastPosition)}
              options={[
                { value: "bottom-left", label: "Left" },
                { value: "bottom-center", label: "Center" },
                { value: "bottom-right", label: "Right" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </ToastProvider>
  );
}
