"use client";

import { useEffect, useRef, useState } from "react";
import { AgentRun, type AgentRunState, type AgentRunStep, type ProposedChange } from "@/components/ui/some-uiux/agent-run/agent-run";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "From your runtime";

// Your runtime owns the state; the card only renders it. Here a timer stands in for the agent's events.
const CHANGE: ProposedChange = {
  id: "bump-date-lib",
  summary: "Raise the date library to the next major and rename the one call whose name changed.",
  files: [
    {
      path: "package.json",
      status: "modified",
      lines: [
        { type: "ctx", old: 18, new: 18, text: '    "clsx": "^2.1.1",' },
        { type: "del", old: 19, text: '    "daytime": "^3.6.0",' },
        { type: "add", new: 19, text: '    "daytime": "^4.0.2",' },
      ],
    },
    {
      path: "src/features/billing/invoice-due.ts",
      status: "modified",
      lines: [
        { type: "ctx", old: 7, new: 7, text: "export function dueLabel(invoice: Invoice) {" },
        { type: "del", old: 8, text: "  return daytime(invoice.dueAt).fromNow();" },
        { type: "add", new: 8, text: "  return daytime(invoice.dueAt).relative();" },
        { type: "ctx", old: 9, new: 9, text: "}" },
      ],
    },
  ],
};

const SCRIPT: Omit<AgentRunStep, "status">[] = [
  { id: "changelog", kind: "read", verb: "Reading", target: "the daytime 4.0 release notes", doneVerb: "Read", io: { input: "daytime CHANGELOG.md", output: "fromNow() is renamed to relative()" } },
  { id: "usages", kind: "search", verb: "Searching for", target: "fromNow calls", doneVerb: "Found", doneTarget: "1 fromNow call", io: { input: 'grep -rn "fromNow(" src', output: "src/features/billing/invoice-due.ts:8" } },
  { id: "review", kind: "review", verb: "Preparing", target: "a change", doneVerb: "Approved", doneTarget: "the upgrade", change: CHANGE },
  { id: "install", kind: "terminal", verb: "Installing", target: "dependencies", doneVerb: "Installed", doneTarget: "dependencies", io: { input: "pnpm install", output: "+ daytime 4.0.2\n- daytime 3.6.0" } },
];

const pending = (): AgentRunState => ({ status: "working", elapsedMs: 0, steps: [{ ...SCRIPT[0]!, status: "running" }] });

export default function AgentRunFromRuntime() {
  const [run, setRun] = useState<AgentRunState>(pending);
  const [pr, setPr] = useState("fail");
  const prRef = useRef(pr);
  useEffect(() => {
    prRef.current = pr;
  }, [pr]);
  const [log, setLog] = useState("Nothing yet.");

  // Stand-in for runtime events: every 1.2s the running step finishes and the next one starts.
  useEffect(() => {
    if (run.status !== "working") return;
    const t = setTimeout(() => {
      setRun((r) => {
        const i = r.steps.length;
        const steps = r.steps.map((s) => (s.status === "running" ? { ...s, status: "done" as const, ms: 1200 } : s));
        const next = SCRIPT[i];
        if (!next) return { status: "done", elapsedMs: r.elapsedMs + 1200, steps, result: { summary: "The date library is on 4.0.2 and the one renamed call is updated. Nothing else in the code used the old name.", files: [{ path: "package.json", additions: 1, deletions: 1 }, { path: "src/features/billing/invoice-due.ts", additions: 1, deletions: 1 }], checks: [{ label: "Lockfile updated", passed: true }, { label: "Types check", passed: true }] } };
        return { status: next.change ? "waiting" : "working", elapsedMs: r.elapsedMs + 1200, steps: [...steps, { ...next, status: next.change ? "waiting" : "running" }] };
      });
    }, 1200);
    return () => clearTimeout(t);
  }, [run]);

  return (
    <>
      <AgentRun
        className="mx-auto"
        task="Upgrade the date library to version 4"
        model={{ name: "Kestrel K2" }}
        run={run}
        onApprove={(change) => {
          setLog(`onApprove: ${change.id}`);
          setRun((r) => ({ ...r, status: "working", steps: [...r.steps.map((s) => (s.status === "waiting" ? { ...s, status: "done" as const } : s)), { ...SCRIPT[3]!, status: "running" }] }));
        }}
        onReject={(change, note) => {
          setLog(`onReject: ${change.id}, "${note}"`);
          setRun((r) => ({ ...r, status: "stopped", steps: r.steps.map((s) => (s.status === "waiting" ? { ...s, status: "rejected" as const, note } : s)) }));
        }}
        onOpenPullRequest={async () => {
          const { promise, resolve } = Promise.withResolvers<void>();
          setTimeout(resolve, 900);
          await promise;
          if (prRef.current === "fail") {
            setPr("ok");
            throw new Error("The branch is behind main. Rebase it first.");
          }
          setLog("onOpenPullRequest: #57");
          return { number: 57 };
        }}
        onRestart={() => {
          setLog("onRestart");
          setRun(pending());
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Pull request">
            <SegmentedControl
              aria-label="Pull request"
              size="sm"
              value={pr}
              onValueChange={setPr}
              options={[
                { value: "fail", label: "Fails once" },
                { value: "ok", label: "Opens" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Last callback">
            <span className="text-[12.5px] text-muted-foreground">{log}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
