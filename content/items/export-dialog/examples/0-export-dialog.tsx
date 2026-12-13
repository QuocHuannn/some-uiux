"use client";

import { useState } from "react";
import { ExportDialog, type ExportFolder, type ExportFormat } from "@/components/ui/some-uiux/export-dialog/export-dialog";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Export Dialog";
export const flush = true;

const FORMATS: ExportFormat[] = [
  { value: "pdf", label: "PDF", extension: "pdf", description: "Fixed layout with charts as images. Best for sharing." },
  { value: "md", label: "Markdown", extension: "md", description: "Text, headings and tables. Charts become links." },
  { value: "html", label: "HTML page", extension: "html", description: "One self-contained file with interactive charts." },
  { value: "csv", label: "CSV (tables only)", extension: "csv", description: "The data behind each table and chart, one sheet per file." },
];

const FOLDERS: ExportFolder[] = [
  {
    id: "my",
    name: "My files",
    children: [
      {
        id: "reports",
        name: "Reports",
        children: [
          { id: "reports-2026", name: "2026", files: ["Q3 churn analysis.pdf", "Q2 churn analysis.pdf"] },
          { id: "reports-2025", name: "2025", files: ["Q4 churn analysis.pdf"] },
        ],
      },
      { id: "exports", name: "Exports", files: ["eval-refunds-v3.csv"] },
      { id: "drafts", name: "Drafts" },
    ],
  },
  {
    id: "shared",
    name: "Shared with me",
    readOnly: true,
    children: [
      { id: "finance", name: "Finance", readOnly: true },
      { id: "growth", name: "Growth team", files: ["Q3 churn analysis.md"] },
    ],
  },
];

function wait(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(t);
    reject(new DOMException("Export cancelled", "AbortError"));
  });
  return promise;
}

export default function ExportDialogExample() {
  const [open, setOpen] = useState(false);
  const [outcome, setOutcome] = useState<"ok" | "fail">("ok");
  const [result, setResult] = useState("");
  const [citations, setCitations] = useState(true);
  const [pageSize, setPageSize] = useState("a4");

  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 px-4 py-10">
      <div className="grid w-full max-w-sm gap-3 rounded-xl border bg-card p-4">
        <div className="grid gap-0.5">
          <span className="text-[13.5px] font-medium">Q3 churn analysis</span>
          <span className="text-[12px] text-muted-foreground">Report · 14 pages · 6 charts · generated 12 Dec 2026</span>
        </div>
        <Button
          variant="secondary"
          className="justify-self-start"
          onClick={() => {
            setResult("");
            setOpen(true);
          }}
        >
          Export report
        </Button>
      </div>
      <p role="status" className="min-h-4 max-w-sm text-center text-[12px] text-muted-foreground">
        {result}
      </p>

      <ExportDialog
        open={open}
        onOpenChange={setOpen}
        title="Export report"
        description="Save a copy of this report to your files."
        defaultName="Q3 churn analysis"
        formats={FORMATS}
        folders={FOLDERS}
        defaultFolder="exports"
        recent={["exports", "reports-2026", "drafts"]}
        onExport={async (req, signal) => {
          await wait(1400, signal);
          if (outcome === "fail") throw new Error(`Couldn't write to ${req.folder.path.join(" / ")}: the workspace is out of storage (2.0 of 2.0 GB used).`);
          setResult(`${req.replaces ? "Replaced" : "Saved"} ${req.fileName} in ${req.folder.path.join(" / ")}.`);
        }}
      >
        {(format) => (
          <>
            {format.value !== "csv" && <Switch label="Include citations and sources" checked={citations} onCheckedChange={setCitations} />}
            {format.value === "pdf" && (
              <div className="grid gap-1.5">
                <label htmlFor="export-page-size" className="text-[13px] font-medium">
                  Page size
                </label>
                <Select
                  id="export-page-size"
                  value={pageSize}
                  onChange={(e) => setPageSize(e.target.value)}
                  options={[
                    { value: "a4", label: "A4" },
                    { value: "letter", label: "US Letter" },
                    { value: "slides", label: "Slides (16:9)" },
                  ]}
                />
              </div>
            )}
          </>
        )}
      </ExportDialog>

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next export">
            <SegmentedControl
              aria-label="Next export"
              size="sm"
              value={outcome}
              onValueChange={(v) => setOutcome(v as "ok" | "fail")}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "fail", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
