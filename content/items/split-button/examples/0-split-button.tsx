"use client";

import { useEffect, useRef, useState } from "react";
import { SplitButton } from "@/components/ui/some-uiux/split-button/split-button";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import type { DropdownItem, DropdownSection } from "@/components/ui/some-uiux/dropdown";

export const title = "Split button";

const Play = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path d="M5 3.2v9.6a.6.6 0 0 0 .92.5l7.2-4.8a.6.6 0 0 0 0-1L5.92 2.7A.6.6 0 0 0 5 3.2z" />
  </svg>
);

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const RUN_ITEMS: DropdownSection[] = [
  {
    id: "scope",
    label: "Rows",
    items: [
      { id: "selected", label: "Run on selected rows", trailing: <span className="text-xs text-muted-foreground tabular-nums">12</span> },
      { id: "failed", label: "Run on failed rows", trailing: <span className="text-xs text-muted-foreground tabular-nums">7</span> },
    ],
  },
  {
    id: "more",
    items: [
      {
        id: "model",
        label: "Run with another model",
        items: [
          { id: "model-fast", label: "Fast model", description: "About $0.40 for 240 rows" },
          { id: "model-large", label: "Large model", description: "About $3.10 for 240 rows" },
        ],
      },
      { id: "schedule", label: "Schedule nightly…" },
    ],
  },
];

const SAVE_ITEMS: DropdownItem[] = [
  { id: "template", label: "Save as template…" },
  { id: "copy", label: "Save a copy" },
  { id: "export", label: "Export as JSON" },
];

const COPY_ITEMS: DropdownItem[] = [
  { id: "plain", label: "Copy as plain text" },
  { id: "json", label: "Copy as JSON" },
  { id: "link", label: "Copy link to answer" },
];

const DELETE_ITEMS: DropdownItem[] = [
  { id: "logs", label: "Delete run and its logs", danger: true },
  { id: "archive", label: "Archive instead" },
];

export default function SplitButtonExample() {
  const [running, setRunning] = useState(false);
  const [saved, setSaved] = useState(false);
  const [status, setStatus] = useState("");
  // Deleting asks first: "run" deletes the run, "logs" the run and its logs. The kind outlives the open state so the
  // dialog keeps its text while it fades out.
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirm, setConfirm] = useState<"run" | "logs">("run");
  const ask = (kind: "run" | "logs") => {
    setConfirm(kind);
    setConfirmOpen(true);
  };
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);
  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));

  const run = (scope: string) => {
    setRunning(true);
    setStatus(`Running on ${scope}…`);
    later(1400, () => {
      setRunning(false);
      setStatus(`Finished on ${scope}.`);
    });
  };

  const save = (what: string) => {
    setSaved(true);
    setStatus(what);
    later(1500, () => setSaved(false));
  };

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-7 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <SplitButton
          icon={<Play />}
          loading={running}
          onClick={() => run("all 240 rows")}
          menuLabel="More run options"
          items={RUN_ITEMS}
          onSelect={(item) => {
            if (item.id === "schedule") setStatus("Scheduled nightly at 02:00 UTC.");
            else run(item.id === "selected" ? "12 selected rows" : item.id === "failed" ? "7 failed rows" : `240 rows with the ${String(item.label).toLowerCase()}`);
          }}
        >
          {running ? "Running" : "Run"}
        </SplitButton>

        <SplitButton
          variant="secondary"
          icon={saved ? <Check /> : undefined}
          onClick={() => save("Draft saved.")}
          menuLabel="More save options"
          items={SAVE_ITEMS}
          onSelect={(item) => save(`${String(item.label).replace("…", "")}: done.`)}
        >
          {saved ? "Saved" : "Save draft"}
        </SplitButton>

        <SplitButton variant="ghost" onClick={() => setStatus("Copied as Markdown.")} menuLabel="More copy formats" items={COPY_ITEMS} onSelect={(item) => setStatus(`${item.label}: done.`)}>
          Copy
        </SplitButton>

        <SplitButton
          variant="destructive"
          onClick={() => ask("run")}
          menuLabel="More delete options"
          items={DELETE_ITEMS}
          onSelect={(item) => (item.id === "logs" ? ask("logs") : setStatus("Run archived."))}
        >
          Delete run
        </SplitButton>
      </div>

      <Dialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        size="sm"
        title={confirm === "logs" ? "Delete run_8f21 and its logs?" : "Delete run_8f21?"}
        description={confirm === "logs" ? "The run, its 240 results and 18 MB of traces are removed for everyone." : "The run and its 240 results are removed. Traces stay for 30 days."}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" data-autofocus onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setStatus(confirm === "logs" ? "Run and logs deleted." : "Run deleted.");
                setConfirmOpen(false);
              }}
            >
              Delete
            </Button>
          </div>
        }
      />

      <div className="flex flex-col gap-3">
        <p className="text-xs font-medium text-muted-foreground">Sizes and states</p>
        <div className="flex flex-wrap items-center gap-3">
          <SplitButton size="xs" variant="secondary" menuLabel="More export options" items={SAVE_ITEMS} onClick={() => setStatus("Exported.")}>
            Export
          </SplitButton>
          <SplitButton size="sm" menuLabel="More send options" items={[{ id: "later", label: "Send later…" }]} onClick={() => setStatus("Sent.")}>
            Send
          </SplitButton>
          <SplitButton size="lg" variant="secondary" menuLabel="More deploy options" items={[{ id: "preview", label: "Deploy a preview" }]} onClick={() => setStatus("Deployed.")}>
            Deploy
          </SplitButton>
          <SplitButton disabled menuLabel="More publish options" items={SAVE_ITEMS}>
            Publish
          </SplitButton>
          <SplitButton variant="secondary" menuDisabled menuLabel="More retry options" items={SAVE_ITEMS} onClick={() => setStatus("Retried.")}>
            Retry
          </SplitButton>
        </div>
      </div>

      <p role="status" className="min-h-5 text-[12.5px] text-muted-foreground">
        {status || "Pick an action or open a menu."}
      </p>
    </div>
  );
}
