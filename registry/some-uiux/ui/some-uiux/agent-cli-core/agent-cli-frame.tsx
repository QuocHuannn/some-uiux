"use client";
/** @registry part-of="agent-cli-core" */
/** The terminal surface every session sits in. The header is a slot, so each theme puts its own in. */

import { useMemo, type CSSProperties, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { LookContext, SURFACE, Tokens } from "./agent-cli-look";
import { SKINS, type AgentCliPreset } from "./agent-cli-skins";
import type { CliWelcome } from "./agent-cli-header";

export interface CliFrameProps {
  preset?: AgentCliPreset;
  /** Who is running: the header's name. */
  agent?: string;
  model?: string;
  cwd?: string;
  /** The small mark beside the name. Default: a terminal glyph. */
  mark?: ReactNode;
  /** The right side of the footer row (tide): servers connected, a context count. */
  meta?: ReactNode;
  /** What the opening shows beyond the name: version, greeting, tips, news, toolsets (see CliWelcome). */
  welcome?: CliWelcome;
  /** Replay time in ms, for spinners. */
  time?: number;
  /** Accessible name. Default "<agent> session". */
  label?: string;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<HTMLElement>;
}

export interface CliShellProps extends Pick<CliFrameProps, "preset" | "agent" | "time" | "label" | "children" | "className" | "style" | "ref"> {
  /** What opens the session: a named header. */
  header?: ReactNode;
}

/** The frame without a header of its own: the look's surface and context, then the header you pass and the parts. */
export function CliShell({ preset = "neutral", agent, header, time = 0, label, children, className, style, ref }: CliShellProps) {
  const skin = SKINS[preset];
  const look = useMemo(() => ({ preset, skin, t: time }), [preset, skin, time]);
  return (
    <LookContext.Provider value={look}>
      <Tokens />
      <section
        ref={ref}
        data-slot="agent-cli"
        data-preset={preset}
        data-time={Math.round(time)}
        aria-label={label ?? `${agent ?? "Agent"} session`}
        className={cn(SURFACE, "flex flex-col overflow-hidden rounded-[var(--cli-radius)] border border-[var(--cli-border)]", className)}
        style={style}
      >
        {header}
        {children}
      </section>
    </LookContext.Provider>
  );
}
