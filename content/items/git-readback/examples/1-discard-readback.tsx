"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { DiscardReadback, type StashEntry } from "@/components/ui/some-uiux/git-readback/git-readback";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Discard readback";
export const flush = true;

const COMMANDS = [
  { value: "git reset --hard origin/main", label: "reset --hard" },
  { value: "git clean -fdx", label: "clean -fdx" },
  { value: "git checkout -- src/invoice", label: "checkout --" },
  { value: "git stash drop stash@{0}", label: "stash drop" },
];
/** Agents often chain commands; the readback must not read only the first and call the rest safe. */
const LINES = [
  { value: "", label: "One command" },
  { value: " && git clean -fd", label: "Then git clean -fd" },
];

/** `git status --porcelain=v2 --branch --ignored` for a working copy mid-feature. */
const STATUS = [
  "# branch.head feature/invoice-pdf",
  "# branch.upstream origin/feature/invoice-pdf",
  "# branch.ab +2 -0",
  "1 .M N... 100644 100644 100644 6a1f0c2 6a1f0c2 src/invoice/render.ts",
  "1 M. N... 100644 100644 100644 9b2e4d1 0c7a3f8 src/invoice/totals.ts",
  "1 A. N... 000000 100644 100644 0000000 e41b9a7 src/invoice/pdf-fonts.ts",
  "1 .M N... 100644 100644 100644 2d8c6e0 2d8c6e0 docs/invoices.md",
  "? notes/pdf-edge-cases.md",
  "? scratch/",
  "! .env.local",
  "! certs/dev-signing.pem",
  "! node_modules/",
  "! dist/",
].join("\n");
const NUMSTAT = ["14\t3\tsrc/invoice/render.ts", "6\t6\tsrc/invoice/totals.ts", "48\t0\tsrc/invoice/pdf-fonts.ts", "2\t1\tdocs/invoices.md"].join("\n");
const COMMITS = ["e2d4a91 Render currency per invoice locale", "7c1f3b8 Snapshot tests for multi-page invoices", "41ab0e6 Embed the brand font subset", "0d93c55 Merge main into feature/invoice-pdf"].join("\n");
const STASHES: StashEntry[] = [
  { ref: "stash@{0}", sha: "4e1fb07a92c3d58e61f0a7b4c2d9e8f1a3b5c7d9", message: "WIP on feature/invoice-pdf: draft footer layout", files: [{ path: "src/invoice/footer.ts", added: 31, removed: 4 }, { path: "src/invoice/render.ts", added: 5, removed: 2 }] },
  { ref: "stash@{1}", message: "WIP on main: try a new date helper", files: [{ path: "src/lib/dates.ts", added: 12, removed: 9 }] },
];

const later = (ms: number) => {
  const { promise, resolve } = Promise.withResolvers<void>();
  window.setTimeout(resolve, ms);
  return promise;
};

export default function DiscardReadbackExample() {
  const [command, setCommand] = useState(COMMANDS[0].value);
  const [tail, setTail] = useState("");
  const [note, setNote] = useState("");
  return (
    <div className="mx-auto grid w-full max-w-[600px] justify-items-center gap-3 px-4 py-10">
      <DiscardReadback
        command={command + tail}
        status={STATUS}
        numstat={NUMSTAT}
        commits={COMMITS}
        stashes={STASHES}
        onStash={async (stash) => {
          await later(800);
          setNote(`Ran ${stash}`);
        }}
        onConfirm={async (run) => {
          await later(900);
          setNote(`Ran ${run}`);
        }}
        onCancel={() => setNote("Cancelled. Nothing ran.")}
      />
      <p role="status" className="min-h-5 w-full max-w-xl font-mono text-[12px] text-muted-foreground [overflow-wrap:anywhere]">
        {note}
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Command">
            <SegmentedControl
              aria-label="Command"
              size="sm"
              options={COMMANDS}
              value={command}
              onValueChange={(next) => {
                setCommand(next);
                setNote("");
              }}
            />
          </PanelRow>
          <PanelRow label="Line">
            <SegmentedControl
              aria-label="Line"
              size="sm"
              options={LINES}
              value={tail}
              onValueChange={(next) => {
                setTail(next);
                setNote("");
              }}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
