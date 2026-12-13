/** @registry part-of="agent-builder" */
import type { ReactNode } from "react";

export interface AgentFile {
  id: string;
  name: string;
  bytes: number;
}

/** The agent as plain data. */
export interface AgentConfig {
  name: string;
  /** The id of a ModelOption. Empty while none is picked. */
  model: string;
  instructions: string;
  /** The ids of the tools that are switched on. */
  tools: string[];
  files: AgentFile[];
}

export interface ModelOption {
  id: string;
  name: string;
  provider?: string;
  /** e.g. "200k". Shown beside the name and as "200k context". */
  context?: string;
  /** e.g. "$3 / $15" (input / output per 1M tokens). */
  price?: string;
  /** e.g. ["Tools", "Vision"]; the picker can filter by them. */
  capabilities?: string[];
  /** e.g. { label: "Balanced", level: 2 }: a word and three bars. */
  speed?: { label: string; level: 1 | 2 | 3 };
  /** Your own mark; a neutral glyph without it. */
  icon?: ReactNode;
}

export interface BuilderTool {
  id: string;
  name: string;
  /** What switching it on allows. */
  note: string;
  icon?: ReactNode;
  /** Asks for approval in Test. */
  risky?: boolean;
}

export type TestStep = { kind: "text"; text: string } | { kind: "tool"; id: string; tool: string; input: string; risky?: boolean };

export interface CheckCase {
  id: string;
  /** The sample prompt. */
  prompt: string;
  /** What a good answer does, shown until the check has run. */
  expect: string;
}

export interface CheckResult {
  pass: boolean;
  note?: string;
}

export interface AgentBuilderProps {
  config?: AgentConfig;
  defaultConfig?: AgentConfig;
  onConfigChange?: (config: AgentConfig) => void;
  /** The version that is live. Default: the first config. */
  published?: AgentConfig;
  /** Its number. Default 1. */
  version?: number;
  models: ModelOption[];
  tools: BuilderTool[];
  /** A soft limit: the counter turns red and Publish waits when instructions are over it. */
  limits?: { instructions?: number };
  /** Stores one file: call onProgress with 0 to 1, resolve when done, throw to show Retry. Without it there is no Add files button. */
  onUpload?: (file: File, signal: AbortSignal, onProgress: (fraction: number) => void) => Promise<void>;
  /** The file types the picker accepts, e.g. ".pdf,.md,.txt". */
  accept?: string;
  /** Your simulated run. Nothing is sent by the block. */
  onTest?: (message: string, config: AgentConfig, signal: AbortSignal) => Promise<TestStep[]> | AsyncIterable<TestStep>;
  samplePrompts?: string[];
  checks?: CheckCase[];
  onCheck?: (check: CheckCase, config: AgentConfig, signal: AbortSignal) => Promise<CheckResult>;
  /** Links to your full Eval suite. */
  evalHref?: string;
  /** Publishes. Resolve with the text for the done line, or throw to show the message and Try again. */
  onPublish?: (config: AgentConfig, signal: AbortSignal) => Promise<string | void>;
  className?: string;
}

export const EMPTY_CONFIG: AgentConfig = { name: "", model: "", instructions: "", tools: [], files: [] };

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${Math.round((bytes / 1024 / 1024) * 10) / 10} MB`;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Lines added and removed between two texts (longest common subsequence of lines). */
export function lineDiff(a: string, b: string): { added: number; removed: number } {
  const x = a.split("\n");
  const y = b.split("\n");
  const dp: number[][] = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) dp[i][j] = x[i] === y[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const common = dp[0][0];
  return { added: y.length - common, removed: x.length - common };
}

/** What changed between the live config and this one, one line each. */
export function changesSince(published: AgentConfig, config: AgentConfig, models: ModelOption[], tools: BuilderTool[]): string[] {
  const out: string[] = [];
  if (published.name !== config.name) out.push(`Name: ${published.name || "none"} to ${config.name || "none"}`);
  if (published.model !== config.model) {
    const label = (id: string) => (id ? (models.find((m) => m.id === id)?.name ?? id) : "none");
    out.push(`Model: ${label(published.model)} to ${label(config.model)}`);
  }
  if (published.instructions !== config.instructions) {
    const { added, removed } = lineDiff(published.instructions, config.instructions);
    const parts = [added ? `${plural(added, "line")} added` : "", removed ? `${plural(removed, "line")} removed` : ""].filter(Boolean);
    const n = (s: string) => s.length.toLocaleString("en-US");
    out.push(`Instructions: ${parts.join(", ") || "reworded"} (${n(published.instructions)} to ${n(config.instructions)} characters)`);
  }
  const name = (id: string) => tools.find((t) => t.id === id)?.name ?? id;
  for (const t of tools) {
    const was = published.tools.includes(t.id);
    const now = config.tools.includes(t.id);
    if (now && !was) out.push(`Tool on: ${name(t.id)}`);
    if (!now && was) out.push(`Tool off: ${name(t.id)}`);
  }
  for (const f of config.files) if (!published.files.some((p) => p.id === f.id)) out.push(`File added: ${f.name}`);
  for (const f of published.files) if (!config.files.some((c) => c.id === f.id)) out.push(`File removed: ${f.name}`);
  return out;
}

/** What is missing before Publish, in the order a person fixes it; null when nothing is. */
export function missingOf(config: AgentConfig, limit?: number): string | null {
  if (!config.name.trim()) return "Name your agent.";
  if (!config.model) return "Pick a model.";
  if (!config.instructions.trim()) return "Add instructions.";
  if (limit != null && config.instructions.length > limit) {
    const over = config.instructions.length - limit;
    return `Instructions are ${over.toLocaleString("en-US")} ${over === 1 ? "character" : "characters"} over the limit.`;
  }
  return null;
}

/** "model-a · 5 tools · 2 files". */
export function summaryOf(config: AgentConfig, models: ModelOption[]): string {
  const model = config.model ? (models.find((m) => m.id === config.model)?.name ?? config.model) : "No model";
  return `${model} · ${plural(config.tools.length, "tool")} · ${plural(config.files.length, "file")}`;
}

export const same = (a: AgentConfig, b: AgentConfig) =>
  a.name === b.name && a.model === b.model && a.instructions === b.instructions && a.tools.length === b.tools.length && a.tools.every((t) => b.tools.includes(t)) && a.files.length === b.files.length && a.files.every((f, i) => f.id === b.files[i].id);
