"use client";

import { useEffect, useState } from "react";
import { AgentTerminal, type TerminalCommand } from "@/components/ui/some-uiux/agent-terminal/agent-terminal";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Waiting for approval";

/** The commands as the demo starts. They carry times, so they are built after mount. */
const initial = (): TerminalCommand[] => {
  const now = Date.now();
  return [
    { id: "diff", command: "git diff --stat", status: "done", exitCode: 0, startedAt: now - 5000, endedAt: now - 4800, output: [" src/billing/proration.ts | 14 ++++++++------", " 1 file changed, 8 insertions(+), 6 deletions(-)"].join("\n") },
    {
      id: "push",
      command: "git push --force origin agent/proration",
      status: "pending",
      reason: "The branch was rebased onto main, so the remote needs to be overwritten. It only touches agent/proration.",
    },
  ];
};

export default function WaitingForApprovalExample() {
  const [commands, setCommands] = useState<TerminalCommand[]>([]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setCommands(initial()), []);
  const patch = (id: string, p: Partial<TerminalCommand>) => setCommands((cs) => cs.map((c) => (c.id === id ? { ...c, ...p } : c)));

  return (
    <div className="mx-auto w-full max-w-3xl px-1 py-6 sm:px-4">
      <div className="mb-3 flex justify-end">
        <Button variant="ghost" size="sm" onClick={() => setCommands(initial())}>
          Reset
        </Button>
      </div>
      <AgentTerminal
        commands={commands}
        host="agent@sandbox:~/app"
        onApprove={(c) => {
          const t = Date.now();
          patch(c.id, { status: "done", exitCode: 0, startedAt: t - 1400, endedAt: t, output: ["To forge.example.com:acme/app.git", " + 4f1c2e9...b7a03d1 agent/proration -> agent/proration (forced update)"].join("\n") });
        }}
        onDeny={(c) => patch(c.id, { status: "denied" })}
      />
    </div>
  );
}
