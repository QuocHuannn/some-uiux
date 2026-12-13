"use client";
/** @flow slug="qualify-a-lead" */

/**
 * Qualify a lead: the lead's score and the reasons behind it (Lead Score), the agent's lookup of the company to check
 * and apply (Enrichment Panel), a reply the agent drafts from the record and sends only after approval (AI Email
 * Draft), then the deal on the board (Deal Pipeline). Wire `onExplain` and `onDraft` to your model, `onEnrich` to the
 * lookup and `onApply` to save the accepted values, `onSend` to your mail service (and move the lead's deal), and
 * keep `deals` in step through `onDealsChange`. Facts applied on the Enrich screen go into the email's facts.
 * Steps and states: https://someuiux.ventrarocket.vn/flows/qualify-a-lead
 */
import { useId, useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { LeadScore, type ExplainAnswer, type ExplainContext, type LeadSignal, type ScorePoint } from "@/components/ui/some-uiux/blocks/crm/lead-score/lead-score";
import { EnrichmentPanel, normalizeFields, type EnrichmentChange, type EnrichmentField } from "@/components/ui/some-uiux/blocks/crm/enrichment-panel/enrichment-panel";
import { AiEmailDraft, type DraftRequest, type DraftResult, type EmailFact, type EmailMessage, type OutgoingEmail } from "@/components/ui/some-uiux/blocks/crm/ai-email-draft/ai-email-draft";
import { DealPipeline, type Deal, type DealMove, type PipelineStage } from "@/components/ui/some-uiux/blocks/crm/deal-pipeline";

export type QualifyALeadStage = "score" | "enrich" | "draft-email" | "pipeline";

export interface QualifyLead {
  name: string;
  company: string;
  /** Where the email goes. */
  email: string;
  avatar?: string;
}

export interface QualifyALeadFlowProps {
  /** The person and the company being qualified. */
  lead: QualifyLead;
  /** 0 to 100. 70 and up reads Hot. */
  score: number;
  /** The reasons, weight -100 to 100. */
  signals: LeadSignal[];
  /** Scores over time, oldest first: the sparkline and the trend. */
  history?: ScorePoint[];
  /** Draws "Why did it change?" on the score. */
  onExplain?: (ctx: ExplainContext, signal: AbortSignal) => Promise<ExplainAnswer>;
  /** Proposals the agent already has. Leave it out and the panel opens empty with Find details. */
  fields?: EnrichmentField[];
  /** Looks the company up. The signal fires on Cancel and when the screen closes. */
  onEnrich?: (signal: AbortSignal) => Promise<EnrichmentField[]>;
  /** Saves the accepted values. They then join the email's facts. */
  onApply?: (changes: EnrichmentChange[]) => void | Promise<void>;
  /** Undo after Apply: the values leave the email's facts; reverting the write is yours. */
  onUndoApply?: () => void;
  /** The subject of the reply. */
  subject: string;
  /** The conversation so far, oldest first. */
  thread?: EmailMessage[];
  /** What the record knows that the email might use. Applied enrichment is added to it (a fact with the same id wins). */
  facts: EmailFact[];
  /** Writes the reply. */
  onDraft: (req: DraftRequest, signal: AbortSignal) => Promise<DraftResult>;
  /** Sends the email after the person approves it. Move the lead's deal here, then the flow offers the board. */
  onSend: (email: OutgoingEmail) => Promise<void>;
  /** The name on the approval card. Default "Email agent". */
  agentName?: string;
  /** The board's columns. */
  stages: PipelineStage[];
  /** Every deal on the board. Controlled: feed back what `onDealsChange` sends. */
  deals: Deal[];
  /** The lead's deal: ringed on the board. */
  dealId?: string;
  /** ISO date (YYYY-MM-DD): close dates before it read overdue. */
  today?: string;
  currency?: string;
  /** A drop on the board. Return false to refuse it. */
  onMove?: (move: DealMove) => boolean | void;
  onDealOpen?: (deal: Deal) => void;
  onDealsChange?: (deals: Deal[]) => void;
  /** Controlled stage. Leave it out and the flow keeps its own. */
  stage?: QualifyALeadStage;
  defaultStage?: QualifyALeadStage;
  onStageChange?: (stage: QualifyALeadStage) => void;
  className?: string;
}

/** The row under a screen: Back on the left, the way on at the right. */
function Nav({ onBack, children }: { onBack?: () => void; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      {onBack ? (
        <Button variant="ghost" size="sm" onClick={onBack}>
          Back
        </Button>
      ) : (
        <span />
      )}
      {children}
    </div>
  );
}

const quote = (s: string) => `"${s.replace(/["\\]/g, "\\$&")}"`;

/** See why a lead scores hot, let the agent fill in the company, approve its email, and find the deal on the board. */
export function QualifyALeadFlow({
  lead,
  score,
  signals,
  history,
  onExplain,
  fields,
  onEnrich,
  onApply,
  onUndoApply,
  subject,
  thread,
  facts,
  onDraft,
  onSend,
  agentName,
  stages,
  deals,
  dealId,
  today,
  currency,
  onMove,
  onDealOpen,
  onDealsChange,
  stage: stageProp,
  defaultStage = "score",
  onStageChange,
  className,
}: QualifyALeadFlowProps) {
  const board = useId();
  const [own, setOwn] = useState<QualifyALeadStage>(defaultStage);
  const stage = stageProp ?? own;
  const go = (s: QualifyALeadStage) => {
    setOwn(s);
    onStageChange?.(s);
  };
  // What the lookup found, so Back to Enrich shows it again; what was applied, for the email; whether it went out.
  const [found, setFound] = useState<EnrichmentField[] | undefined>(undefined);
  const [applied, setApplied] = useState<EmailFact[]>([]);
  const [sent, setSent] = useState(false);

  const emailFacts = useMemo(() => {
    const known = new Set(facts.map((f) => f.id));
    return [...applied.filter((f) => !known.has(f.id)), ...facts];
  }, [applied, facts]);

  if (stage === "score") {
    return (
      <div className={cn("mx-auto flex w-full max-w-[560px] min-w-0 flex-col gap-3", className)}>
        <LeadScore subject={`${lead.name}, ${lead.company}`} score={score} signals={signals} history={history} onExplain={onExplain} />
        <Nav>
          <Button variant="primary" size="sm" onClick={() => go("enrich")}>
            Next: enrich {lead.company}
          </Button>
        </Nav>
      </div>
    );
  }

  if (stage === "enrich") {
    const proposals = found ?? fields;
    return (
      <div className={cn("flex w-full min-w-0 flex-col gap-3", className)}>
        <EnrichmentPanel
          subject={lead.company}
          fields={proposals}
          onEnrich={
            onEnrich &&
            (async (signal) => {
              const r = await onEnrich(signal);
              if (!signal.aborted) setFound(r);
              return r;
            })
          }
          onApply={async (changes) => {
            await onApply?.(changes);
            const byKey = new Map(normalizeFields(proposals).map((f) => [f.key, f]));
            const next = changes.map((c): EmailFact => ({ id: c.key, label: byKey.get(c.key)?.label ?? c.key, value: c.value, source: byKey.get(c.key)?.source?.label ?? "Enrichment" }));
            setApplied((cur) => [...next, ...cur.filter((f) => !next.some((n) => n.id === f.id))]);
          }}
          onUndo={() => {
            setApplied([]);
            onUndoApply?.();
          }}
        />
        <Nav onBack={() => go("score")}>
          {applied.length > 0 ? (
            <Button variant="primary" size="sm" onClick={() => go("draft-email")}>
              Next: write the email
            </Button>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => go("draft-email")}>
              Skip to the email
            </Button>
          )}
        </Nav>
      </div>
    );
  }

  if (stage === "draft-email") {
    return (
      <div className={cn("flex w-full min-w-0 flex-col gap-3", className)}>
        <AiEmailDraft
          to={{ name: lead.name, email: lead.email, avatar: lead.avatar }}
          subject={subject}
          thread={thread}
          facts={emailFacts}
          agentName={agentName}
          onDraft={onDraft}
          onSend={async (email) => {
            await onSend(email);
            setSent(true);
          }}
        />
        <Nav onBack={() => go("enrich")}>
          {sent && (
            <Button variant="primary" size="sm" onClick={() => go("pipeline")}>
              Next: find the deal on the board
            </Button>
          )}
        </Nav>
      </div>
    );
  }

  return (
    <div data-qualify-board={board} className={cn("flex w-full min-w-0 flex-col gap-3", className)}>
      {dealId && (
        <style>{`[data-qualify-board=${quote(board)}] [data-deal-id=${quote(dealId)}] > div { border-color: color-mix(in srgb, var(--primary) 55%, transparent); box-shadow: 0 0 0 1px color-mix(in srgb, var(--primary) 55%, transparent); }`}</style>
      )}
      <DealPipeline
        title="Pipeline"
        stages={stages}
        deals={deals}
        today={today}
        currency={currency}
        columnMinWidth={220}
        onMove={onMove}
        onDealOpen={onDealOpen}
        onDealsChange={onDealsChange}
      />
    </div>
  );
}

export default QualifyALeadFlow;
