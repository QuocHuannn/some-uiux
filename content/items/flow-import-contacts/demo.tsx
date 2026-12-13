"use client";

import { useState } from "react";
import { ImportContactsFlow, type ImportContactsStage } from "@/components/ui/some-uiux/flows/import-contacts";
import { createMemoryImportAdapter, sampleFile } from "@/components/ui/some-uiux/blocks/crm/import-core";
import type { SourceColumn, TargetField } from "@/components/ui/some-uiux/blocks/crm/import-core";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

const STAGES: ImportContactsStage[] = ["upload", "map-columns", "review", "owners", "import"];

/**
 * The backend, scripted in memory: the demo team, a few contacts that are already there, a lookup that takes a
 * moment, a job that writes at a visible pace, two contacts it refuses, and an undo.
 */
const backend = () =>
  createMemoryImportAdapter({
    pace: 12,
    latency: 260,
    teammateEdits: () => false,
    refuse: (values) => {
      if (values.email?.toLowerCase() === "uma.dubois@nook.example") return "The mail server for this domain refuses new contacts.";
      if (values.phone?.replace(/\D/g, "") === "14155552116") return "A contact with this phone was added a moment ago by another import.";
      return null;
    },
  });

/** Create a field: a text field named after the column. The flow keeps its key unique. */
const fieldFor = (column: SourceColumn): TargetField => ({
  key: `custom_${column.header.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "field"}`,
  label: column.header,
  type: "text",
});

/** The journey opened at `start` (0 upload, 1 map columns, 2 review, 3 owners, 4 import) with the sample file read. */
export function ImportContactsDemo({ start }: { start: number }) {
  // A fresh backend, and a fresh flow, on each Restart.
  const [round, setRound] = useState(0);
  const [adapter, setAdapter] = useState(backend);
  const [source, setSource] = useState<File | undefined>(() => sampleFile("tradeShow"));
  const [said, setSaid] = useState("");
  const opening = STAGES[Math.min(Math.max(Math.trunc(start) || 0, 0), STAGES.length - 1)];

  const restart = () => {
    setSource(sampleFile("tradeShow"));
    setSaid("");
    setAdapter(backend());
    setRound((r) => r + 1);
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[62rem] px-4 py-8 sm:px-6 sm:py-10">
        <ImportContactsFlow
          key={round}
          adapter={adapter}
          source={source}
          defaultStage={opening}
          sample={
            <>
              No file at hand? Try{" "}
              <Button variant="quiet" size="sm" className="px-[4.5px]" onClick={() => setSource(sampleFile("tradeShow"))}>
                trade-show leads
              </Button>
            </>
          }
          onClear={() => setSource(undefined)}
          onCreateField={fieldFor}
          onResult={(r) => setSaid(`Imported ${r.created + r.updated} contacts; ${r.failed.length} refused.`)}
          onUndone={(u) => setSaid(`Undone: ${u.removed} removed, ${u.restored} put back.`)}
          onDone={(r) => setSaid(r ? `Opened the contacts with ${r.createdIds.length} new.` : "Back to the contacts.")}
        />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <span className="min-w-0 text-[12.5px] text-muted-foreground [overflow-wrap:anywhere]" aria-live="polite">
            {said}
          </span>
          <Button variant="secondary" size="sm" className="ml-auto" onClick={restart}>
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
