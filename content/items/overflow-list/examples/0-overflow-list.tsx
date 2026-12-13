"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge } from "@/components/ui/some-uiux/badge";
import { OverflowList } from "@/components/ui/some-uiux/overflow-list/overflow-list";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Overflow List";

const PEOPLE = [
  { name: "Ana Costa", role: "Owner", src: "/demo/avatars/ana-costa.svg" },
  { name: "Lena Fischer", role: "Reviewer", src: "/demo/avatars/lena-fischer.svg" },
  { name: "Ivo Brandt", role: "Reviewer", src: "/demo/avatars/ivo-brandt.svg" },
  { name: "Maya Okafor", role: "Editor", src: "/demo/avatars/maya-okafor.svg" },
  { name: "Priya Nair", role: "Editor", src: "/demo/avatars/priya-nair.svg" },
  { name: "Jonas Berg", role: "Viewer", src: "/demo/avatars/jonas-berg.svg" },
  { name: "Aiko Tanaka", role: "Viewer", src: "/demo/avatars/aiko-tanaka.svg" },
  { name: "Tomas Ortega", role: "Viewer", src: "/demo/avatars/tomas-ortega.svg" },
  { name: "Linh Tran", role: "Viewer", src: "/demo/avatars/linh-tran.svg" },
  { name: "Leo Duarte", role: "Viewer", src: "/demo/avatars/leo-duarte.svg" },
  { name: "Sana Whitfield", role: "Viewer", src: "/demo/avatars/sana-whitfield.svg" },
  { name: "Theo Lindqvist", role: "Viewer", src: "/demo/avatars/theo-lindqvist.svg" },
];

const TAGS = ["retrieval", "evals", "support", "billing", "latency", "guardrails", "fine-tuning", "embeddings", "rate limits", "onboarding", "pricing", "observability"];

const WIDTH = { full: "w-full", wide: "w-[72%]", narrow: "w-[44%]" } as const;

export default function OverflowListExample() {
  const [width, setWidth] = useState<keyof typeof WIDTH>("wide");
  const [lines, setLines] = useState("1");

  return (
    <div className="mx-auto grid w-full max-w-[600px] gap-4">
      <section className={`${WIDTH[width]} grid min-w-0 gap-2.5 rounded-xl border bg-card p-4 transition-[width] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none`}>
        <h3 className="text-[13px] font-medium">Reviewers</h3>
        <OverflowList
          variant="stack"
          label="Reviewers"
          itemSize={44}
          items={PEOPLE}
          getLabel={(p) => p.name}
          renderItem={(p) => <Avatar label={p.name} src={p.src} size="lg" shape="circle" />}
          renderListItem={(p) => (
            <>
              <Avatar label={p.name} src={p.src} size="sm" shape="circle" decorative />
              <span className="min-w-0 flex-1 truncate">{p.name}</span>
              <span className="text-[12px] text-muted-foreground">{p.role}</span>
            </>
          )}
        />
        <h3 className="mt-2 text-[13px] font-medium">Topics</h3>
        <OverflowList
          label="Topics"
          lines={Number(lines)}
          items={TAGS}
          getLabel={(t) => t}
          renderItem={(t) => <Badge>{t}</Badge>}
        />
      </section>

      <section className={`${WIDTH[width]} grid min-w-0 gap-2.5 rounded-xl bg-[linear-gradient(135deg,color-mix(in_srgb,var(--chart-1)_55%,var(--card)),color-mix(in_srgb,var(--chart-3)_55%,var(--card)))] p-4 transition-[width] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none`}>
        <h3 className="text-[13px] font-medium">On a tinted surface</h3>
        <OverflowList
          variant="stack"
          label="Watching this run"
          max={4}
          items={PEOPLE.slice(3)}
          getLabel={(p) => p.name}
          renderItem={(p) => <Avatar label={p.name} src={p.src} size="md" shape="circle" />}
        />
      </section>

      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Width">
            <SegmentedControl
              aria-label="Width"
              size="sm"
              value={width}
              onValueChange={(v) => setWidth(v as keyof typeof WIDTH)}
              options={[
                { value: "full", label: "Full" },
                { value: "wide", label: "72%" },
                { value: "narrow", label: "44%" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Topic lines">
            <SegmentedControl
              aria-label="Topic lines"
              size="sm"
              value={lines}
              onValueChange={setLines}
              options={[
                { value: "1", label: "One" },
                { value: "2", label: "Two" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
