"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PageHeader } from "@/components/ui/some-uiux/blocks/page-header/page-header";
import { TabsContent } from "@/components/ui/some-uiux/tabs";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { useAgentRun } from "@/lib/some-uiux/run";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Page Header";
export const flush = true;

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Rocket = <svg {...svg}><path d="M9.5 3.5c1.5-1.4 3-1.7 4-1.5.2 1-.1 2.5-1.5 4L9 9.5 6.5 7zM6.5 7 4 7.5 2.5 9l2.5.5M9 9.5 8.5 12 7 13.5 6.5 11M4.5 11.5c-.8.3-1.5 1-1.8 2 1-.3 1.7-1 2-1.8" /></svg>;
const Bell = <svg {...svg}><path d="M4 11V7a4 4 0 0 1 8 0v4l1 1.5H3zM6.5 14h3" /></svg>;
const Share = <svg {...svg}><path d="M8 10V2.5M5 5.25 8 2.25l3 3M3.5 8.5v3.75c0 .7.55 1.25 1.25 1.25h6.5c.7 0 1.25-.55 1.25-1.25V8.5" /></svg>;
const Download = <svg {...svg}><path d="M8 2.5V10M5 7.25 8 10.25l3-3M3.5 12.5h9" /></svg>;
const Plus = <svg {...svg}><path d="M8 3v10M3 8h10" /></svg>;
const List = <svg {...svg}><path d="M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.01M2.5 8h.01M2.5 12h.01" /></svg>;
const Doc = <svg {...svg}><path d="M4 2.5h5l3 3v8H4zM9 2.5v3h3" /></svg>;

const ISSUES = [
  ["Pricing page shows the old annual discount", "PRC-140"],
  ["Usage meter rounds credits down", "PRC-141"],
  ["Onboarding checklist skips the invite step", "PRC-142"],
  ["CSV export drops the currency column", "PRC-143"],
  ["Plan switch email has a broken link", "PRC-144"],
  ["Seat count lags after removing a member", "PRC-145"],
  ["Trial banner overlaps the composer on mobile", "PRC-146"],
  ["Invoice PDF uses the wrong tax ID", "PRC-147"],
];
const STEPS = ["Fetched pricing pages", "Parsed plan tables", "Compared seat prices", "Drafted summary", "Fetched pricing pages", "Parsed plan tables", "Compared seat prices", "Drafted summary"];

function Row({ dot, children, end, card }: { dot: string; children: ReactNode; end: string; card?: boolean }) {
  return (
    <li className={card ? "flex items-center gap-[11px] rounded-[10px] border border-border px-[11px] py-[8.5px] text-[13px]" : "flex items-center gap-3.5 border-b border-border px-[15px] py-2.5 text-[13px] last:border-b-0"}>
      <span className={`size-2 flex-none rounded-full ${dot}`} />
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <span className="flex-none text-[11.5px] text-muted-foreground">{end}</span>
    </li>
  );
}

const List_ = ({ children, card }: { children: ReactNode; card?: boolean }) => (
  <ul className={card ? "mt-4 mb-5 grid gap-[7px]" : "mt-4 mb-5 overflow-hidden rounded-[12px] border border-border"}>{children}</ul>
);

export default function PageHeaderExample() {
  const [width, setWidth] = useState("full");
  const scrollA = useRef<HTMLDivElement>(null);
  const scrollB = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const run = useAgentRun();

  useEffect(() => {
    const agents = [
      { id: "a", label: "Orchestrator", model: "Atlas Max 5" },
      { id: "b", label: "Researcher", model: "Lumen 2 Pro" },
      { id: "c", label: "Writer", model: "Atlas 5" },
      { id: "d", label: "Coder", model: "Nova 5" },
    ];
    run.emit(agents.map((a) => ({ type: "actor" as const, actor: { ...a, type: "agent" as const, state: "busy" as const, spend: 0.13 } })));
    let spend = 0.13;
    const t = setInterval(() => {
      if (paused) return;
      spend += 0.005;
      run.emit(agents.map((a) => ({ type: "actor" as const, actor: { ...a, type: "agent" as const, state: "busy" as const, spend } })));
    }, 1000);
    return () => clearInterval(t);
  }, [run, paused]);

  const card = "mx-auto h-[462px] w-full overflow-y-auto rounded-2xl border border-border bg-card px-5 transition-[max-width] duration-300 ease-out";
  const w = width === "full" ? "max-w-none" : width === "520" ? "max-w-[520px]" : "max-w-[420px]";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-[30px] px-4 pt-[23px] pb-6">
      <div ref={scrollA} className={`${card} ${w}`}>
        <PageHeader
          scrollContainer={scrollA}
          breadcrumbs={[{ label: "Acme", href: "#" }, { label: "Projects", href: "#" }, { label: "Pricing v3" }]}
          icon={Rocket}
          title="Pricing v3"
          titleText="Pricing v3"
          status={{ label: "On track", tone: "success" }}
          description="New plans, a usage meter and a cleaner upgrade flow, shipping before the Q3 board meeting."
          owner={{ label: "Mira Okafor" }}
          members={["Mira Okafor", "Jon Lee", "Priya Rao", "Tomas Berg", "Ana Diaz", "Kofi Mensah"].map((label) => ({ label }))}
          due="Sep 30"
          meta={[{ id: "team", label: "Team", content: "Growth" }]}
          progress={{ segments: [{ value: 24, tone: "success", label: "Done" }, { value: 7, tone: "info", label: "In progress" }], total: 39, unit: "issues", label: "Issues done" }}
          tabs={[{ value: "issues", label: "Issues", icon: List }, { value: "docs", label: "Docs", icon: Doc, count: 6 }, { value: "updates", label: "Updates" }, { value: "settings", label: "Settings" }]}
          primaryAction={{ id: "new", label: "New issue", icon: Plus }}
          actions={[
            { id: "follow", label: "Follow", icon: Bell, onSelect: () => "Following" },
            { id: "share", label: "Share", icon: Share },
            { id: "export", label: "Export", icon: Download },
          ]}
          moreActions={[{ id: "archive", label: "Archive project" }, { id: "duplicate", label: "Duplicate" }]}
        >
          <TabsContent value="issues">
            <List_>
              {ISSUES.map(([t, id]) => (
                <Row key={id} dot="bg-emerald-600" end={id}>
                  {t}
                </Row>
              ))}
            </List_>
          </TabsContent>
        </PageHeader>
      </div>
      <div ref={scrollB} className={`${card} max-w-none`}>
        <PageHeader
          scrollContainer={scrollB}
          variant="run"
          run={run}
          paused={paused}
          breadcrumbs={[{ label: "Runs", href: "#" }, { label: "Competitor pricing digest" }]}
          title="Competitor pricing digest"
          titleText="Competitor pricing digest"
          description="Collects competitor prices, compares them with ours and posts a summary to #pricing."
          onPause={() => (setPaused(true), "Paused")}
          onResume={() => (setPaused(false), "Resumed")}
          onStop={() => "Stopped"}
          onShare={() => "Link copied"}
          tabs={[{ value: "activity", label: "Activity" }, { value: "output", label: "Output" }, { value: "logs", label: "Logs" }]}
        >
          <TabsContent value="activity">
            <List_ card>
              {STEPS.map((t, i) => (
                <Row card key={i} dot={i === 0 ? "bg-sky-500" : "bg-emerald-500"} end={`${3 + i * 7}s ago`}>
                  {t}
                </Row>
              ))}
            </List_>
          </TabsContent>
        </PageHeader>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Container">
            <SegmentedControl aria-label="Container" size="sm" value={width} onValueChange={setWidth} options={[{ value: "full", label: "Full" }, { value: "520", label: "520px" }, { value: "420", label: "420px" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
