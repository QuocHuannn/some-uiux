"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Automations, type Automation, type AutomationRun } from "@/components/ui/some-uiux/automations/automations";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Automations";

const ok = (id: string, at: string, duration: string, note?: string): AutomationRun => ({ id, at, status: "succeeded", duration, note });

const DATA: Automation[] = [
  {
    id: "triage",
    name: "Triage new bugs",
    prompt: "Read each new bug, add a severity and area label, link likely duplicates, and ask the reporter for steps when they are missing.",
    agent: "Support triager",
    enabled: true,
    trigger: { kind: "event", summary: "When an issue is opened in platform", source: "Issue tracker", event: "issue.opened", filter: "label is bug" },
    runs: [ok("t9", "12 min ago", "48s", "Labelled sev-2, billing"), ok("t8", "1 h ago", "52s"), ok("t7", "3 h ago", "41s"), { id: "t6", at: "Yesterday, 17:40", status: "skipped", note: "Duplicate of #4120" }, ok("t5", "Yesterday, 15:02", "39s"), ok("t4", "Yesterday, 11:15", "44s"), ok("t3", "Mon, 16:20", "57s"), ok("t2", "Mon, 10:05", "46s")],
    stats: { runs: 1284, successRate: 0.97, averageDuration: "47s" },
  },
  {
    id: "digest",
    name: "Morning digest to #eng",
    prompt: "Summarise yesterday's merged pull requests, failed deploys and open incidents in five bullets. Post to #eng.",
    agent: "Release notes",
    enabled: true,
    trigger: { kind: "schedule", summary: "Every weekday at 9:00", timezone: "Lisbon time", next: ["Mon 15 Dec, 9:00", "Tue 16 Dec, 9:00", "Wed 17 Dec, 9:00"] },
    runs: [ok("d6", "Today, 9:00", "1m 12s", "Posted 5 bullets"), ok("d5", "Thu, 9:00", "1m 04s"), { id: "d4", at: "Wed, 9:00", status: "failed", duration: "2m 30s", note: "Chat rate limited" }, ok("d3", "Tue, 9:00", "58s"), ok("d2", "Mon, 9:00", "1m 20s")],
    stats: { runs: 212, successRate: 0.95, averageDuration: "1m 08s" },
  },
  {
    id: "invoices",
    name: "Reconcile failed invoices",
    prompt: "List invoices that failed to charge in the last 24 hours, retry the ones with a fresh card on file, and open a ticket for the rest.",
    agent: "Billing ops",
    enabled: true,
    trigger: { kind: "schedule", summary: "Every day at 2:30", timezone: "UTC", next: ["Sat 13 Dec, 2:30", "Sun 14 Dec, 2:30", "Mon 15 Dec, 2:30"] },
    runs: [{ id: "i4", at: "Today, 2:30", status: "failed", duration: "4m 02s", note: "Payment API returned 503 three times" }, ok("i3", "Thu, 2:30", "3m 40s", "Retried 6, opened 2 tickets"), ok("i2", "Wed, 2:30", "3m 12s"), ok("i1", "Tue, 2:30", "3m 55s")],
    stats: { runs: 96, successRate: 0.9, averageDuration: "3m 41s" },
  },
  {
    id: "deploy",
    name: "Smoke test after deploy",
    prompt: "Open the five main pages on the new build, sign in with the test account, and report any console errors or slow pages.",
    agent: "QA runner",
    enabled: true,
    trigger: { kind: "webhook", summary: "When the deploy pipeline calls the hook", url: "https://hooks.example.com/a/7f3c2e/smoke" },
    runs: [{ id: "s5", at: "Just now", status: "running" }, ok("s4", "2 h ago", "2m 10s", "All pages OK"), { id: "s3", at: "Yesterday, 18:12", status: "halted", note: "Halted by Mira" }, ok("s2", "Yesterday, 14:40", "2m 22s")],
    stats: { runs: 418, successRate: 0.93, averageDuration: "2m 16s" },
  },
  {
    id: "churn",
    name: "Weekly churn risk report",
    prompt: "Score accounts by drop in active seats and support tickets over the past week; email the top ten to the account team.",
    agent: "Revenue analyst",
    enabled: false,
    disabledReason: "Turned off after 3 failures in a row.",
    trigger: { kind: "schedule", summary: "Every Monday at 8:00", timezone: "New York time", next: ["Mon 15 Dec, 8:00"] },
    runs: [{ id: "c3", at: "Mon, 8:00", status: "failed", note: "Warehouse credentials expired" }, { id: "c2", at: "1 Dec, 8:00", status: "failed" }, { id: "c1", at: "24 Nov, 8:00", status: "failed" }],
    stats: { runs: 31, successRate: 0.84, averageDuration: "6m 20s" },
  },
];

type RunMode = "works" | "fails";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function AutomationsExample() {
  const [items, setItems] = useState(DATA);
  const [mode, setMode] = useState<RunMode>("works");
  const [log, setLog] = useState("");
  const n = useRef(0);

  return (
    <>
      <div className="mx-auto w-full max-w-[760px] py-2">
        <Automations
          automations={items}
          onCreate={() => setLog("onCreate()")}
          onEnabledChange={(id, on) => {
            setLog(`onEnabledChange("${id}", ${on})`);
            setItems((xs) => xs.map((a) => (a.id === id ? { ...a, enabled: on, disabledReason: on ? undefined : a.disabledReason } : a)));
          }}
          onRunNow={async (id) => {
            setLog(`onRunNow("${id}")`);
            await wait(900);
            if (mode === "fails") throw new Error("The agent is at its run limit. Try again in a few minutes.");
            n.current += 1;
            const run: AutomationRun = { id: `new${n.current}`, at: "Just now", status: "running" };
            setItems((xs) => xs.map((a) => (a.id === id ? { ...a, runs: [run, ...(a.runs ?? [])] } : a)));
          }}
          onHalt={(id, runId) => {
            setLog(`onHalt("${id}", "${runId}")`);
            setItems((xs) => xs.map((a) => (a.id === id ? { ...a, runs: a.runs?.map((r) => (r.id === runId ? { ...r, status: "halted", note: "Halted by you" } : r)) } : a)));
          }}
          onDelete={(id) => {
            setLog(`onDelete("${id}")`);
            setItems((xs) => xs.filter((a) => a.id !== id));
          }}
        />
        <p className="mt-3 min-h-5 font-mono text-[12px] text-muted-foreground">{log}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Run now">
            <SegmentedControl
              aria-label="Run now"
              size="sm"
              value={mode}
              onValueChange={(v) => setMode(v as RunMode)}
              options={[
                { value: "works", label: "Starts" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Data">
            <SegmentedControl
              aria-label="Data"
              size="sm"
              value={items.length ? "full" : "empty"}
              onValueChange={(v) => setItems(v === "full" ? DATA : [])}
              options={[
                { value: "full", label: "Five automations" },
                { value: "empty", label: "Empty" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setItems(DATA);
              setLog("");
            }}
          >
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
