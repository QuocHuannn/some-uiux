"use client";

import { useState } from "react";
import { StackTrace, frameLocation } from "@/components/ui/some-uiux/stack-trace/stack-trace";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Stack Trace";

const TRACE = `TypeError: Cannot read properties of undefined (reading 'total')
    at formatInvoice (app/lib/billing.ts:42:31)
    at InvoiceRow (app/components/invoice-row.tsx:18:12)
    at renderWithHooks (node_modules/react-dom/cjs/react-dom.development.js:14985:18)
    at beginWork (node_modules/react-dom/cjs/react-dom.development.js:19049:16)
    at performUnitOfWork (node_modules/react-dom/cjs/react-dom.development.js:22776:12)
    at InvoiceTable (app/components/invoice-table.tsx:61:9)
    at workLoopSync (node_modules/react-dom/cjs/react-dom.development.js:22707:5)
    at async renderPage (node:internal/process/task_queues:95:5)`;

export default function StackTraceExample() {
  const [internal, setInternal] = useState<"fold" | "show" | "hide">("fold");
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col gap-3 py-4">
      <StackTrace trace={TRACE} internal={internal} onFrameClick={(f) => setOpened(frameLocation(f))} />
      <p className="m-0 text-[12.5px] text-muted-foreground" aria-live="polite">
        {opened ? (
          <>
            Opened <span className="font-mono text-foreground">{opened}</span> in the editor
          </>
        ) : (
          "Click a file to open it at that line."
        )}
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Library frames">
            <SegmentedControl aria-label="Library frames" size="sm" value={internal} onValueChange={(v) => setInternal(v as typeof internal)} options={[{ value: "fold", label: "Fold" }, { value: "show", label: "Show" }, { value: "hide", label: "Hide" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
