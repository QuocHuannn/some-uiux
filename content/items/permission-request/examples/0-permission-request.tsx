"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { PermissionRequest, type PermissionImpact, type PermissionDecision, type PermissionScope } from "@/components/ui/some-uiux/permission-request/permission-request";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Permission Request";
export const flush = true;

type State = "review" | "destructive" | "approved" | "expired";

const DIFF: PermissionImpact = {
  kind: "diff",
  file: "package.json",
  lines: [
    { type: "same", text: '  "private": true,' },
    { type: "del", text: '  "zod": "^3.23.8",' },
    { type: "add", text: '  "zod": "^4.1.0",' },
    { type: "del", text: '  "vitest": "^2.1.4",' },
    { type: "add", text: '  "vitest": "^3.2.0",' },
    { type: "same", text: '  "scripts": {' },
  ],
};

// The worst case: a long command, a diff far taller than the frame, and a run nearly out of budget.
const LONG_DIFF: PermissionImpact = {
  kind: "diff",
  file: "src/billing/invoices.ts",
  lines: Array.from({ length: 40 }, (_, i) => ({
    type: i % 5 === 1 ? "del" : i % 5 === 2 ? "add" : "same",
    text: i % 5 === 2 ? `  const line${i} = await roundCents(totals[${i}], { mode: "half-even" });` : `  const line${i} = totals[${i}];`,
  })) as { type: "add" | "del" | "same"; text: string }[],
};

const RESET: PermissionImpact = {
  kind: "commits",
  commits: [
    { sha: "9c41e2a", subject: "Split invoice totals by currency" },
    { sha: "52b07dd", subject: "Round tax per line, not per invoice" },
    { sha: "e18f3c0", subject: "WIP: credit notes" },
  ],
};

export default function PermissionRequestExample() {
  const [state, setState] = useState<State>("review");
  const [deadline, setDeadline] = useState<"5m" | "10s">("5m");
  const [worst, setWorst] = useState(false);
  const [run, setRun] = useState(0);
  // The clock starts on the client, so the server and the first client render agree (no countdown until mounted).
  const [startedAt, setStartedAt] = useState<number | null>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => setStartedAt(Date.now()));
    return () => cancelAnimationFrame(id);
  }, []);
  const [decision, setDecision] = useState<{ decision: PermissionDecision; scope: PermissionScope } | undefined>();

  const restart = (next: Partial<{ state: State; deadline: "5m" | "10s"; worst: boolean }>) => {
    if (next.state) setState(next.state);
    if (next.deadline) setDeadline(next.deadline);
    if (next.worst !== undefined) setWorst(next.worst);
    setDecision(undefined);
    setStartedAt(Date.now());
    setRun((r) => r + 1);
  };

  const ms = deadline === "5m" ? 5 * 60_000 : 10_000;
  const destructive = state === "destructive";
  const command = destructive
    ? "git reset --hard origin/main"
    : worst
      ? "pnpm install --frozen-lockfile && pnpm --filter @ledgerly/billing run migrate:invoices -- --from=2024-01-01 --to=2026-12-31 --batch-size=500 --dry-run=false --report=./tmp/invoice-migration-report.json"
      : "pnpm install --frozen-lockfile";

  return (
    <>
      <div className="mx-auto w-full max-w-[560px] px-4 py-10">
        <PermissionRequest
          key={run}
          agent={{ name: "builder" }}
          tool={{ name: "Shell" }}
          cwd="~/ledgerly/billing"
          command={command}
          reason={
            destructive
              ? "Why: my last three commits broke the tax tests, and I want to start again from main."
              : "Why: the lockfile changed after your edit, and the install stopped on a peer conflict."
          }
          risk={destructive ? "high" : "medium"}
          riskNote={destructive ? "Drops 3 local commits that were never pushed." : undefined}
          destructive={destructive}
          pattern={destructive ? undefined : "pnpm install"}
          impact={destructive ? RESET : worst ? LONG_DIFF : DIFF}
          cost={worst ? { spentCents: 94, budgetCents: 100 } : { spentCents: 51, budgetCents: 100 }}
          expiresAt={startedAt === null ? undefined : state === "expired" ? startedAt - 1000 : startedAt + ms}
          decision={state === "approved" ? { decision: "allow", scope: "session" } : decision}
          onDecide={(d, scope) => setDecision({ decision: d, scope })}
          onAskForPlan={() => {}}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl
              aria-label="State"
              size="sm"
              value={state}
              onValueChange={(v) => restart({ state: v as State })}
              options={[
                { value: "review", label: "Needs review" },
                { value: "destructive", label: "Destructive" },
                { value: "approved", label: "Approved" },
                { value: "expired", label: "Expired" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Deadline">
            <SegmentedControl
              aria-label="Deadline"
              size="sm"
              value={deadline}
              onValueChange={(v) => restart({ deadline: v as "5m" | "10s" })}
              options={[
                { value: "5m", label: "5 minutes" },
                { value: "10s", label: "10 seconds" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Content">
            <Button size="sm" variant="secondary" aria-pressed={worst} icon={worst ? <Check className="-ml-0.5" /> : undefined} className={worst ? PRESSED : UNPRESSED} onClick={() => restart({ worst: !worst })}>
              Worst case
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
