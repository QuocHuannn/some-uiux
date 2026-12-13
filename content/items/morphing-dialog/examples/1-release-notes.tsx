"use client";

import {
  MorphingDialog,
  MorphingDialogClose,
  MorphingDialogContent,
  MorphingDialogDescription,
  MorphingDialogSubtitle,
  MorphingDialogTitle,
  MorphingDialogTrigger,
} from "@/components/ui/some-uiux/morphing-dialog/morphing-dialog";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Release notes";
export const flush = true;

const NOTES = [
  {
    version: "2.4",
    title: "Approvals in chat",
    date: "December 2",
    summary: "Approve or send back a risky step without leaving your chat app.",
    items: ["Approve, reject or ask for changes from a chat message", "The diff and the agent's reasoning are attached", "Approvals time out after 24 hours by default"],
  },
  {
    version: "2.3",
    title: "Scheduled runs",
    date: "November 18",
    summary: "Run any agent on a schedule, with catch-up for missed runs.",
    items: ["Every hour, every night or a cron you write", "Missed runs start as soon as a worker is back", "Pause a schedule without losing its history"],
  },
  {
    version: "2.2",
    title: "Run history search",
    date: "November 4",
    summary: "Find any run by its plan, a tool it called or a file it changed.",
    items: ["Search across 90 days of runs", "Filter by agent, status and who approved", "Open a run straight at the matching step"],
  },
];

export default function ReleaseNotesExample() {
  return (
    <div className="flex justify-center px-4 py-12">
      <ul className="flex w-full max-w-[448px] flex-col gap-2">
        {NOTES.map((n) => (
          <li key={n.version}>
            <MorphingDialog>
              <MorphingDialogTrigger className="flex w-full items-start gap-3 rounded-xl px-4 py-3 transition-[border-color] duration-(--su-dur-fast) hover:border-foreground/20">
                <span className="mt-px rounded-[6px] border bg-background px-1.5 py-0.5 text-[11.5px] font-medium tabular-nums text-muted-foreground">v{n.version}</span>
                <span className="min-w-0 flex-1">
                  <MorphingDialogTitle className="text-[14px]">{n.title}</MorphingDialogTitle>
                  <MorphingDialogSubtitle className="mt-0.5 text-[12.5px]">{n.summary}</MorphingDialogSubtitle>
                </span>
              </MorphingDialogTrigger>
              <MorphingDialogContent className="rounded-2xl">
                <div className="p-6 pr-14">
                  <p className="text-[12.5px] text-muted-foreground">
                    Version {n.version} · {n.date}
                  </p>
                  <MorphingDialogTitle className="mt-1.5 text-[20px]">{n.title}</MorphingDialogTitle>
                  <MorphingDialogSubtitle className="mt-1 text-[13.5px]">{n.summary}</MorphingDialogSubtitle>
                </div>
                <MorphingDialogDescription className="border-t px-6 py-4">
                  <ul className="flex list-disc flex-col gap-1.5 pl-4 marker:text-muted-foreground/60">
                    {n.items.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                </MorphingDialogDescription>
                <div className="flex justify-end gap-2 border-t bg-muted/30 px-6 py-3">
                  <Button size="sm" variant="secondary">
                    Full changelog
                  </Button>
                </div>
                <MorphingDialogClose className="border-transparent bg-transparent shadow-none backdrop-blur-none hover:bg-muted" />
              </MorphingDialogContent>
            </MorphingDialog>
          </li>
        ))}
      </ul>
    </div>
  );
}
