"use client";

import { useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Tag, TagGroup, type TagItem } from "@/components/ui/some-uiux/tag";

export const title = "Tag";
export const flush = true;

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;
const FileIcon = () => (
  <svg {...svg} strokeWidth="1.4">
    <path d="M4 1.8h5l3 3v8.4H4z M9 1.8v3h3" />
  </svg>
);

/** A tiny round brand mark, drawn inline. */
function Mark({ children, className }: { children?: ReactNode; className: string }) {
  return <span className={`grid size-full place-items-center text-[8px] font-bold leading-none ${className}`}>{children}</span>;
}
const Atlas = <Mark className="bg-amber-600 text-white">A</Mark>;
const Ticketry = <Mark className="bg-indigo-600 text-white">T</Mark>;
const Huddle = <Mark className="bg-violet-700 text-white">H</Mark>;
const Pagebook = <Mark className="bg-foreground text-background">P</Mark>;
const Forge = <Mark className="bg-foreground text-background">F</Mark>;
const Nova = <Mark className="bg-foreground text-background">N</Mark>;
const Noor = <Avatar label="Noor Haddad" size="xs" decorative />;

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-[11px]">
      <div className="text-xs text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}

const REMOVABLE: TagItem[] = [
  { id: "pdf", label: "pricing.pdf", icon: <FileIcon /> },
  { id: "launch", label: "#launch", avatar: Huddle },
  { id: "roadmap", label: "Q3 roadmap", avatar: Pagebook },
  { id: "pr", label: "PR #482", avatar: Forge },
  { id: "noor", label: "Noor Haddad", avatar: Noor },
];
const FILTERS: TagItem[] = [
  { id: "running", label: "Running", tone: "info", dot: true, count: 3 },
  { id: "needs", label: "Needs you", tone: "warning", dot: true, count: 1 },
  { id: "done", label: "Done", tone: "success", dot: true, count: 12 },
  { id: "failed", label: "Failed", tone: "danger", dot: true, count: 0, disabled: true },
];
const MODELS: TagItem[] = [
  { id: "atlas-max", label: "Atlas Max 5", avatar: Atlas },
  { id: "atlas", label: "Atlas 5", avatar: Atlas },
  { id: "nova", label: "Nova 5", avatar: Nova },
];
const MANY: TagItem[] = ["Design", "Research", "Pricing", "Infra", "Support", "Legal", "Data", "Growth"].map((label) => ({ id: label, label }));

export default function TagExample() {
  const [items, setItems] = useState(REMOVABLE);
  return (
    <div className="flex flex-col items-center gap-[29px] px-4 pt-[41px] pb-10">
      <Section label="Tones, dot, icon, avatar, count, remove">
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <Tag>Draft</Tag>
          <Tag tone="accent" dot>
            Agent
          </Tag>
          <Tag tone="success" dot count={12}>
            Done
          </Tag>
          <Tag icon={<FileIcon />}>brief.md</Tag>
          <Tag avatar={Atlas}>Atlas Max 5</Tag>
          <Tag avatar={Ticketry} onRemove={() => undefined}>
            ENG-311
          </Tag>
        </div>
      </Section>
      <Section label="Removable group: ← → to move, Delete to remove">
        <TagGroup aria-label="Attachments" items={items} onRemove={(ids) => setItems((xs) => xs.filter((x) => !ids.includes(x.id)))} />
      </Section>
      <Section label="Multiple selection (filters)">
        <TagGroup aria-label="Run filters" items={FILTERS} selectionMode="multiple" defaultValue={["running", "needs"]} />
      </Section>
      <Section label="Single selection, small">
        <TagGroup aria-label="Model" items={MODELS} selectionMode="single" size="sm" defaultValue={["atlas"]} />
      </Section>
      <Section label="max={4}">
        <TagGroup aria-label="Topics" items={MANY} max={4} />
      </Section>
    </div>
  );
}
