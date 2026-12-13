/**
 * A flow: a whole user journey built from kit blocks, every state and a phone layout, installed as its blocks plus one
 * wiring file (`flows/<slug>.tsx`). Each flow is an item, `content/items/flow-<slug>/`, whose meta.ts exports this spec
 * as `flow` next to its ItemMeta; `examples/<n>-<step>.tsx` is the flow opened at `steps[n]`.
 */

/** The states a frame can show, in the order the sheet's filter lists them. */
export const FLOW_STATES = ["empty", "loading", "error", "approval", "ready", "done"] as const;
export type FlowState = (typeof FLOW_STATES)[number];

export const FLOW_STATE_LABEL: Record<FlowState, string> = {
  empty: "Empty",
  loading: "Loading",
  error: "Error",
  approval: "Needs approval",
  ready: "Ready",
  done: "Done",
};

/** The sheet's domains, in tab order. Each is a sidebar category, `<domain>-flows`. */
export const FLOW_DOMAINS = ["agents", "money", "scheduling", "account", "growth"] as const;
export type FlowDomain = (typeof FLOW_DOMAINS)[number];

export const FLOW_DOMAIN_LABEL: Record<FlowDomain, string> = {
  agents: "Agents",
  money: "Money",
  scheduling: "Scheduling",
  account: "Account",
  growth: "Growth",
};

export interface FlowStep {
  /** Kebab id; also the example file's suffix (`examples/<n>-<id>.tsx`). */
  id: string;
  /** Frame name: "Plan", "Pick a time". */
  label: string;
  /** A few words under the frame: "Approve before it starts". */
  hint: string;
  /** One or two sentences under the live view: what this screen shows and what moves it on. */
  caption: string;
  /** The state this frame opens in. */
  state: FlowState;
  /** Data the screen reads (props; `?` marks optional ones). Empty when it only reuses earlier data. */
  data: string[];
  /** Callbacks the screen calls, with their arguments. */
  callbacks: string[];
}

export interface FlowSpec {
  /** Place on the sheet, 1-based. */
  order: number;
  domain: FlowDomain;
  /** Registry items the wiring file builds on, main ones first (the flow's own item is `flow-<slug>`). */
  blocks: string[];
  /** Every state the flow covers, not only the ones its frames open in. */
  states: FlowState[];
  /** The flow has a phone layout (each block reflows under 560px). */
  phone: boolean;
  /** Frames in order; `steps[n]` is `examples/<n>-<id>.tsx`. */
  steps: FlowStep[];
}
