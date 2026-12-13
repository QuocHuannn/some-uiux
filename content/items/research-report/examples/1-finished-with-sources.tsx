"use client";

import { useState } from "react";
import { ResearchReport, type ReportSection } from "@/components/ui/some-uiux/research-report/research-report";

export const title = "Finished, with sources";

const SECTIONS: ReportSection[] = [
  {
    id: "cost",
    heading: "What the move would cost",
    state: "done",
    preview: "About $18,000 in engineering time and two weeks of running both systems side by side.",
    sourceList: [
      { title: "Infra budget, fiscal year", site: "Finance wiki", url: "https://example.com/budget" },
      { title: "Migration estimate v2", site: "Planning doc", url: "https://example.com/estimate" },
    ],
  },
  {
    id: "risk",
    heading: "What could go wrong",
    state: "done",
    preview: "The nightly export job is the only part with no tests. Everything else has a rollback.",
    sourceList: [{ title: "Incident review, March", site: "Postmortems", url: "https://example.com/review" }],
  },
  { id: "plan", heading: "A plan in three steps", state: "done", preview: "Copy, mirror writes for a week, then switch reads behind a flag.", sources: 3 },
];

export default function FinishedExample() {
  const [log, setLog] = useState("");
  return (
    <div className="mx-auto flex w-full max-w-[600px] flex-col gap-3 py-4">
      <ResearchReport title="Should we move the database this quarter?" sections={SECTIONS} meta="Took 6 min" onOpen={() => setLog("onOpen()")} />
      <p className="min-h-5 font-mono text-[12px] text-muted-foreground">{log}</p>
    </div>
  );
}
