"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Fetched on demand";

const OUTCOMES = [
  { value: "ok", label: "Succeeds" },
  { value: "fail", label: "Fails" },
];

export default function FetchedOnDemandExample() {
  const [outcome, setOutcome] = useState("ok");
  const [copies, setCopies] = useState(0);

  /** The secret is only fetched when someone asks to copy it, like a request to the server. */
  const fetchSecret = () => {
    const { promise, resolve, reject } = Promise.withResolvers<string>();
    const fails = outcome === "fail";
    window.setTimeout(() => (fails ? reject(new Error("offline")) : resolve("su_live_demo_7c2e91f04a3bNb5")), 700);
    return promise;
  };

  return (
    <>
      <div className="mx-auto grid w-full max-w-md gap-3 p-4 sm:p-6">
        <div className="flex min-w-0 items-center gap-3 rounded-[12px] bg-card p-3 shadow-[0_0_0_1px_var(--border)]">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-medium">Production key for the support agent workspace</p>
            {/* Short dots, so the suffix that tells keys apart never truncates away. */}
            <p className="font-mono text-[12px] whitespace-nowrap text-muted-foreground">su_live_••••3bNb5</p>
          </div>
          <CopyButton value={fetchSecret} label="Copy secret key" copiedLabel="Key copied" failedLabel="Not copied" onCopy={() => setCopies((n) => n + 1)} />
        </div>
        <p className="text-[12.5px] text-muted-foreground tabular-nums">
          {copies === 0 ? "The key is fetched only when copied. Press again to retry after a failure." : `Copied ${copies} ${copies === 1 ? "time" : "times"} this session.`}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next fetch">
            <SegmentedControl aria-label="Next fetch" size="sm" value={outcome} onValueChange={setOutcome} options={OUTCOMES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
