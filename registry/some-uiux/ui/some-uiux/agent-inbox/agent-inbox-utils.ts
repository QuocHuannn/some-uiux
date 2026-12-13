/** Pure parts of Agent Inbox: item types, the run adapters, ordering, grouping and the words per kind. No React. */
import type { Actor, Approval, ApprovalDecision } from "@/lib/some-uiux/types";

export type InboxKind = "approval" | "question" | "diff" | "failure" | "custom";
export type InboxUrgency = "high" | "normal" | "low";
/** approve, deny or done. The words change per kind: Accept / Request changes on a diff, Retry / Skip on a failed run. */
export type InboxAction = "approve" | "deny" | "done";
export type InboxGroupBy = "none" | "agent" | "kind";

interface InboxItemBase {
  id: string;
  /** The agent asking, by name ("Release agent"). Filter and group use it as it is. */
  agent: string;
  title: string;
  /** Epoch ms. */
  createdAt: number;
  /** One line under the agent name in the list. */
  summary?: string;
  /** "high" reads as Urgent and sorts first. Default "normal". */
  urgency?: InboxUrgency;
  /** Bold title and a word in the label until it is opened. */
  unread?: boolean;
  /** The task that waits on this answer. */
  task?: string;
}

export interface ApprovalInboxItem extends InboxItemBase {
  kind: "approval";
  /** Preview of what it will do: a command, a message. */
  detail?: string;
}

export interface QuestionInboxItem extends InboxItemBase {
  kind: "question";
  prompt: string;
  /** Answers to pick from. */
  choices?: string[];
  /** A free text answer. Default: true when there are no choices. */
  allowText?: boolean;
}

export interface DiffInboxItem extends InboxItemBase {
  kind: "diff";
  path: string;
  before?: string;
  after?: string;
  /** Or a one-file unified diff. */
  patch?: string;
}

export interface FailureInboxItem extends InboxItemBase {
  kind: "failure";
  /** The tool that failed, e.g. "fetch_page". */
  tool: string;
  error: string;
  /** Arguments of the failed call (any JSON value). */
  input?: unknown;
}

/** One button of a custom item: the action, or the action with its own label. */
export type InboxActionSpec = InboxAction | { action: InboxAction; label: string };

export interface CustomInboxItem extends InboxItemBase {
  kind: "custom";
  /** The buttons, in order. Default Approve, Deny and Done. */
  actions?: InboxActionSpec[];
  /** Anything renderItem needs. Without renderItem a plain object is listed as label and value. */
  data?: unknown;
  /** The kind word in the list and the header. Default "Request". */
  label?: string;
}

export type InboxItem = ApprovalInboxItem | QuestionInboxItem | DiffInboxItem | FailureInboxItem | CustomInboxItem;

/** What the person answered. */
export interface InboxResolution {
  action: InboxAction;
  /** The answer to a question. */
  answer?: string;
}

export const KIND_LABEL: Record<InboxKind, string> = {
  approval: "Approval",
  question: "Question",
  diff: "Review",
  failure: "Failed run",
  custom: "Request",
};

export const kindLabel = (item: InboxItem) => (item.kind === "custom" && item.label) || KIND_LABEL[item.kind];

export const URGENCY_LABEL: Record<InboxUrgency, string> = { high: "Urgent", normal: "Normal", low: "Low" };
const URGENCY_RANK: Record<InboxUrgency, number> = { high: 0, normal: 1, low: 2 };

/** Button words per kind and action. */
export const ACTION_LABEL: Record<InboxKind, Record<InboxAction, string>> = {
  approval: { approve: "Approve", deny: "Deny", done: "Done" },
  question: { approve: "Send answer", deny: "Skip", done: "Done" },
  diff: { approve: "Accept", deny: "Request changes", done: "Done" },
  failure: { approve: "Retry", deny: "Skip", done: "Done" },
  custom: { approve: "Approve", deny: "Deny", done: "Done" },
};

/** "Approved", "Changes requested", "Retried"... for the undo bar. */
const PAST: Record<InboxKind, Record<InboxAction, string>> = {
  approval: { approve: "Approved", deny: "Denied", done: "Done" },
  question: { approve: "Answered", deny: "Skipped", done: "Done" },
  diff: { approve: "Accepted", deny: "Changes requested", done: "Done" },
  failure: { approve: "Retried", deny: "Skipped", done: "Done" },
  custom: { approve: "Approved", deny: "Denied", done: "Done" },
};

/** "approve", "request changes"... for the failure line. */
const VERB: Record<InboxKind, Record<InboxAction, string>> = {
  approval: { approve: "approve", deny: "deny", done: "mark done" },
  question: { approve: "answer", deny: "skip", done: "mark done" },
  diff: { approve: "accept", deny: "request changes on", done: "mark done" },
  failure: { approve: "retry", deny: "skip", done: "mark done" },
  custom: { approve: "approve", deny: "deny", done: "mark done" },
};

const GENERIC_PAST: Record<InboxAction, string> = { approve: "Approved", deny: "Denied", done: "Done" };
const GENERIC_VERB: Record<InboxAction, string> = { approve: "approve", deny: "deny", done: "mark done" };

/** The buttons of an item, in order, with their words. */
export function actionsOf(item: InboxItem): { action: InboxAction; label: string }[] {
  if (item.kind === "custom") {
    const specs = item.actions ?? (["approve", "deny", "done"] as InboxAction[]);
    return specs.map((s) => (typeof s === "string" ? { action: s, label: ACTION_LABEL.custom[s] } : s));
  }
  return (["approve", "deny", "done"] as InboxAction[]).map((action) => ({ action, label: ACTION_LABEL[item.kind][action] }));
}

/** The item takes this action (a custom item may leave some out). */
export const canTake = (item: InboxItem, action: InboxAction) => actionsOf(item).some((a) => a.action === action);

/** "Approved: Run migration 0042 on production", or "Approved: 3 items". */
export function resolvedText(entries: { item: InboxItem; action: InboxAction }[]): string {
  const [first] = entries;
  if (!first) return "";
  if (entries.length === 1) return `${PAST[first.item.kind][first.action]}: ${first.item.title}`;
  return `${GENERIC_PAST[first.action]}: ${entries.length} items`;
}

/** "Couldn't approve: title. It is back in the list." */
export function failedText(entries: { item: InboxItem; action: InboxAction }[]): string {
  const [first] = entries;
  if (!first) return "";
  if (entries.length === 1) return `Couldn't ${VERB[first.item.kind][first.action]}: ${first.item.title}. It is back in the list.`;
  return `Couldn't ${GENERIC_VERB[first.action]} ${entries.length} items. They are back in the list.`;
}

/** Urgent first, then newest first. */
export function sortItems(items: InboxItem[]): InboxItem[] {
  return items
    .map((item, i) => ({ item, i }))
    .sort((a, b) => URGENCY_RANK[a.item.urgency ?? "normal"] - URGENCY_RANK[b.item.urgency ?? "normal"] || b.item.createdAt - a.item.createdAt || a.i - b.i)
    .map((x) => x.item);
}

export const groupKey = (item: InboxItem, by: InboxGroupBy) => (by === "agent" ? item.agent : by === "kind" ? kindLabel(item) : "");

/** Items in groups, each group where its first (sorted) item sits. One unnamed group when not grouping. */
export function groupItems(sorted: InboxItem[], by: InboxGroupBy): { key: string; items: InboxItem[] }[] {
  if (by === "none") return [{ key: "", items: sorted }];
  const groups = new Map<string, InboxItem[]>();
  for (const item of sorted) {
    const k = groupKey(item, by);
    const list = groups.get(k);
    if (list) list.push(item);
    else groups.set(k, [item]);
  }
  return [...groups].map(([key, items]) => ({ key, items }));
}

export interface InboxFilters {
  agent: string;
  kind: string;
  urgency: string;
}

export const NO_FILTERS: InboxFilters = { agent: "", kind: "", urgency: "" };

export const matches = (item: InboxItem, f: InboxFilters) =>
  (!f.agent || item.agent === f.agent) && (!f.kind || item.kind === f.kind) && (!f.urgency || (item.urgency ?? "normal") === f.urgency);

/** 40s -> "just now", 6 min -> "6m", 2 h -> "2h", 3 days -> "3d". */
export function age(ms: number): string {
  const m = Math.floor(Math.max(0, ms) / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h` : `${Math.floor(h / 24)}d`;
}

/** "6m ago", or "just now". */
export const ago = (ms: number) => {
  const a = age(ms);
  return a === "just now" ? a : `${a} ago`;
};

/** What a screen reader hears for a row: "Approval from Release agent: title, urgent, unread, 2m ago, 1 of 8". */
export function rowLabel(item: InboxItem, unread: boolean, now: number, index: number, count: number): string {
  const parts = [`${kindLabel(item)} from ${item.agent}: ${item.title}`];
  if (item.urgency === "high") parts.push("urgent");
  if (unread) parts.push("unread");
  parts.push(ago(now - item.createdAt), `${index + 1} of ${count}`);
  return parts.join(", ");
}

/**
 * The adapter side: the pending approvals of a run as inbox items, newest first. The agent is the actor's label;
 * pass `urgent` to mark some of them.
 */
export function inboxFromApprovals(approvals: Approval[], actors: Actor[], options: { urgent?: (approval: Approval) => boolean } = {}): ApprovalInboxItem[] {
  const name = (id: string) => actors.find((a) => a.id === id)?.label ?? id;
  return approvals
    .filter((a) => !a.decision)
    .sort((a, b) => b.requestedAt - a.requestedAt)
    .map((a) => ({
      id: a.id,
      kind: "approval",
      agent: name(a.actor),
      title: a.title,
      detail: a.detail,
      task: a.task,
      createdAt: a.requestedAt,
      unread: true,
      urgency: options.urgent?.(a) ? "high" : undefined,
    }));
}

/** An answer back as the run's decision: approve is approved, deny and done are denied. */
export const decisionOf = (resolution: InboxResolution): ApprovalDecision => (resolution.action === "approve" ? "approved" : "denied");
