"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { IconMorph } from "@/components/ui/some-uiux/icon-morph/icon-morph";
import { Fold, MotionStyle, Odometer } from "@/lib/some-uiux/motion";

export const title = "In buttons";

const STEPS = ["Collect the failing traces", "Group them by tool call", "Draft a fix and rerun the eval"];

export default function InButtonsExample() {
  const [playing, setPlaying] = useState(false);
  const [open, setOpen] = useState(false);
  const [liked, setLiked] = useState(false);
  const [muted, setMuted] = useState(false);
  return (
    <div className="mx-auto grid w-full max-w-md grid-cols-[minmax(0,1fr)] gap-4 p-4 sm:p-6">
      <MotionStyle />
      {/* A player row: icon-only buttons named by aria-label, with tooltips that follow the state. */}
      <div className="flex items-center gap-3 rounded-[14px] bg-card p-3 shadow-[0_0_0_1px_var(--border)]">
        <Tooltip content={playing ? "Pause" : "Play"}>
          <Button variant="primary" aria-label="Play" aria-pressed={playing} onClick={() => setPlaying((v) => !v)} icon={<IconMorph name="play" state={playing} size={16} />} />
        </Tooltip>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-medium">Weekly agent review, episode 14</p>
          <p className="text-[12px] text-muted-foreground tabular-nums">{playing ? "Playing" : "Paused"} · 18:42</p>
        </div>
        <Tooltip content={muted ? "Turn alerts on" : "Turn alerts off"}>
          <Button variant="ghost" aria-label="Alerts" aria-pressed={!muted} onClick={() => setMuted((v) => !v)} icon={<IconMorph name="bell" state={!muted} size={16} />} />
        </Tooltip>
        <Tooltip content={liked ? "Unlike" : "Like"}>
          <Button variant="ghost" aria-label="Like" aria-pressed={liked} onClick={() => setLiked((v) => !v)} icon={<IconMorph name="heart" state={liked} size={16} />}>
            <Odometer value={liked ? 42 : 41} />
          </Button>
        </Tooltip>
      </div>

      {/* A disclosure: the chevron turns 90 degrees from right to down. */}
      <div className="rounded-[14px] bg-card shadow-[0_0_0_1px_var(--border)]">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="im-steps"
          onClick={() => setOpen((v) => !v)}
          className="flex w-full cursor-pointer items-center gap-2 rounded-[14px] px-3 py-2.5 text-left text-[13.5px] font-medium outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
        >
          <IconMorph name="chevron" pointing="right" turn={90} state={open} size={16} className="text-muted-foreground" />
          Plan for the next run
          <span className="ms-auto text-[12px] font-normal text-muted-foreground tabular-nums">{STEPS.length} steps</span>
        </button>
        <Fold open={open}>
          <ol id="im-steps" className="grid gap-1.5 px-3 pb-3 ps-9 text-[13px] text-muted-foreground">
            {STEPS.map((s, i) => (
              <li key={s} className="list-decimal" value={i + 1}>
                {s}
              </li>
            ))}
          </ol>
        </Fold>
      </div>
    </div>
  );
}
