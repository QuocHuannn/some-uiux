"use client";

import { useState } from "react";
import { NotificationPreferences, type NotifyChannel, type NotifyEvent, type NotifyResult } from "@/components/ui/some-uiux/notification-preferences/notification-preferences";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Notification preferences";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const EVENTS: NotifyEvent[] = [
  { id: "run-failed", group: "Agent runs", label: "Run failed", description: "An agent stopped with an error or hit its step limit." },
  { id: "approval", group: "Agent runs", label: "Needs your approval", description: "An agent is waiting before a tool call you gate." },
  { id: "run-done", group: "Agent runs", label: "Long run finished", description: "Runs over 10 minutes." },
  { id: "eval-drop", group: "Evals", label: "Score dropped", description: "A nightly eval fell more than 5 points." },
  { id: "eval-done", group: "Evals", label: "Experiment finished", channels: ["in-app", "email"] },
  { id: "spend-80", group: "Billing & usage", label: "80% of monthly spend", description: "Across all providers." },
  { id: "invoice", group: "Billing & usage", label: "Invoice ready", channels: ["in-app", "email"] },
  { id: "new-sign-in", group: "Security", label: "New sign-in", description: "From a device we haven't seen.", channels: ["in-app", "email"], required: true },
  { id: "key-created", group: "Security", label: "API key created", channels: ["in-app", "email", "webhook"] },
];

export default function NotificationPreferencesExample() {
  const [fail, setFail] = useState<"no" | "yes">("no");
  const [channels, setChannels] = useState<NotifyChannel[]>([
    { id: "in-app", label: "In-app", kind: "in-app" },
    { id: "email", label: "Email", kind: "email", target: "maya@harborlabs.dev" },
    { id: "push", label: "Push", kind: "push", status: "setup" },
    { id: "webhook", label: "Webhook", kind: "webhook", status: "setup" },
  ]);

  const ready = (id: string, target?: string) => setChannels((list) => list.map((c) => (c.id === id ? { ...c, status: "ready", target } : c)));

  return (
    <>
      <div className="mx-auto w-full min-w-0 max-w-[720px] py-6">
        <NotificationPreferences
          channels={channels}
          events={EVENTS}
          defaultValue={{
            "run-failed": ["in-app", "email"],
            approval: ["in-app", "email"],
            "run-done": ["in-app"],
            "eval-drop": ["email"],
            "eval-done": ["in-app"],
            "spend-80": ["in-app", "email"],
            invoice: ["email"],
          }}
          defaultCollapsed={["Security"]}
          onChange={async (): Promise<NotifyResult> => {
            await sleep(450);
            return fail === "yes" ? { ok: false, error: "the server didn't answer" } : { ok: true };
          }}
          onSetup={async (id, url) => {
            await sleep(id === "push" ? 1000 : 800);
            ready(id, url ? new URL(url).host : undefined);
            return id === "push" ? { ok: true, message: "Push is on for this browser." } : { ok: true, message: "Webhook connected.", secret: "hook_sig_7d2f9c41e8a35b60c1fd4e92a7b8063e" };
          }}
          onTestWebhook={async (url) => {
            await sleep(700);
            return url.includes("fail") ? { ok: false, error: "The endpoint answered 404." } : { ok: true, message: "Test delivered: 200 OK in 182 ms." };
          }}
          onPause={async () => {
            await sleep(400);
            return { ok: true };
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Saving">
            <SegmentedControl aria-label="Saving" size="sm" value={fail} onValueChange={(v) => setFail(v as "no" | "yes")} options={[{ value: "no", label: "Succeeds" }, { value: "yes", label: "Fails" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
