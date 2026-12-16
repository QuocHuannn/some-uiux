"use client";

import { useRef, useState } from "react";
import { SupportWidget, type HelpGuide } from "@/components/ui/some-uiux/support-widget/support-widget";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your help center";

/** Two guides of a field-survey app, one with a title long enough to wrap. */
const GUIDES: HelpGuide[] = [
  {
    id: "offline",
    title: "Collect readings with no signal and sync them when you are back in coverage at the depot",
    summary: "Readings queue on the tablet and upload in order.",
    topic: "Field work",
    minutes: 3,
    updated: "Dec 15",
    body: [
      { kind: "text", text: "Turn on Offline mode before you leave. Every reading is stored on the tablet with its time and place, and the queue uploads oldest first as soon as a connection returns." },
      { kind: "tips", items: ["The badge on Sync shows how many readings wait.", "Never sign out with readings in the queue: they belong to your account."] },
    ],
  },
  {
    id: "export",
    title: "Send a site report as a spreadsheet",
    summary: "One row per reading, with photos linked.",
    topic: "Reports",
    minutes: 1,
    updated: "Nov 2",
    body: [{ kind: "text", text: "Open the site, choose Report, then Spreadsheet. Photos are linked, not attached, so the file stays small." }],
  },
];

function later(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(t);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

export default function YourHelpCenterExample() {
  const [open, setOpen] = useState(false);
  const [inbox, setInbox] = useState("up");
  const inboxRef = useRef(inbox);
  const [log, setLog] = useState("Nothing yet");
  return (
    <>
      <div className="relative mx-auto h-[560px] w-full max-w-[760px] overflow-hidden rounded-[14px] bg-muted/40 shadow-[0_0_0_1px_var(--border)]">
        <SupportWidget
          guides={GUIDES}
          suggested={["offline", "export"]}
          team={[{ name: "Okonkwo Adebayo-Lindqvist" }]}
          replyTime="Weekdays 8:00 to 18:00"
          starters={["My readings won't sync"]}
          open={open}
          onOpenChange={setOpen}
          onFeedback={(id, yes) => setLog(`onFeedback: ${id} ${yes ? "yes" : "no"}`)}
          onSend={async (message, signal) => {
            setLog(`onSend: ${message.slice(0, 40)}`);
            await later(900, signal);
            if (inboxRef.current === "down") throw new Error("Inbox unreachable");
            return "Got it. Check that Offline mode was on when you took them; if it was, send me the tablet name and I'll look at the queue.";
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Panel">
            <Button size="sm" variant="secondary" onClick={() => setOpen((o) => !o)}>
              {open ? "Close help" : "Open help"}
            </Button>
          </PanelRow>
          <PanelRow label="Inbox">
            <SegmentedControl
              size="sm"
              aria-label="Inbox"
              value={inbox}
              onValueChange={(v) => {
                inboxRef.current = v;
                setInbox(v);
              }}
              options={[
                { value: "up", label: "Answers" },
                { value: "down", label: "Unreachable" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Callbacks">
            <span className="truncate font-mono text-xs text-muted-foreground">{log}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
