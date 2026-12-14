"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AgentTerminal, type TerminalCommand } from "@/components/ui/some-uiux/agent-terminal/agent-terminal";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Agent Terminal";

const STATUS_OUT = [" M src/billing/proration.ts", " M tests/billing/proration.test.ts", "?? src/billing/round.ts"].join("\n");
const TEST_OUT = [
  "bun test v1.3.12",
  "",
  "tests/billing/proration.test.ts:",
  "(pass) prorates by the day",
  "(pass) keeps a zero-day change free",
  "(pass) rounds each line down to the cent",
  "(pass) handles a leap-year cycle",
  "(pass) skips lines on a paused plan",
  "(fail) rounds once on the invoice total",
  "  error: expect(received).toBe(expected)",
  "",
  "  Expected: 4167",
  "  Received: 4166",
  "",
  "      at <anonymous> (tests/billing/proration.test.ts:58:34)",
  "",
  "tests/billing/invoice.test.ts:",
  "(pass) adds a proration line under the plan change",
  "(pass) prints both dates",
  "(pass) keeps tax on the net amount",
  "(pass) carries credit to the next invoice",
  "(pass) refuses a negative total",
  "",
  " 18 pass",
  " 1 fail",
  " 41 expect() calls",
  "Ran 19 tests across 2 files. [412.00ms]",
].join("\n");
const INSTALL = ["bun install v1.3.12", "Resolving dependencies", "Resolved, downloaded and extracted [214]", "+ react@19.3.1", "+ react-dom@19.3.1", "+ @tailwindcss/vite@4.3.4", "+ typescript@5.6.3", "", "214 packages installed [1.84s]"];
const BUILD = ["$ vite build", "vite v7.0.0 building for production...", "transforming (214) src/main.tsx", "✓ 214 modules transformed.", "dist/index.html          0.46 kB", "dist/assets/index.css   31.20 kB", "dist/assets/index.js   186.40 kB", "✓ built in 2.31s"];

/** The commands as the demo starts. They carry times, so they are built after mount. */
const initial = (): TerminalCommand[] => {
  const now = Date.now();
  return [
    { id: "status", command: "git status --short", status: "done", exitCode: 0, startedAt: now - 9000, endedAt: now - 8800, output: STATUS_OUT },
    { id: "test", command: "bun test tests/billing", status: "failed", exitCode: 1, startedAt: now - 8000, endedAt: now - 6600, output: TEST_OUT },
    { id: "install", command: "bun install --frozen-lockfile", status: "running", startedAt: now, output: INSTALL.slice(0, 2).join("\n") },
    { id: "build", command: "rm -rf dist && bun run build", status: "pending", reason: "Clears the old build output so the new bundle starts clean. Only dist/ is removed." },
  ];
};

export default function AgentTerminalExample() {
  const [commands, setCommands] = useState<TerminalCommand[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const patch = useCallback((id: string, p: (c: TerminalCommand) => Partial<TerminalCommand>) => setCommands((cs) => cs.map((c) => (c.id === id && c.status === "running" ? { ...c, ...p(c) } : c))), []);

  /** Streams `lines` into a running command (from line `from`), then ends it with exit 0. */
  const stream = useCallback(
    (id: string, lines: string[], from: number, every: number, endAfter: number, base = 0) => {
      for (let k = from; k < lines.length; k++) timers.current.push(setTimeout(() => patch(id, () => ({ output: lines.slice(0, k + 1).join("\n") })), base + every * (k - from + 1)));
      timers.current.push(setTimeout(() => patch(id, () => ({ status: "done", exitCode: 0, endedAt: Date.now(), output: lines.join("\n") })), endAfter));
    },
    [patch],
  );

  const start = useCallback(() => {
    clear();
    setCommands(initial());
    stream("install", INSTALL, 2, 400, 3300, 400);
  }, [stream]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- starts the demo on mount
    start();
    return clear;
  }, [start]);

  const update = (id: string, p: Partial<TerminalCommand>) => setCommands((cs) => cs.map((c) => (c.id === id ? { ...c, ...p } : c)));

  return (
    <div className="mx-auto w-full max-w-3xl px-1 py-6 sm:px-4">
      <div className="mb-3 flex justify-end">
        <Button variant="ghost" size="sm" onClick={start}>
          Replay
        </Button>
      </div>
      <AgentTerminal
        commands={commands}
        host="agent@sandbox:~/app"
        onApprove={(c) => {
          update(c.id, { status: "running", startedAt: Date.now(), output: "" });
          stream(c.id, BUILD, 0, 500, 2900);
        }}
        onDeny={(c) => update(c.id, { status: "denied" })}
        onStop={(c) => update(c.id, { status: "cancelled", endedAt: Date.now() })}
        onRerun={(c) => {
          update(c.id, { status: "running", startedAt: Date.now(), endedAt: undefined, exitCode: undefined, output: "" });
          const out = (c.output ?? "").split("\n");
          stream(c.id, out.length > 12 ? out.slice(0, 4) : out, 0, 300, 1300);
        }}
      />
    </div>
  );
}
