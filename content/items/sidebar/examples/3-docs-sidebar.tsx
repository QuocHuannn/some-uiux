"use client";

import { useState, type MouseEvent } from "react";
import { DocsSidebar, type DocsFilter, type DocsSection } from "@/components/ui/some-uiux/blocks/sidebar/sidebar-docs";

export const title = "Docs sidebar";
export const flush = true;

const glyph = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const SECTIONS: DocsSection[] = [
  {
    id: "guides",
    label: "Guides",
    icon: glyph("M6 2.5h5.5a1 1 0 0 1 1 1V10a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1zM3.5 5v7a1 1 0 0 0 1 1H10"),
    pages: [
      { id: "quickstart", label: "Quickstart", href: "#/guides/quickstart" },
      { id: "concepts", label: "Concepts", href: "#/guides/concepts" },
    ],
  },
  {
    id: "api",
    label: "API",
    icon: glyph("M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5"),
    categories: [
      {
        id: "agents",
        label: "Agents",
        pages: [
          { id: "create", label: "Create an agent", href: "#/api/create" },
          { id: "run", label: "Run an agent", href: "#/api/run" },
          { id: "handoffs", label: "Handoffs", href: "#/api/handoffs", pro: true },
        ],
      },
      {
        id: "tools",
        label: "Tools",
        pages: [
          { id: "define", label: "Define a tool", href: "#/api/define" },
          { id: "call", label: "Call a tool", href: "#/api/call", isNew: true },
          { id: "approvals", label: "Approvals", href: "#/api/approvals", pro: true },
        ],
      },
    ],
  },
];

const FILTERS: DocsFilter[] = [
  { id: "all", label: "All", match: () => true },
  { id: "free", label: "Free", match: (p) => !p.pro },
  { id: "pro", label: "Pro", match: (p) => !!p.pro },
  { id: "new", label: "New", match: (p) => !!p.isNew, expand: true, dot: "#10b981" },
];

export default function DocsSidebarExample() {
  const [current, setCurrent] = useState("run");
  const pick = (e: MouseEvent) => {
    const a = (e.target as Element).closest?.("a[href]");
    if (!a) return;
    e.preventDefault();
    const href = a.getAttribute("href") ?? "";
    for (const s of SECTIONS) for (const p of [...(s.pages ?? []), ...(s.categories ?? []).flatMap((c) => c.pages)]) if (p.href === href) setCurrent(p.id);
  };
  return (
    <div onClickCapture={pick} className="p-4">
      <div className="flex h-[520px] overflow-hidden rounded-xl border bg-background">
        <div className="w-[260px] shrink-0 border-r py-4 pl-4 [&>*]:w-full">
          <DocsSidebar sections={SECTIONS} current={current} filters={FILTERS} chips={3} onSearch={() => {}} label="Docs example" />
        </div>
        <div className="flex flex-1 flex-col gap-3 p-6 pt-[25px]">
          <div className="h-7 w-1/2 rounded-md bg-muted" />
          <div className="h-4 w-full rounded bg-muted/60" />
          <div className="h-4 w-4/5 rounded bg-muted/60" />
          <div className="mt-2 h-40 rounded-xl border bg-card" />
        </div>
      </div>
    </div>
  );
}
