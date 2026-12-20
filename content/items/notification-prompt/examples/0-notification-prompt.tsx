"use client";

import { useEffect, useRef, useState } from "react";
import { NotificationPrompt, type NotificationPermissionState } from "@/components/ui/some-uiux/notification-prompt/notification-prompt";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Notification prompt";
export const flush = true;

type Answer = "granted" | "denied" | "default";

export default function NotificationPromptExample() {
  const [answer, setAnswer] = useState<Answer>("granted");
  const [start, setStart] = useState<NotificationPermissionState>("default");
  const [compact, setCompact] = useState("card");
  const [run, setRun] = useState(0);
  const [closed, setClosed] = useState(false);
  const [log, setLog] = useState("");
  const againRef = useRef<HTMLButtonElement>(null);
  const focusAgain = useRef(false);

  useEffect(() => {
    if (closed && focusAgain.current) againRef.current?.focus();
    focusAgain.current = false;
  }, [closed]);

  const restart = () => {
    setClosed(false);
    setLog("");
    setRun((r) => r + 1);
  };

  return (
    <>
      <div className="grid min-h-72 place-items-center px-4 py-10">
        <div className="grid w-full max-w-md gap-3">
          {/* The browser is never asked here: `request` stands in for it and answers after a short wait. */}
          <NotificationPrompt
            key={`${run}-${start}-${compact}`}
            permission={start}
            compact={compact === "compact"}
            request={() => new Promise((resolve) => window.setTimeout(() => resolve(answer), 700))}
            onResult={(p) => setLog(p === "granted" ? "The browser said yes." : p === "denied" ? "The browser blocked notifications." : "The browser prompt was closed without an answer.")}
            onDismiss={() => setLog("Snoozed. A real app would ask again in 7 days.")}
            onClose={() => {
              // Focus still inside the closing prompt (it had nowhere to go back to): hand it to Show it again.
              focusAgain.current = !!document.activeElement?.closest("[data-su-notify]");
              setClosed(true);
            }}
          />
          <div className="flex min-h-9 flex-wrap items-center justify-between gap-2 px-1">
            <p role="status" className="text-[12.5px] text-muted-foreground">
              {log}
            </p>
            {closed && (
              <Button ref={againRef} size="sm" variant="secondary" onClick={restart}>
                Show it again
              </Button>
            )}
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Browser answers">
            <SegmentedControl
              aria-label="Browser answers"
              size="sm"
              value={answer}
              onValueChange={(v) => setAnswer(v as Answer)}
              options={[
                { value: "granted", label: "Allow" },
                { value: "denied", label: "Block" },
                { value: "default", label: "Close" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Start">
            <SegmentedControl
              aria-label="Start"
              size="sm"
              value={start}
              onValueChange={(v) => {
                setStart(v as NotificationPermissionState);
                setClosed(false);
                setLog("");
              }}
              options={[
                { value: "default", label: "Not asked" },
                { value: "denied", label: "Blocked" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Layout">
            <SegmentedControl
              aria-label="Layout"
              size="sm"
              value={compact}
              onValueChange={(v) => {
                setCompact(v);
                setClosed(false);
                setLog("");
              }}
              options={[
                { value: "card", label: "Card" },
                { value: "compact", label: "Compact" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
