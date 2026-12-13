"use client";

import { useState } from "react";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/some-uiux/resizable";
import { cn } from "@/lib/some-uiux/utils";

export const title = "Resizable Panels";
export const flush = true;

const FILES = ["run.ts", "tools.ts", "approvals.ts", "trace.json", "README.md"];

export default function ResizableExample() {
  const [active, setActive] = useState("run.ts");
  return (
    <div className="px-4 py-10">
      <div className="h-[340px] w-full overflow-hidden rounded-2xl border bg-card">
        <ResizablePanelGroup label="Workspace layout" direction="horizontal">
          <ResizablePanel defaultSize={28} minSize={16} maxSize={50} label="Files">
            <ul className="flex h-full flex-col p-2">
              {FILES.map((f) => (
                <li key={f}>
                  <button
                    type="button"
                    onClick={() => setActive(f)}
                    aria-current={active === f || undefined}
                    className={cn("h-8 w-full rounded-lg px-2.5 text-left text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring", active === f ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground")}
                  >
                    {f}
                  </button>
                </li>
              ))}
            </ul>
          </ResizablePanel>
          <ResizableHandle withGrip label="Resize file list" />
          <ResizablePanel defaultSize={72} label="Editor and terminal">
            <ResizablePanelGroup label="Editor layout" direction="vertical">
              <ResizablePanel defaultSize={62} minSize={20} label="Code">
                <pre className="h-full overflow-hidden p-3 font-mono text-[12px] leading-[21.5px] text-foreground/90">{`async function run(task) {
  const plan = await plan(task);
  for (const s of plan.steps) {
    await approve(s);
    await call(s);
  }
}`}</pre>
              </ResizablePanel>
              <ResizableHandle withGrip label="Resize terminal" />
              <ResizablePanel defaultSize={38} minSize={15} collapsible label="Terminal">
                <pre className="h-full overflow-hidden p-3 font-mono text-[12px] leading-[21.5px] text-muted-foreground">{`$ run "compare pricing pages"
planner: 4 steps
approve: step 2 of 4 waiting`}</pre>
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
      <p className="mt-3 text-center text-[12.6px] text-muted-foreground">Drag a divider, or focus it and use the arrow keys. Enter collapses a panel.</p>
    </div>
  );
}
