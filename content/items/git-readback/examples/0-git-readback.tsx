"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ForcePushReadback, type RemoteCommit } from "@/components/ui/some-uiux/git-readback/git-readback";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Git Readback";
export const flush = true;

const PROTECTION = [
  { value: "off", label: "Off" },
  { value: "on", label: "feature/*" },
];
const REMOTE = [
  { value: "seen", label: "As you saw it" },
  { value: "moved", label: "A teammate pushed" },
];
const OUTCOMES = [
  { value: "ok", label: "Succeeds" },
  { value: "fail", label: "Fails" },
];

const TIPS = ["3f9c2b7e1d4a6058b3c7e2f1a9d8c6b5e4f3a2d1", "b81e04c9a2f37d65e1c0b9a8f7e6d5c4b3a2f190"];
const HOUR = 3_600_000;

/** Commits on the remote that the rewritten branch no longer has, newest first. Dates are offsets from mount. */
const lostAt = (now: number, extra: boolean): RemoteCommit[] => [
  ...(extra ? [{ sha: "b81e04c", message: "Handle empty line items in the PDF footer", author: { name: "Priya Nair", email: "priya@fernhill.co" }, date: now - 0.1 * HOUR }] : []),
  { sha: "e2d4a91", message: "Render currency per invoice locale", author: { name: "Dana Whitfield", email: "dana@fernhill.co" }, date: now - 3 * HOUR },
  { sha: "7c1f3b8", message: "Snapshot tests for multi-page invoices\n\nCo-authored-by: Tomás Ruiz <tomas@fernhill.co>", author: { name: "Dana Whitfield", email: "dana@fernhill.co" }, date: now - 20 * HOUR },
  { sha: "41ab0e6", message: "Embed the brand font subset", author: { name: "Dana Whitfield", email: "dana@fernhill.co" }, date: now - 30 * HOUR },
];

export default function GitReadbackExample() {
  const [now] = useState(() => Date.parse("2026-12-20T09:00:00Z"));
  const [moved, setMoved] = useState(false);
  const [protection, setProtection] = useState("off");
  const [outcome, setOutcome] = useState("ok");
  const [note, setNote] = useState("");

  return (
    <div className="mx-auto grid w-full max-w-[600px] justify-items-center gap-3 px-4 py-10">
      <ForcePushReadback
        branch="feature/invoice-pdf"
        remoteSha={TIPS[moved ? 1 : 0]}
        lost={lostAt(now, moved)}
        me={{ names: ["Dana Whitfield"], emails: ["dana@fernhill.co"] }}
        protectedBranches={protection === "on" ? ["main", "feature/*"] : ["main"]}
        otherBranches={["feature/invoice-pdf-v2", "main"]}
        onConfirm={({ command }) => {
          const { promise, resolve, reject } = Promise.withResolvers<void>();
          setNote("");
          window.setTimeout(() => {
            if (outcome === "fail") {
              setNote("The push was rejected: the remote moved. Nothing was overwritten.");
              return reject(new Error("rejected"));
            }
            setNote(`Ran ${command}`);
            resolve();
          }, 1000);
          return promise;
        }}
        onCancel={() => setNote("Cancelled. Nothing was pushed.")}
      />
      <p role="status" className="min-h-5 w-full max-w-xl font-mono text-[12px] text-muted-foreground [overflow-wrap:anywhere]">
        {note}
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Remote tip">
            <SegmentedControl aria-label="Remote tip" size="sm" options={REMOTE} value={moved ? "moved" : "seen"} onValueChange={(v) => setMoved(v === "moved")} />
          </PanelRow>
          <PanelRow label="Protected">
            <SegmentedControl aria-label="Protected branches" size="sm" options={PROTECTION} value={protection} onValueChange={setProtection} />
          </PanelRow>
          <PanelRow label="Push">
            <SegmentedControl aria-label="Push result" size="sm" options={OUTCOMES} value={outcome} onValueChange={setOutcome} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
