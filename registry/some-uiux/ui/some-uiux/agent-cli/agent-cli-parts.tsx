"use client";
/** @registry part-of="agent-cli" */
/**
 * The parts, each in its frame's theme (or the `preset` you pass): CliFrame and CliHeader pick the theme's header,
 * CliPrompt its slash menu, CliToolCall its way of printing a shell command. The rest of the grammar is agent-cli-core's.
 */

import type { ComponentType } from "react";
import {
  CliPrompt as CorePrompt,
  CliShell,
  CliSlashMenu,
  CliToolCall as CoreToolCall,
  useCliLook,
  type AgentCliPreset,
  type CliFrameProps,
  type CliHeaderProps,
  type CliPromptProps,
  type CliSlashMenuProps,
  type CliToolCallProps,
  type ThemeHeaderProps,
} from "../agent-cli-core/agent-cli-core";
import { EmberHeader, EmberSlashMenu, MonoHeader, MonoSlashMenu, NeutralHeader, PlumHeader, PlumSlashMenu, TideHeader, shellWords } from "./agent-cli-themes";

export * from "./agent-cli-themes";
export {
  CliDiff,
  CliMessage,
  CliPermission,
  CliShell,
  CliSlashMenu,
  CliStatus,
  CliThinking,
  CliTodos,
  CliWorking,
  GlyphRail,
  SlashOptions,
  type CliDiffProps,
  type CliFrameProps,
  type CliHeaderProps,
  type CliMessageProps,
  type CliPermissionProps,
  type CliPromptProps,
  type CliShellProps,
  type CliSlashMenuProps,
  type CliStatusProps,
  type CliThinkingProps,
  type CliTodosProps,
  type CliToolCallProps,
  type CliWelcome,
  type CliWorkingProps,
  type SlashOptionsProps,
  type ThemeHeaderProps,
} from "../agent-cli-core/agent-cli-core";

const HEADERS: Record<AgentCliPreset, ComponentType<ThemeHeaderProps>> = {
  neutral: NeutralHeader,
  plum: PlumHeader,
  mono: MonoHeader,
  tide: TideHeader,
  ember: EmberHeader,
};

const MENUS: Record<AgentCliPreset, ComponentType<CliSlashMenuProps>> = {
  neutral: CliSlashMenu,
  plum: PlumSlashMenu,
  mono: MonoSlashMenu,
  tide: CliSlashMenu,
  ember: EmberSlashMenu,
};

/**
 * The top of the session in the theme's grammar: a one-line bar (neutral), the pixel fruit and three lines or a framed
 * welcome box (plum), a card with the folder and access line (mono), a block wordmark (tide) or a panel of toolsets
 * (ember). Inside a CliFrame it follows the frame; used alone it draws its own surface.
 */
export function CliHeader({ preset, ...props }: CliHeaderProps) {
  const look = useCliLook(preset);
  const Header = HEADERS[look.preset];
  return <Header {...props} />;
}

/** The terminal itself: the theme's surface and header. Every part inside follows its preset. */
export function CliFrame({ preset = "neutral", agent, model, cwd, mark, meta, welcome, ...shell }: CliFrameProps) {
  const name = agent ?? "Agent";
  return <CliShell {...shell} preset={preset} agent={name} header={<CliHeader agent={name} model={model} cwd={cwd} mark={mark} meta={meta} {...welcome} />} />;
}

/** The input: the theme's prompt glyph and box, with the theme's slash menu. */
export function CliPrompt(props: CliPromptProps) {
  const { preset } = useCliLook(props.preset);
  return <CorePrompt menu={MENUS[preset]} {...props} />;
}

/** One tool call in the theme's grammar; in mono a shell command prints its command words bright. */
export function CliToolCall(props: CliToolCallProps) {
  const { preset } = useCliLook(props.preset);
  const shell = preset === "mono" && /^(bash|shell|run|exec)$/i.test(props.tool);
  return <CoreToolCall renderArgs={shell ? shellWords : undefined} {...props} />;
}
