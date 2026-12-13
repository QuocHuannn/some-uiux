"use client";

import { useEffect, useRef, useState } from "react";
import { PullRequestBar } from "@/components/ui/some-uiux/pull-request-bar/pull-request-bar";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { STATES } from "../data";

export const title = "Pull Request Bar";

export default function PullRequestBarExample() {
  const [which, setWhich] = useState("failing");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [opened, setOpened] = useState("");
  const refreshes = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const refresh = () => {
    setLoading(true);
    refreshes.current += 1;
    const fail = refreshes.current % 2 === 0;
    timer.current = setTimeout(() => {
      setLoading(false);
      setError(fail ? "Could not reach the git host (timed out after 10 s). The status below may be out of date." : null);
    }, 900);
  };

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-3 py-4">
      <PullRequestBar data={STATES[which]!.data} loading={loading} error={error} onRefresh={refresh} onDismissError={() => setError(null)} onNavigate={(url, action) => setOpened(`${action}: ${url}`)} />
      <p role="status" className="min-h-5 truncate font-mono text-[12px] text-muted-foreground">
        {opened ? `Would open ${opened}` : "Links go through onNavigate here, so nothing leaves the page."}
      </p>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl aria-label="Pull request state" size="sm" value={which} onValueChange={setWhich} options={Object.entries(STATES).map(([value, { label }]) => ({ value, label }))} />
          </PanelRow>
        </PanelControls>
        <p className="text-[12.5px] text-muted-foreground">Every second refresh fails, to show the error line.</p>
      </ExamplePanel>
    </div>
  );
}
