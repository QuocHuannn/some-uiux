"use client";

import { useEffect, useState } from "react";
import { TodoList, type TodoItem } from "@/components/ui/some-uiux/todo-list/todo-list";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Todo List";

type Task = Omit<TodoItem, "status">;

const TASKS: Task[] = [
  { id: "read", text: "Read the billing module and its tests", activeText: "Reading the billing module" },
  { id: "line", text: "Add a proration line to the invoice", activeText: "Adding the proration line", description: "src/billing/invoice.ts" },
  { id: "round", text: "Round once on the invoice total", activeText: "Rounding once on the total" },
  { id: "tests", text: "Run the billing tests", activeText: "Running the billing tests", description: "pnpm test billing" },
  { id: "pr", text: "Open a pull request", activeText: "Opening a pull request" },
];
/** Added by the agent once it has read the code, as agents do. */
const ADDED: Task = { id: "leap", text: "Cover a leap-year billing cycle", activeText: "Covering a leap-year cycle", description: "Found while reading proration.test.ts" };
const ALL = [TASKS[0]!, TASKS[1]!, ADDED, ...TASKS.slice(2)];

/** Step k: the first k-1 tasks done, task k-1 running; the extra task shows up from step 2. */
function frame(step: number): TodoItem[] {
  const list = step >= 2 ? ALL : TASKS;
  return list.map((t) => {
    const at = ALL.indexOf(t);
    return { ...t, status: at < step - 1 ? "done" : at === step - 1 ? "active" : "pending" };
  });
}

const LAST = ALL.length + 1;

export default function TodoListExample() {
  const [step, setStep] = useState(1);
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (step >= LAST) return;
    const t = setTimeout(() => setStep((s) => s + 1), 1600);
    return () => clearTimeout(t);
  }, [step]);

  return (
    <div className="mx-auto w-full max-w-[420px] py-4">
      <TodoList key={run} items={frame(step)} />
      <ExamplePanel>
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setRun((r) => r + 1);
              setStep(1);
            }}
          >
            Restart run
          </Button>
          <span className="text-[12.5px] text-muted-foreground">A task finishes every 1.6 s; one is added after the first.</span>
        </div>
      </ExamplePanel>
    </div>
  );
}
