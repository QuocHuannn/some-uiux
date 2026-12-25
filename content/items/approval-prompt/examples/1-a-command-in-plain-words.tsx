"use client";

import { useId, useState } from "react";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { ShellReadback } from "@/components/ui/some-uiux/approval-prompt/shell-readback";
import { Button } from "@/components/ui/some-uiux/button";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import type { Actor, Approval, ApprovalDecision } from "@/lib/some-uiux/types";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "A command in plain words";

const ACTORS: Actor[] = [{ id: "ops", type: "agent", label: "Release helper", model: "Atlas 5" }];
const NOW = 1_800_000_000_000;
const COMMANDS = [
  { name: "Clean up", title: "Clear the old build", command: 'cd apps/web && rm -rf "$BUILD_DIR"/* && git status' },
  { name: "Send logs", title: "Share the error log with support", command: "grep -v DEBUG app.log | gzip | curl --data-binary @- https://logs.example.com/upload" },
  { name: "Install", title: "Install the formatter", command: "curl -fsSL https://get.example.com/fmt.sh | sudo bash" },
  { name: "Look around", title: "Find where the port is set", command: "git log --oneline -5 && grep -rn 'PORT' src | head -n 20" },
];

export default function ShellReadbackExample() {
  const [request, setRequest] = useState(COMMANDS[0]!);
  const [decision, setDecision] = useState<ApprovalDecision | undefined>();
  const fieldId = useId();
  const approval: Approval = { id: "command", actor: "ops", title: request.title, detail: request.command, requestedAt: NOW, decision, decidedAt: decision && NOW };
  const ask = (next: typeof request) => {
    setRequest(next);
    setDecision(undefined);
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[520px] pb-3">
        <ApprovalPrompt approvals={[approval]} actors={ACTORS} now={NOW} live={false} onDecision={(_, d) => setDecision(d)} renderUnderDetail={(a) => a.detail && <ShellReadback command={a.detail} />} />
      </div>
      <ExamplePanel>
        <div className="grid gap-3">
          <div role="group" aria-label="Requests" className="flex flex-wrap gap-2">
            {COMMANDS.map((c) => (
              <Button key={c.name} size="sm" variant="secondary" aria-pressed={request.name === c.name} onClick={() => ask(c)}>
                {c.name}
              </Button>
            ))}
          </div>
          <div className="grid gap-1.5">
            <label htmlFor={fieldId} className="text-[12.5px] text-muted-foreground">
              Or write a command. It is read here and never run.
            </label>
            <Textarea id={fieldId} rows={2} spellCheck={false} value={request.command} onChange={(e) => ask({ name: "", title: "Run your command", command: e.target.value })} className="font-mono text-[12.5px]" />
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
