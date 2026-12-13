import type { ReactNode } from "react";
import type { AnswerSource, AnswerStatus } from "@/components/ui/some-uiux/ai-answer/ai-answer";
import type { ComposerAttachment } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import type { ThinkingStatus, ThinkingStep } from "@/components/ui/some-uiux/thinking-state/thinking-state";

export type PermissionDecision = "allow" | "deny";
export type PermissionScope = "once" | "chat";

export interface ChatConversationItem {
  id: string;
  title: string;
  updatedAt: number | Date | string;
}

export interface ChatThinking {
  steps: ThinkingStep[];
  status: ThinkingStatus;
  elapsed?: number;
  startedAt?: number | Date;
  endedAt?: number | Date;
  reasoning?: string;
}

/** A question the agent asks inline, before it acts. Set `decision` to show the receipt. */
export interface ChatPermission {
  title: string;
  description?: ReactNode;
  /** The tool or action, shown as a chip. */
  tool?: string;
  /** What exactly will run, in monospace. */
  detail?: string;
  decision?: PermissionDecision;
  scope?: PermissionScope;
}

export interface ChatUserMessage {
  id: string;
  role: "user";
  text: string;
  attachments?: ComposerAttachment[];
}

export interface ChatAssistantMessage {
  id: string;
  role: "assistant";
  text: string;
  status: AnswerStatus;
  sources?: AnswerSource[];
  thinking?: ChatThinking;
  permission?: ChatPermission;
  suggestions?: string[];
  meta?: ReactNode;
  error?: ReactNode;
}

export type ChatMessage = ChatUserMessage | ChatAssistantMessage;

export type ModelCapability = "Tools" | "Vision" | "Reasoning";

export interface ModelOption {
  id: string;
  name: string;
  /** Group heading, e.g. "Atlas Labs". */
  provider?: string;
  detail?: string;
  /** "200k": shown on the header chip and in the list. */
  context?: string;
  /** "Fast", "Balanced", "Deep thinking". */
  speed?: string;
  /** 1 to 3 bars next to the speed label. */
  level?: 1 | 2 | 3;
  capabilities?: ModelCapability[];
  default?: boolean;
  icon?: ReactNode;
}

export interface ChatSuggestionTile {
  title: string;
  description?: string;
  /** What gets sent; the title by default. */
  prompt?: string;
  icon?: ReactNode;
}
export type ChatSuggestion = string | ChatSuggestionTile;

export const normalizeSuggestion = (s: ChatSuggestion): Required<Pick<ChatSuggestionTile, "title" | "prompt">> & ChatSuggestionTile =>
  typeof s === "string" ? { title: s, prompt: s } : { ...s, prompt: s.prompt ?? s.title };

export type ChatLayout = "wide" | "mid" | "narrow";

/** From the block's own width: sidebar + thread + panel, sidebar + thread, or the thread alone. */
export const layoutFor = (width: number): ChatLayout => (width >= 1100 ? "wide" : width >= 760 ? "mid" : "narrow");

/** The composer's model chip takes over when the header is too narrow for the picker. */
export const composerOwnsModel = (width: number) => width < 560;

export function filterModels(models: ModelOption[], query: string, caps: ModelCapability[]): ModelOption[] {
  const q = query.trim().toLowerCase();
  return models.filter(
    (m) =>
      (!q || `${m.name} ${m.provider ?? ""} ${m.detail ?? ""}`.toLowerCase().includes(q)) &&
      caps.every((c) => m.capabilities?.includes(c)),
  );
}

/** Models grouped by provider, in first-seen order. */
export function groupModels(models: ModelOption[]): { provider: string; models: ModelOption[] }[] {
  const out: { provider: string; models: ModelOption[] }[] = [];
  for (const m of models) {
    const provider = m.provider ?? "";
    const g = out.find((x) => x.provider === provider);
    if (g) g.models.push(m);
    else out.push({ provider, models: [m] });
  }
  return out;
}

/** The newest assistant turn that has thinking, for the details panel. */
export function latestThinking(messages: ChatMessage[]): ChatAssistantMessage | undefined {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m && m.role === "assistant" && m.thinking) return m;
  }
  return undefined;
}
