"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Popover } from "@/components/ui/some-uiux/popover";
import { Tooltip, TooltipGroup } from "@/components/ui/some-uiux/tooltip";

export const title = "Tooltip";
export const flush = true;

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 1.5 } as const;
const Left = () => (
  <svg {...svg}>
    <path d="M10 3.5 5.5 8l4.5 4.5" />
  </svg>
);
const Right = () => (
  <svg {...svg}>
    <path d="M6 3.5 10.5 8 6 12.5" />
  </svg>
);
const Arrow = () => (
  <svg {...svg}>
    <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" />
  </svg>
);
const File = () => (
  <svg {...svg}>
    <path d="M4 1.8h5l3 3v8.4H4z M9 1.8v3h3" />
  </svg>
);
const Code = () => (
  <svg {...svg}>
    <path d="m6 4.5-3.5 3.5L6 11.5M10 4.5l3.5 3.5-3.5 3.5" />
  </svg>
);
const Copy = () => (
  <svg {...svg}>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.8" />
    <path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
  </svg>
);

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="flex flex-wrap items-center justify-center gap-2.5">{children}</div>
    </div>
  );
}

export default function TooltipExample() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col items-center gap-7 px-4 py-8">
      <Group label="Four sides; flips when there is no room">
        <Tooltip content="Previous run" side="left">
          <Button variant="secondary" icon={<Left />} aria-label="Previous run" />
        </Tooltip>
        <Tooltip content="Copy run id" description="run_8f3a" side="top">
          <Button variant="secondary" icon={<Copy />} aria-label="Copy run id" />
        </Tooltip>
        <Tooltip content="Run again from the first step" side="bottom">
          <Button variant="secondary">Restart run</Button>
        </Tooltip>
        <Tooltip content="Next run" side="right">
          <Button variant="secondary" icon={<Right />} aria-label="Next run" />
        </Tooltip>
        <Tooltip content="Not shown" disabled>
          <Button variant="secondary">Disabled hint</Button>
        </Tooltip>
      </Group>
      <Group label="TooltipGroup: one tooltip that glides between the tools">
        <TooltipGroup>
          <div className="flex items-center gap-0.5 rounded-xl border bg-card p-1">
            <Tooltip content="Send">
              <Button variant="ghost" icon={<Arrow />} aria-label="Send" />
            </Tooltip>
            <Tooltip content="Attach a file" description="PDF, up to 20 MB">
              <Button variant="ghost" icon={<File />} aria-label="Attach a file" />
            </Tooltip>
            <Tooltip content="Insert code">
              <Button variant="ghost" icon={<Code />} aria-label="Insert code" />
            </Tooltip>
            <Tooltip content="Copy transcript">
              <Button variant="ghost" icon={<Copy />} aria-label="Copy transcript" />
            </Tooltip>
          </div>
        </TooltipGroup>
      </Group>
      <Group label="Popover and overlays inside a dialog">
        <Popover
          aria-label="Share"
          trigger={
            <Button variant="secondary" iconRight={<Arrow />}>
              Share
            </Button>
          }
        >
          <div className="grid gap-2 p-3 text-sm">
            <div className="font-medium">Share this run</div>
            <div className="text-muted-foreground">Anyone in the workspace can view it.</div>
          </div>
        </Popover>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Open dialog
        </Button>
      </Group>
      <Dialog open={open} onOpenChange={setOpen} title="Run settings" description="Tooltips and popovers stack above the dialog.">
        <div className="flex gap-2 py-2">
          <Tooltip content="Copy run id" description="run_8f3a">
            <Button variant="secondary" icon={<Copy />} aria-label="Copy run id" />
          </Tooltip>
          <Popover
            aria-label="Details"
            trigger={
              <Button variant="secondary" iconRight={<Arrow />}>
                Details
              </Button>
            }
          >
            <div className="p-3 text-sm">Opened over the dialog.</div>
          </Popover>
        </div>
      </Dialog>
    </div>
  );
}
