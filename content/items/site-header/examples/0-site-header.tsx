"use client";

import { useState, type ReactNode } from "react";
import { AnnouncementBar } from "@/components/ui/some-uiux/blocks/site/announcement-bar";
import { SiteHeader, type NavEntry } from "@/components/ui/some-uiux/blocks/site/site-header";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Site header";
export const flush = true;

export const Brand = () => (
  <span className="flex items-center gap-2 text-[15px] font-semibold">
    <span className="grid size-6 place-items-center rounded-md bg-foreground text-background">
      <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true">
        <path d="M8 1.5 14.5 8 8 14.5 1.5 8z" />
      </svg>
    </span>
    Northwind
  </span>
);

export function Page({ children }: { children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 px-6 py-12">
      <div className="h-7 w-104 max-w-full rounded-md bg-muted" />
      <div className="h-4 w-144 max-w-full rounded bg-muted/60" />
      <div className="mt-4 grid grid-cols-3 gap-4">
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className="h-28 rounded-xl border bg-card" />
        ))}
      </div>
      {children}
    </div>
  );
}

const item = (label: string, description: string) => ({ label, description, href: `#/${label.toLowerCase().replace(/ /g, "-")}` });

const NAV: NavEntry[] = [
  {
    kind: "mega",
    label: "Product",
    groups: [
      { title: "Build", items: [item("Agents", "Plan, run and review work"), item("Workflows", "Chain agents with approvals")] },
      { title: "Observe", items: [item("Evals", "Score every release"), item("Traces", "See each step of a run")] },
    ],
  },
  { kind: "dropdown", label: "Templates", items: [item("Support desk", "Triage and reply"), item("Research", "Sources in, brief out")] },
  { kind: "dropdown", label: "Resources", items: [item("Docs", "Guides and reference"), item("Blog", "Notes from the team"), item("Changelog", "What shipped")] },
  { label: "Pricing", href: "#/pricing" },
  { label: "Customers", href: "#/customers" },
];

export default function SiteHeaderExample() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [bar, setBar] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  return (
    <>
      <div className="px-4 pt-4">
      <div ref={setRoot} className="h-[559px] overflow-auto rounded-xl border bg-background" onClickCapture={(e) => (e.target as Element).closest?.("a[href]") && e.preventDefault()}>
        <AnnouncementBar key={bar} id={`sh-${bar}`} persist={false} onDismiss={() => setDismissed(true)} action={{ label: "Read the post", href: "#/blog" }}>
          Run replays are here: step through any past run.
        </AnnouncementBar>
        <SiteHeader scrollRoot={root ?? undefined} brand={<Brand />} nav={NAV} search={{ onOpen: () => {} }} theme={{ value: theme, onChange: setTheme }} signIn={{ href: "#/sign-in" }} cta={{ label: "Start free", href: "#/start" }} />
        <Page />
      </div>
      </div>
      <ExamplePanel>
        <div className="-ml-1">
          <Button size="sm" variant="ghost" className="disabled:opacity-100 disabled:text-muted-foreground" disabled={!dismissed} onClick={() => (setBar((b) => b + 1), setDismissed(false))}>
            Bring the bar back
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
