"use client";

import type { ReactNode } from "react";
import { WindowChrome } from "@/components/ui/some-uiux/window-chrome/window-chrome";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "States";

const Lines = ({ widths = ["72%", "54%", "64%"] }: { widths?: string[] }) => (
  <div className="grid gap-2 p-4" aria-hidden="true">
    {widths.map((w, i) => (
      <span key={i} className="h-2 rounded-full bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)]" style={{ width: w }} />
    ))}
  </div>
);

function Case({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className="m-0 grid min-w-0 content-start gap-2">
      <figcaption className="text-[12px] text-muted-foreground">{label}</figcaption>
      {children}
    </figure>
  );
}

const noop = () => {};
const ShareIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 10V2.75M5.25 5.5 8 2.75l2.75 2.75M3.75 8.5v3.75a1 1 0 0 0 1 1h6.5a1 1 0 0 0 1-1V8.5" />
  </svg>
);

export default function WindowStatesExample() {
  return (
    <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
      <Case label="Front window">
        <WindowChrome title="Prompt draft" onClose={noop}>
          <Lines />
        </WindowChrome>
      </Case>
      <Case label="Behind another window">
        <WindowChrome title="Prompt draft" onClose={noop} active={false}>
          <Lines />
        </WindowChrome>
      </Case>
      <Case label="Unsaved changes">
        <WindowChrome title="system-prompt.txt" onClose={noop} dirty>
          <Lines widths={["80%", "40%", "66%"]} />
        </WindowChrome>
      </Case>
      <Case label="Minimized">
        <WindowChrome title="Tool output" onClose={noop} defaultCollapsed>
          <Lines />
        </WindowChrome>
      </Case>
      <Case label="Icon controls with a toolbar">
        <WindowChrome
          title="Artifact · pricing-page.html"
          controls="icons"
          onClose={noop}
          dirty
          toolbar={
            <Button size="xs" variant="secondary" icon={<ShareIcon />}>
              Share
            </Button>
          }
        >
          <Lines widths={["60%", "76%", "48%"]} />
        </WindowChrome>
      </Case>
      <Case label="Long title, no close">
        <WindowChrome title="Quarterly retention analysis for enterprise accounts, final draft for the board" toolbar={<span className="text-[12px] text-muted-foreground">v4</span>}>
          <Lines widths={["70%", "58%"]} />
        </WindowChrome>
      </Case>
    </div>
  );
}
