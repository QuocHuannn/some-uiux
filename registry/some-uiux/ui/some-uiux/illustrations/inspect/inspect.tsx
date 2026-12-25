"use client";
/** @registry name="inspect" type="ui" title="Inspect" description="Real components seen like a selection in a design tool: tilted on a studio stage, a cursor measuring one part at a time live from the DOM, padding, gap, size and a guide." */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { Actor, ActorState, Approval, Span } from "@/lib/some-uiux/types";
import { actorIcon } from "@/lib/some-uiux/icons/actor-icon";
import { ApprovalPrompt, type ApprovalPromptProps } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { ChatComposer, type ChatComposerProps } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { DetailCard } from "@/components/ui/some-uiux/agent-graph/detail-card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { InspectMeasure, type InspectMeasureProps, type MeasurePart } from "./inspect-measure";

export { InspectMeasure };
export type { InspectMeasureProps, MeasurePart };

/* ── Types ── */

export type InspectSubject = "approval" | "composer" | "agent-card";

/** One state of a subject: the props that drive the real component, and the parts the cursor visits. */
export interface InspectState<P> {
  id: string;
  label: string;
  props?: P;
  parts?: MeasurePart[];
  /** The part measured at rest in this state. Default 0. */
  measureHold?: number;
}

type OverlayProps = Pick<InspectMeasureProps, "mirror" | "delay" | "still" | "narrowBelow" | "link">;

interface SubjectShell<P> extends OverlayProps {
  /** The switch under the stage. [] hides it. Default: the subject's three. */
  states?: InspectState<P>[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Moves to the next state every 3s while on screen. Stops for good on hover, focus or a pick; off under reduced motion. */
  autoplay?: boolean;
  /** Replace the parts the cursor visits in every state. */
  parts?: MeasurePart[];
  /** Names the figure for screen readers. */
  label?: string;
  className?: string;
}

/* ── State player shared by the three subjects ── */

interface SubjectFrameProps<P> extends SubjectShell<P> {
  defaults: InspectState<P>[];
  defaultParts: MeasurePart[];
  defaultLabel: string;
  render: (state: InspectState<P>) => ReactNode;
  /** The faded neighbours around the card on a wide stage. */
  around?: { before: ReactNode; after: ReactNode };
  ready?: boolean;
}

function SubjectFrame<P>({
  defaults,
  defaultParts,
  defaultLabel,
  render,
  around,
  ready = true,
  states: statesProp,
  value,
  defaultValue,
  onValueChange,
  autoplay = false,
  parts,
  label,
  className,
  ...overlay
}: SubjectFrameProps<P>) {
  const states = statesProp ?? defaults;
  const [own, setOwn] = useState(defaultValue ?? states[0]?.id);
  const id = value ?? own;
  // `states={[]}` hides the switch and shows the subject's own default state.
  const pool = states.length ? states : defaults;
  const current = pool.find((s) => s.id === id) ?? pool.find((s) => s.id === defaultValue) ?? pool[0];
  const rootRef = useRef<HTMLDivElement>(null);
  const { live, reduced } = useLive(rootRef);
  const [halted, setHalted] = useState(false);

  const set = (next: string) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  // What the running interval reads, so new props do not restart its 3 seconds.
  const latest = useRef({ id, set, states });
  useEffect(() => {
    latest.current = { id, set, states };
  });

  useEffect(() => {
    if (!autoplay || halted || !live || reduced || states.length < 2) return;
    const t = window.setInterval(() => {
      const { id: at, set: go, states: list } = latest.current;
      const i = list.findIndex((s) => s.id === at);
      go(list[(i + 1) % list.length]!.id);
    }, 3000);
    return () => window.clearInterval(t);
  }, [autoplay, halted, live, reduced, states.length]);

  const halt = () => setHalted(true);
  if (!current) return null;
  return (
    <div ref={rootRef} className={cn("w-full", className)} onPointerEnter={halt} onFocusCapture={halt}>
      <InspectMeasure
        {...overlay}
        label={label ?? defaultLabel}
        before={around?.before}
        after={around?.after}
        parts={parts ?? current.parts ?? defaultParts}
        hold={current.measureHold ?? 0}
        controls={
          states.length > 0 ? (
            <SegmentedControl
              aria-label="State"
              size="sm"
              value={current.id}
              onValueChange={(v) => {
                halt();
                set(v);
              }}
              options={states.map((s) => ({ value: s.id, label: s.label }))}
            />
          ) : undefined
        }
      >
        {ready ? render(current) : null}
      </InspectMeasure>
    </div>
  );
}

/* ── Approval ── */

const APPROVAL_PARTS: MeasurePart[] = [
  { target: "article > div:last-child", name: "Actions" },
  { target: "article > div:last-child > button:last-child", name: "Approve" },
  { target: "article > div:first-child", name: "Header" },
  { target: "[data-slot=code-block]", name: "Payload" },
];
const RESOLVED_PARTS: MeasurePart[] = [
  { target: "ul > li:nth-child(1)", name: "Row" },
  { target: "ul > li:nth-child(2)", name: "Row" },
  { target: "ul > li:first-child > div > span:first-child", name: "Decision" },
];

export const DEPLOY: Actor[] = [{ id: "deploy", type: "agent", label: "Deploy agent", root: true }];

export function approvalDemo(now: number, kind: "pending" | "approved" | "denied"): Approval[] {
  const detail = "3 services, 14 files changed\nRollback: previous build";
  if (kind === "pending") return [{ id: "a1", actor: "deploy", title: "Deploy to production", detail, requestedAt: now - 120_000 }];
  return [
    {
      id: "a1",
      actor: "deploy",
      title: "Deploy to production",
      detail,
      requestedAt: now - 150_000,
      decision: kind,
      decidedAt: now - (kind === "approved" ? 20_000 : 35_000),
    },
    { id: "a2", actor: "deploy", title: "Deploy to staging", requestedAt: now - 3_600_000, decision: "approved", decidedAt: now - 58 * 60_000 },
  ];
}

const NEIGHBOUR_ACTORS: Actor[] = [...DEPLOY, { id: "security", type: "agent", label: "Security agent" }, { id: "billing", type: "agent", label: "Billing agent" }];

function ApprovalNeighbour({ now, actor, title, detail }: { now: number; actor: string; title: string; detail: string }) {
  const approvals: Approval[] = [{ id: actor, actor, title, detail, requestedAt: now - 60_000 }];
  return (
    <div className="mx-auto w-[24rem] max-w-full pb-3">
      <ApprovalPrompt actors={NEIGHBOUR_ACTORS} approvals={approvals} live={false} />
    </div>
  );
}

export interface InspectApprovalProps extends Partial<ApprovalPromptProps>, SubjectShell<Partial<ApprovalPromptProps>> {}

/** The Approval Prompt, measured part by part. */
export function InspectApproval({ states, value, defaultValue, onValueChange, autoplay, parts, label, className, mirror, delay, still, narrowBelow, link, ...promptProps }: InspectApprovalProps) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 2000);
    return () => window.clearInterval(t);
  }, []);
  // Until the clock mounts nothing that shows a time renders (`ready`), so 0 is never on screen.
  const t = now ?? 0;
  const defaults: InspectState<Partial<ApprovalPromptProps>>[] = [
    { id: "pending", label: "Pending", props: { approvals: approvalDemo(t, "pending"), actors: DEPLOY } },
    { id: "approved", label: "Approved", props: { approvals: approvalDemo(t, "approved"), actors: DEPLOY }, parts: RESOLVED_PARTS },
    { id: "denied", label: "Denied", props: { approvals: approvalDemo(t, "denied"), actors: DEPLOY }, parts: RESOLVED_PARTS },
  ];
  return (
    <SubjectFrame
      {...{ states, value, defaultValue, onValueChange, autoplay, parts, label, className, mirror, delay, still, narrowBelow }}
      link={link}
      defaults={defaults}
      defaultParts={APPROVAL_PARTS}
      defaultLabel="Approval prompt, inspected"
      ready={now !== null}
      around={{
        before: now === null ? null : <ApprovalNeighbour now={now} actor="security" title="Rotate the staging API key" detail={"1 key, 2 services\nOld key revoked after 10 minutes"} />,
        after: now === null ? null : <ApprovalNeighbour now={now} actor="billing" title="Send 18 invoice reminders" detail={"18 customers, 3 days overdue\nTemplate: gentle reminder"} />,
      }}
      render={(s) => {
        const pending = (s.props?.approvals ?? promptProps.approvals ?? []).some((a) => !a.decision);
        return (
          <div className={cn("mx-auto flex min-h-[10.75rem] w-[24rem] max-w-full flex-col justify-center", pending && "pb-3")}>
            <ApprovalPrompt actors={DEPLOY} live={false} {...promptProps} {...s.props} />
          </div>
        );
      }}
    />
  );
}

/* ── Composer ── */

const COMPOSER_TEXT = "Summarise last night's failed runs and suggest one fix each";
const COMPOSER_TOOLBAR = "div.mt-1.flex.items-center";
const composerParts = (send: string): MeasurePart[] => [
  { target: COMPOSER_TOOLBAR, name: "Toolbar" },
  { target: "textarea", name: "Input" },
  { target: `button[aria-label=${send}]`, name: send },
];

const AUTO_MODEL = [{ id: "auto", name: "Auto", icon: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" aria-hidden="true"><path d="M8 2 9.7 6.3 14 8 9.7 9.7 8 14 6.3 9.7 2 8l4.3-1.7L8 2z" /></svg> }];

export interface InspectComposerProps extends Partial<Omit<ChatComposerProps, "value" | "defaultValue" | "onValueChange">>, SubjectShell<Partial<ChatComposerProps>> {}

/** The Chat Composer, measured part by part. The text comes from the state. */
export function InspectComposer({ states, value, defaultValue, onValueChange, autoplay, parts, label, className, mirror, delay, still, narrowBelow, link, ...composerProps }: InspectComposerProps) {
  const defaults: InspectState<Partial<ChatComposerProps>>[] = [
    { id: "empty", label: "Empty", props: { value: "" }, parts: composerParts("Send") },
    { id: "typing", label: "Typing", props: { value: COMPOSER_TEXT }, parts: composerParts("Send") },
    { id: "sending", label: "Sending", props: { value: COMPOSER_TEXT, busy: true }, parts: composerParts("Stop") },
  ];
  return (
    <SubjectFrame
      {...{ states, value, defaultValue, onValueChange, autoplay, parts, label, className, mirror, delay, still, narrowBelow }}
      defaultValue={defaultValue ?? "typing"}
      link={link}
      defaults={defaults}
      defaultParts={composerParts("Send")}
      around={{
        before: <ComposerNeighbour value="Draft the release notes for 2.4 from the merged pull requests" />,
        after: <ComposerNeighbour value="Which tests failed on main last night?" />,
      }}
      defaultLabel="Chat composer, inspected"
      render={(s) => (
        <div className="mx-auto w-[26rem] max-w-full">
          <ComposerSubject {...composerProps} {...s.props} />
        </div>
      )}
    />
  );
}

function ComposerNeighbour({ value }: { value: string }) {
  return (
    <div className="mx-auto w-[26rem] max-w-full">
      <ComposerSubject value={value} />
    </div>
  );
}

/** The composer as the subjects and the Showcase Stage examples use it: a controlled text, the Auto model. */
export function ComposerSubject({ value, ...props }: Partial<ChatComposerProps>) {
  const [text, setText] = useState(value ?? "");
  const [last, setLast] = useState(value);
  if (last !== value) {
    setLast(value);
    setText(value ?? "");
  }
  return <ChatComposer placeholder="Ask the release agent anything" models={AUTO_MODEL} defaultModel="auto" footer={false} onSubmit={() => {}} {...props} value={text} onValueChange={setText} />;
}

/* ── Agent card ── */

const cardOf = (root: HTMLElement) => root.firstElementChild as HTMLElement | null;
const AGENT_CARD_PARTS: MeasurePart[] = [
  { target: "ul > li:first-child", name: "Call" },
  { target: (root) => cardOf(root)?.lastElementChild, name: "Rate" },
  { target: "ul > li:first-child > span:last-child", name: "Duration" },
  { target: (root) => cardOf(root)?.firstElementChild, name: "Header" },
  { target: "p", name: "Status" },
];

const GLOBE = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
  </svg>
);
const LENS = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M16 16l5 5" />
  </svg>
);

export const RESEARCHER: Actor = { id: "researcher", type: "agent", label: "Researcher", root: true };
export const PEERS: Actor[] = [
  { id: "fetch", type: "tool", label: "fetch_page", icon: GLOBE },
  { id: "search", type: "tool", label: "search", icon: LENS },
  { id: "writer", type: "agent", label: "Writer" },
];
const HUES: Record<string, string> = { fetch: "#8b5cf6", search: "#0ea5e9", writer: "#14b8a6", researcher: "#6366f1" };

function span(now: number, id: string, from: string, to: string, summary: string, ms?: number): Span {
  const startedAt = now - 30_000;
  return ms === undefined ? { id, from, to, startedAt, summary } : { id, from, to, startedAt, endedAt: startedAt + ms, outcome: "success", summary };
}

export interface InspectAgentCardProps extends SubjectShell<Partial<AgentCardProps>> {
  /** The agent or tool the card is about. Default: a researcher agent. */
  actor?: Actor;
  /** Its state; the summary word takes the state colour. Default busy. */
  state?: ActorState;
  /** Newest first: who it called or was called by, with the time per call. Default: three calls. */
  recent?: Span[];
  /** The other end of each call. Default: three. */
  peers?: Actor[];
  /** Calls in the last minute. Default 6. */
  spansPerMinute?: number;
  /** The card's close button. */
  onClose?: () => void;
}

export interface AgentCardProps {
  actor: Actor;
  state: ActorState;
  recent: Span[];
  peers: Actor[];
  spansPerMinute: number;
  onClose: () => void;
}

/** The Agent Graph's detail card, in the popover surface it opens in. */
export function InspectAgentCard({ states, value, defaultValue, onValueChange, autoplay, parts, label, className, mirror, delay, still, narrowBelow, link, actor, state, recent, peers, spansPerMinute, onClose }: InspectAgentCardProps) {
  const make = (s: ActorState, activity: string, spend: number, calls: Span[], perMinute: number): Partial<AgentCardProps> => ({
    actor: { ...RESEARCHER, state: s, activity, spend },
    state: s,
    recent: calls,
    peers: PEERS,
    spansPerMinute: perMinute,
  });
  // The demo calls start 30s before a clock read after mount; until then nothing that shows them renders.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setNow(Date.now());
  }, []);
  const t = now ?? 0;
  const done = () => [span(t, "s1", "researcher", "fetch", "pricing page", 412), span(t, "s2", "researcher", "search", "3 results", 286), span(t, "s3", "writer", "researcher", "brief", 1840)];
  const defaults: InspectState<Partial<AgentCardProps>>[] = [
    { id: "working", label: "Working", props: make("busy", "reading 4 sources", 0.42, done(), 6) },
    {
      id: "waiting",
      label: "Waiting on you",
      props: make("blocked", "asks to read a paid report", 0.42, [span(t, "s0", "researcher", "fetch", "paid report"), span(t, "s1", "researcher", "fetch", "pricing page", 412), span(t, "s2", "researcher", "search", "3 results", 286)], 4),
    },
    { id: "done", label: "Done", props: make("finished", "brief sent to Writer", 0.61, done(), 0) },
  ];
  const own: Partial<AgentCardProps> = { actor, state, recent, peers, spansPerMinute, onClose };
  const clean = Object.fromEntries(Object.entries(own).filter(([, v]) => v !== undefined)) as Partial<AgentCardProps>;
  return (
    <SubjectFrame
      {...{ states, value, defaultValue, onValueChange, autoplay, parts, label, className, mirror, delay, still, narrowBelow }}
      link={link}
      defaults={defaults}
      defaultParts={AGENT_CARD_PARTS}
      ready={now !== null}
      around={{
        before: now === null ? null : <AgentCardSubject actor={{ id: "planner", type: "agent", label: "Planner", state: "finished", activity: "plan sent to Researcher", spend: 0.07 }} state="finished" recent={done().slice(0, 2)} peers={PEERS} spansPerMinute={2} />,
        after: now === null ? null : <AgentCardSubject actor={{ id: "writer", type: "agent", label: "Writer", state: "busy", activity: "drafting the brief", spend: 0.18 }} state="busy" recent={done().slice(1)} peers={PEERS} spansPerMinute={3} />,
      }}
      defaultLabel="Agent detail card, inspected"
      render={(s) => <AgentCardSubject {...s.props} {...clean} />}
    />
  );
}

/** The Agent Graph detail card in its popover surface. */
export function AgentCardSubject({ actor = RESEARCHER, state = "busy", recent = [], peers = PEERS, spansPerMinute = 6, onClose = () => {} }: Partial<AgentCardProps>) {
  const root = actor;
  return (
    <div className="mx-auto w-[20rem] max-w-full rounded-2xl border bg-popover p-4 pb-3 text-popover-foreground shadow-lg">
      <DetailCard
        actor={actor}
        state={state}
        recent={recent}
        peers={peers}
        spansPerMinute={spansPerMinute}
        iconFor={(a) => actorIcon(a, a.id === root.id)}
        hueOf={(id) => HUES[id] ?? "#6366f1"}
        formatSpend={(n) => `$${n.toFixed(2)}`}
        closeRef={() => {}}
        onClose={onClose}
      />
    </div>
  );
}

/* ── The three subjects on one stage ── */

const DEFAULT_LINKS: Record<InspectSubject, { href: string; label: string }> = {
  approval: { href: "/docs/approval-prompt", label: "Open component" },
  composer: { href: "/docs/chat-composer", label: "Open component" },
  "agent-card": { href: "/docs/agent-graph", label: "Open component" },
};
const SUBJECT_LABEL: Record<InspectSubject, string> = { approval: "Approval", composer: "Composer", "agent-card": "Agent card" };

export interface InspectProps extends OverlayProps {
  /** The subject on the stage, controlled or not. Default "approval". */
  subject?: InspectSubject;
  defaultSubject?: InspectSubject;
  onSubjectChange?: (subject: InspectSubject) => void;
  /** The subjects on the switch above the stage. One hides the switch. Default all three. */
  subjects?: InspectSubject[];
  /** Each subject moves through its own states every 3s while on screen, until the visitor interacts. */
  autoplay?: boolean;
  /** A link under the stage per subject. Default: the real component's page. */
  links?: Partial<Record<InspectSubject, { href: string; label: string }>>;
  className?: string;
}

/** Real components seen like a selection in a design tool: three subjects on one stage. */
export function Inspect({ subject, defaultSubject = "approval", onSubjectChange, subjects = ["approval", "composer", "agent-card"], autoplay = false, links = DEFAULT_LINKS, className, ...overlay }: InspectProps) {
  const [own, setOwn] = useState<InspectSubject>(defaultSubject);
  const current = subject ?? own;
  const shown = subjects.includes(current) ? current : (subjects[0] ?? current);
  const common = { ...overlay, autoplay, link: links?.[shown] };
  return (
    <div className={cn("w-full", className)}>
      {subjects.length > 1 && (
        <div className="mb-3 flex justify-center">
          <SegmentedControl
            aria-label="Subject"
            size="sm"
            value={shown}
            onValueChange={(v) => {
              if (subject === undefined) setOwn(v as InspectSubject);
              onSubjectChange?.(v as InspectSubject);
            }}
            options={subjects.map((s) => ({ value: s, label: SUBJECT_LABEL[s] }))}
          />
        </div>
      )}
      <div key={shown} className="grid [animation:su-suin-in_120ms_both] motion-reduce:animate-none">
        <div className="min-w-0 [grid-area:1/1]">
          {shown === "approval" && <InspectApproval {...common} />}
          {shown === "composer" && <InspectComposer {...common} />}
          {shown === "agent-card" && <InspectAgentCard {...common} />}
        </div>
      </div>
    </div>
  );
}

export default Inspect;
