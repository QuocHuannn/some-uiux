"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useAbortable } from "@/lib/some-uiux/use-abortable";
import type { Actor, Approval, ApprovalDecision } from "@/lib/some-uiux/types";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { AgentLoader, type AgentPhase } from "@/components/ui/some-uiux/agent-loader/agent-loader";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import {
  LENGTHS,
  LENGTH_WORDS,
  SKELETON_LINES,
  TONES,
  emailPreview,
  messageTime,
  readDraft,
  splitFacts,
  validEmail,
  wordCount,
  wordCountText,
  type DraftRequest,
  type DraftResult,
  type EmailFact,
  type EmailLength,
  type EmailMessage,
  type EmailRecipient,
  type EmailTone,
  type OutgoingEmail,
} from "./ai-email-draft-utils";

export * from "./ai-email-draft-utils";

export interface AiEmailDraftProps {
  /** Who the reply goes to. An invalid address is flagged and cannot be sent to. */
  to: EmailRecipient;
  /** The subject of the reply. The agent may suggest another; the person can edit it. */
  subject: string;
  /** The conversation so far, oldest first. The last message shows above the draft; the whole thread goes to onDraft. */
  thread?: EmailMessage[];
  /** What the record knows that a reply might use. */
  facts: EmailFact[];
  /** Writes the reply. Unknown fact ids are dropped; an unreadable answer is an error. */
  onDraft: (req: DraftRequest, signal: AbortSignal) => Promise<DraftResult>;
  /** Sends the email, only after the person approves. A rejection shows an error with Try again. */
  onSend: (email: OutgoingEmail) => Promise<void>;
  /** The name on the approval card. Default "Email agent". */
  agentName?: string;
  defaultTone?: EmailTone;
  defaultLength?: EmailLength;
  className?: string;
}

type Stage = "idle" | "drafting" | "draft" | "approving" | "sending" | "sent";

interface Draft {
  body: string;
  /** The text as the agent wrote it, to tell an edit. */
  original: string;
  factIds: string[];
  length: EmailLength;
}

const AGENT_ID = "email-agent";
const FADE = "motion-safe:animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)]";

const CheckIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const SentIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3.5">
    <circle cx="8" cy="8" r="6" />
    <path d="M5.5 8.25l1.75 1.75 3.25-3.75" />
  </svg>
);

/** The loader strip: a phase, a label and an optional action on the right. */
function LoaderLine({ phase, label, action }: { phase: AgentPhase; label: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted/40 py-2 pl-4 pr-2">
      <AgentLoader phase={phase} label={label} className="min-h-7" />
      {action}
    </div>
  );
}

/** An agent drafts an email reply from the record; a person edits it and sends it only after approving. */
export function AiEmailDraft({ to, subject: subjectProp, thread = [], facts, onDraft, onSend, agentName = "Email agent", defaultTone = "warm", defaultLength = "medium", className }: AiEmailDraftProps) {
  const ids = useId();
  const [tone, setTone] = useState<EmailTone>(defaultTone);
  const [length, setLength] = useState<EmailLength>(defaultLength);
  const [instruction, setInstruction] = useState("");
  const [subject, setSubject] = useState(subjectProp);
  const subjectEdited = useRef(false);
  const [stage, setStage] = useState<Stage>("idle");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [previous, setPrevious] = useState<Draft | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [approval, setApproval] = useState<Approval | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const drafting = useAbortable();
  const call = useRef(0);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const addressOk = validEmail(to.email);
  const last = thread[thread.length - 1];
  const busy = stage === "drafting" || stage === "sending";
  const locked = busy || stage === "sent";
  const { used, unused } = useMemo(() => splitFacts(facts, draft?.factIds ?? []), [facts, draft?.factIds]);
  const actors = useMemo<Actor[]>(() => [{ id: AGENT_ID, type: "agent", label: agentName, root: true }], [agentName]);

  const runDraft = async () => {
    const before = stage === "drafting" ? previous : draft;
    const signal = drafting.next();
    const n = ++call.current;
    setPrevious(before);
    setDraftError(null);
    setSendError(null);
    setApproval(null);
    setStage("drafting");
    const req: DraftRequest = { tone, length, maxWords: LENGTH_WORDS[length], instruction: instruction.trim(), subject, facts, thread };
    let result: DraftResult | null = null;
    let failed = false;
    try {
      result = readDraft(await onDraft(req, signal), facts);
    } catch {
      failed = true;
    }
    // A late answer (cancelled, redrafted or unmounted since) is dropped.
    if (!mounted.current || n !== call.current || signal.aborted) return;
    if (!result) {
      setDraftError(failed ? "The draft did not come through." : "The agent's answer could not be read.");
      setStage(before ? "draft" : "idle");
      return;
    }
    if (result.subject && !subjectEdited.current) setSubject(result.subject);
    setDraft({ body: result.body, original: result.body, factIds: result.factIds, length });
    setStage("draft");
  };

  const cancel = () => {
    call.current++;
    drafting.cancel();
    setStage(previous ? "draft" : "idle");
    setDraft(previous);
  };

  const undo = () => {
    if (!previous) return;
    setDraft(previous);
    setPrevious(null);
  };

  const openApproval = () => {
    if (!draft || !addressOk) return;
    setSendError(null);
    setApproval({ id: `send-${Date.now()}`, actor: AGENT_ID, title: `Send this reply to ${to.email}`, detail: emailPreview(subject, draft.body), requestedAt: Date.now() });
    setStage("approving");
  };

  const send = async () => {
    if (!draft) return;
    setStage("sending");
    setSendError(null);
    try {
      await onSend({ to, subject, body: draft.body });
    } catch {
      if (!mounted.current) return;
      setSendError("The email was not sent.");
      setStage("draft");
      return;
    }
    if (!mounted.current) return;
    setDone(true);
    setTimeout(() => {
      if (!mounted.current) return;
      setDone(false);
      setSentTo(to.email);
      setStage("sent");
    }, 280);
  };

  const decide = (_a: Approval, d: ApprovalDecision) => {
    setApproval(null);
    if (d === "approved") void send();
    else setStage("draft");
  };

  const reset = () => {
    setDraft(null);
    setPrevious(null);
    setSentTo(null);
    setInstruction("");
    setStage("idle");
  };

  const count = draft ? wordCount(draft.body) : 0;
  const edited = !!draft && draft.body !== draft.original;

  return (
    <section aria-label={`Reply to ${to.name}`} className={cn("flex w-full flex-col gap-3 rounded-2xl border bg-card p-5 text-card-foreground", className)}>
      <header className="flex items-center gap-3">
        <Avatar label={to.name} src={to.avatar} size="md" shape="circle" decorative />
        <div className="min-w-0">
          <p className="truncate text-[13.5px] font-semibold leading-5">{to.name}</p>
          <p className={cn("truncate text-[12.5px] leading-[18px]", addressOk ? "text-muted-foreground" : "text-red-600 dark:text-red-400")}>
            {to.email || "No address"}
            {!addressOk && <span className="ml-1.5 font-medium">· Not a valid address</span>}
          </p>
        </div>
      </header>

      {last && (
        <figure className="mt-2 rounded-xl bg-muted/50 px-3.5 py-2.5">
          <figcaption className="text-[11.5px] font-medium leading-4 text-foreground/80">
            {last.from} · {messageTime(last.at)}
          </figcaption>
          <p className="mt-1 line-clamp-3 text-[12.3px] leading-5 text-muted-foreground">{last.body}</p>
        </figure>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${ids}-subject`} className="text-[12.5px] text-muted-foreground">
          Subject
        </label>
        <Input
          id={`${ids}-subject`}
          className="h-8"
          value={subject}
          disabled={locked}
          onChange={(e) => {
            subjectEdited.current = true;
            setSubject(e.target.value);
          }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <div className="flex items-center gap-2">
          <span id={`${ids}-tone`} className="text-[12.5px] text-muted-foreground">
            Tone
          </span>
          <SegmentedControl size="sm" aria-label="Tone" value={tone} onValueChange={(v) => setTone(v as EmailTone)} options={TONES} disabled={locked} />
        </div>
        <div className="flex items-center gap-2">
          <span id={`${ids}-length`} className="text-[12.5px] text-muted-foreground">
            Length
          </span>
          <SegmentedControl size="sm" aria-label="Length" value={length} onValueChange={(v) => setLength(v as EmailLength)} options={LENGTHS} disabled={locked} />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${ids}-ask`} className="text-[12.5px] text-muted-foreground">
          Anything to include? (optional)
        </label>
        <Input id={`${ids}-ask`} className="h-8" placeholder="Offer a call on Thursday" value={instruction} disabled={locked} onChange={(e) => setInstruction(e.target.value)} />
      </div>

      <div className="flex items-center gap-2">
        <Button variant={draft || busy ? "secondary" : "primary"} disabled={locked} onClick={runDraft}>
          {draft || (stage === "drafting" && previous) ? "Redraft" : "Draft reply"}
        </Button>
        {previous && draft && stage === "draft" && (
          <Button variant="ghost" onClick={undo}>
            Undo
          </Button>
        )}
      </div>

      {draftError && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/5 py-2 pl-4 pr-2 text-[13px] text-red-700 dark:text-red-300">
          <span>{draftError}</span>
          <Button variant="secondary" size="sm" onClick={runDraft}>
            Try again
          </Button>
        </div>
      )}

      {stage === "drafting" && (
        <>
          <LoaderLine
            phase="write"
            label={`Drafting from ${facts.length} ${facts.length === 1 ? "fact" : "facts"}`}
            action={
              <Button variant="ghost" size="sm" onClick={cancel}>
                Cancel
              </Button>
            }
          />
          <div aria-hidden className="flex flex-col gap-3 rounded-xl border px-3 py-4">
            {Array.from({ length: SKELETON_LINES[length] }, (_, i) => (
              <span key={i} className={cn("h-3 animate-pulse rounded-full bg-muted motion-reduce:animate-none", i === SKELETON_LINES[length] - 1 ? "w-2/5" : i % 4 === 3 ? "w-4/5" : "w-full")} />
            ))}
          </div>
        </>
      )}

      {stage === "idle" && !draftError && (
        <div className="mt-1.5 rounded-xl border border-dashed px-4 pb-5 pt-[18px]">
          <p className="text-[13px] leading-5 text-muted-foreground">No draft yet. The agent can use these from the record:</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {facts.map((f) => (
              <li key={f.id} className="rounded-md bg-muted px-2 py-px text-[12.5px] leading-5 text-foreground/80">
                {f.label}
              </li>
            ))}
          </ul>
        </div>
      )}

      {draft && stage !== "drafting" && (
        <div key={draft.original} className={cn("flex flex-col gap-4", FADE)}>
          {stage === "sending" && <LoaderLine phase={done ? "done" : "tool"} label={done ? "Sent" : "Sending"} />}
          {stage === "sent" && sentTo && (
            <div role="status" className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/8 py-2 pl-4 pr-2 text-[13px] text-emerald-800 dark:text-emerald-300">
              <span className="flex items-center gap-2">
                <SentIcon />
                Sent to {sentTo}
              </span>
              <Button variant="ghost" size="sm" className="text-emerald-800 dark:text-emerald-300" onClick={reset}>
                Write another
              </Button>
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Textarea
              aria-label="Draft"
              autosize
              minRows={4}
              maxRows={24}
              value={draft.body}
              readOnly={locked}
              onChange={(e) => setDraft({ ...draft, body: e.target.value })}
              className={cn("rounded-xl px-3 py-2.5 text-[13.5px] leading-[22px]", locked && "text-muted-foreground")}
            />
            <p className="text-[12px] text-muted-foreground" aria-live="polite">
              {wordCountText(count, length)}
              {edited && <span className="ml-1.5 font-medium text-foreground/80">· Edited</span>}
            </p>
          </div>

          <div>
            <p className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-muted-foreground">Used from the record</p>
            {used.length ? (
              <ul className="mt-2 flex flex-col gap-1.5">
                {used.map((f) => (
                  <li key={f.id} className="flex items-start gap-2 text-[13px] leading-5">
                    <CheckIcon className="mt-[3px] size-3.5 flex-none text-emerald-600 dark:text-emerald-400" />
                    <span>
                      <span className="font-medium">{f.label}:</span> {f.value}
                      {f.source && <span className="text-muted-foreground"> · {f.source}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[13px] text-muted-foreground">The draft did not use any facts from the record.</p>
            )}
            {unused.length > 0 && <p className="mt-2 text-[12px] text-muted-foreground/80">Not used: {unused.map((f) => f.label).join(", ")}</p>}
          </div>

          {stage !== "sent" && (
            <div className="flex flex-col gap-3 border-t pt-4">
              <div className="flex flex-wrap items-center gap-3">
                <Button variant={stage === "draft" && addressOk ? "primary" : "secondary"} disabled={stage !== "draft" || !addressOk || !draft.body.trim()} onClick={openApproval}>
                  Send for approval
                </Button>
                {!addressOk && <span className="text-[12.5px] text-red-600 dark:text-red-400">Fix the address to send this reply.</span>}
              </div>
              {sendError && (
                <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/5 py-2 pl-4 pr-2 text-[13px] text-red-700 dark:text-red-300">
                  <span>{sendError}</span>
                  <Button variant="secondary" size="sm" onClick={() => void send()}>
                    Try again
                  </Button>
                </div>
              )}
              {approval && (
                <div className={FADE}>
                  <ApprovalPrompt approvals={[approval]} actors={actors} onDecision={decide} live />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default AiEmailDraft;
