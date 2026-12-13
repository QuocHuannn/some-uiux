"use client";
/** @registry part-of="agent-cli-core" */
/** What every theme header shares: the welcome props, the base defaults and the header surface. */

import type { ReactNode } from "react";
import { Own, type Look } from "./agent-cli-look";
import type { AgentCliPreset } from "./agent-cli-skins";

export interface CliWelcome {
  /** The product's name in the opening. Default: the frame's `agent`. */
  product?: string;
  /** After the product name. */
  version?: string;
  /** Who is greeted (plum, with a welcome box). */
  user?: string;
  /** Under the model, quiet: a team, a plan or a session id. */
  org?: string;
  tips?: string[];
  whatsNew?: string[];
  /** A news line and the line under it (mono). */
  headline?: string;
  subhead?: string;
  /** The large mark. Default: the theme's own (a pixel fruit, a block wordmark, rings of dots), else the frame's `mark`. */
  logo?: ReactNode;
  /** The start commands with what they do and their keys (tide); the toolsets and their tools (ember). */
  commands?: { name: string; description?: string; keys?: string }[];
  /** The ember MCP servers, with their transport as the description. */
  servers?: { name: string; description?: string }[];
  /** The ember skills, grouped like the toolsets: "a, b, +3 more". */
  skills?: { name: string; description?: string }[];
  /** The mono access line under the folder. */
  permissions?: string;
  /** The provider after the model (tide, ember). */
  provider?: string;
  /** The branch after the folder (tide). */
  branch?: string;
}

export const WELCOME: Required<Pick<CliWelcome, "version" | "user" | "org" | "tips" | "whatsNew">> = {
  version: "v2.4.0",
  user: "Sam",
  org: "Kestrel Labs",
  tips: ["Point at a file, or paste the error you see", "Type / for everything you can run here"],
  whatsNew: ["Plans can be edited before they run", "Long diffs fold their unchanged lines"],
};

export interface CliHeaderProps extends CliWelcome {
  /** The look. Inside a CliFrame, the frame's. */
  preset?: AgentCliPreset;
  /** Who is running: the header's name. */
  agent?: string;
  model?: string;
  cwd?: string;
  /** The small mark beside the name. Default: a terminal glyph. */
  mark?: ReactNode;
  /** The right side of the footer row (tide): servers connected, a context count. */
  meta?: ReactNode;
}

/** A named header's props: the CliHeader props without the look, which the header fixes. */
export type ThemeHeaderProps = Omit<CliHeaderProps, "preset">;

/** Wraps a header's markup in its own surface when it is used outside a frame. */
export function headerShell(look: Look & { framed: boolean }) {
  return function shell(node: ReactNode) {
    return (
      <Own look={look} className="p-0 pb-2">
        <div data-role="header" className="min-w-0">
          {node}
        </div>
      </Own>
    );
  };
}
