"use client";

import { useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge, BadgeGroup } from "@/components/ui/some-uiux/badge";

export const title = "Badge";
export const flush = true;

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col items-center gap-[7px]">
      <h3 className="text-[12px] leading-5 font-normal text-muted-foreground">{label}</h3>
      <div className="flex flex-wrap items-center justify-center gap-2">{children}</div>
    </section>
  );
}

const Bolt = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M9 1.75 3.5 9H8l-1 5.25L12.5 7H8z" />
  </svg>
);

export default function BadgeExample() {
  const [filter, setFilter] = useState<"running" | "failed" | null>(null);
  const [tags, setTags] = useState(["Beta", "Internal", "Read-only"]);
  const toggle = (f: "running" | "failed") => setFilter((cur) => (cur === f ? null : f));

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-[27px] px-4 pt-[47px] pb-11">
      <Section label="Soft, with a dot">
        <Badge>Neutral</Badge>
        <Badge tone="accent">Accent</Badge>
        <Badge tone="info">Info</Badge>
        <Badge tone="success" dot>Done</Badge>
        <Badge tone="warning" dot>Needs you</Badge>
        <Badge tone="danger" dot>Failed</Badge>
      </Section>

      <Section label="Outline and solid">
        <Badge variant="outline">v1.4.0</Badge>
        <Badge variant="outline" tone="accent">Beta</Badge>
        <Badge variant="solid" tone="accent">New</Badge>
        <Badge variant="solid" tone="danger">3</Badge>
      </Section>

      <Section label="Sizes and shapes">
        <Badge tone="accent" size="sm">sm</Badge>
        <Badge tone="accent">md</Badge>
        <Badge tone="accent" size="lg">lg</Badge>
        <Badge tone="success" dot shape="pill" size="sm">sm pill</Badge>
        <Badge tone="success" dot shape="pill">md pill</Badge>
        <Badge tone="success" dot shape="pill" size="lg">lg pill</Badge>
      </Section>

      <Section label="Icon, model logo, avatar">
        <Badge tone="warning" icon={<Bolt />}>Auto-run</Badge>
        <Badge variant="outline" icon={<span aria-hidden="true" className="grid size-3.5 place-items-center rounded-[3px] bg-[#c2410c] text-[9px] leading-none font-semibold text-white before:content-['A']" />}>Atlas 5</Badge>
        <Badge variant="outline" shape="pill" size="lg" icon={<span aria-hidden="true" className="grid size-4 place-items-center rounded-full bg-[#0f766e] text-[9px] leading-none font-semibold text-white before:content-['N']" />}>Nova 5</Badge>
        <Badge shape="pill" size="lg" icon={<Avatar label="Noor Haddad" size="xs" shape="circle" decorative src="/demo/avatars/ana-costa.svg" />}>Noor</Badge>
      </Section>

      <Section label="Clickable (a button) and removable (×)">
        <Badge tone="info" dot onClick={() => toggle("running")} aria-pressed={filter === "running"}>Running</Badge>
        <Badge tone="danger" dot onClick={() => toggle("failed")} aria-pressed={filter === "failed"}>Failed</Badge>
        {tags.map((t) => (
          <Badge key={t} variant="outline" onRemove={() => setTags((cur) => cur.filter((x) => x !== t))}>
            {t}
          </Badge>
        ))}
      </Section>

      <Section label="Group with overflow (hover or focus +3, click to show all)">
        <BadgeGroup max={3} aria-label="Tags">
          <Badge variant="outline">research</Badge>
          <Badge variant="outline">pricing</Badge>
          <Badge variant="outline">eval</Badge>
          <Badge variant="outline">brief</Badge>
          <Badge variant="outline">weekly</Badge>
          <Badge variant="outline">draft</Badge>
        </BadgeGroup>
      </Section>

      <p aria-live="polite" className="text-center text-[12px] leading-5 text-muted-foreground">
        {filter ? `Showing ${filter} runs` : "Showing all runs"}
      </p>
    </div>
  );
}
