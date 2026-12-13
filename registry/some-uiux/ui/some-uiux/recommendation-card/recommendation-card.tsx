"use client";
/** @registry name="recommendation-card" type="ui" title="Recommendation Card" description="One recommendation an agent makes in its reply, with its reason and how sure it is, an Accept button and the alternatives a click away. Accepting or picking an alternative sends the choice and leaves a receipt." */
// Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/recommendation-card.tsx @37792a4.

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";
import { AnswerCardFooter, ChevronGlyph, FooterNote, LiveNote, ReceiptNote, SparkGlyph, SubmitError, answerCardClass, useAnswerSubmit, useKeepFocus } from "@/lib/some-uiux/answer-card";

export type RecommendationConfidence = "low" | "medium" | "high";

export interface RecommendationAlternative {
  id: string;
  label: string;
  description?: string;
}

export interface RecommendationCardProps {
  /** The recommendation itself, as a short sentence: "Move to the Team plan". */
  title: ReactNode;
  /** Plain text of the recommendation for the receipt and screen readers. Default: `title` when it is a string. */
  titleText?: string;
  /** What was asked, shown small above the title. */
  question?: ReactNode;
  /** Why: a sentence or two. */
  children?: ReactNode;
  /** How sure the agent is: three bars and a word, never colour alone. */
  confidence?: RecommendationConfidence;
  /** Replaces "High confidence" and the like. */
  confidenceLabel?: string;
  alternatives?: RecommendationAlternative[];
  /** Id sent when the recommendation is accepted. Default "recommended". */
  id?: string;
  /** The id that was sent: `id` or an alternative's. With `submitted` it renders a past turn. */
  value?: string;
  defaultValue?: string;
  submitted?: boolean;
  defaultSubmitted?: boolean;
  /** Sends the choice. A promise keeps that button busy; a rejection keeps the card open with the reason. */
  onSubmit?: (id: string) => void | Promise<unknown>;
  /** Default "Accept". */
  acceptLabel?: string;
  /** Default "Other options". */
  alternativesLabel?: string;
  /** Open the alternatives on mount. */
  defaultShowAlternatives?: boolean;
  disabled?: boolean;
  /** Default "No longer taking answers". */
  disabledNote?: ReactNode;
  className?: string;
}

const CONFIDENCE: Record<RecommendationConfidence, { bars: number; label: string }> = {
  low: { bars: 1, label: "Low confidence" },
  medium: { bars: 2, label: "Medium confidence" },
  high: { bars: 3, label: "High confidence" },
};

/**
 * One recommendation with its reason and confidence. Accept sends it; Other options folds open the alternatives, each
 * with its own button. While a choice is sending its button is busy and the rest are off; once it lands the card
 * says what was chosen. The confidence is three bars and a word, so it never depends on colour.
 */
export function RecommendationCard({
  title,
  titleText,
  question,
  children,
  confidence,
  confidenceLabel,
  alternatives = [],
  id = "recommended",
  value,
  defaultValue,
  submitted,
  defaultSubmitted,
  onSubmit,
  acceptLabel = "Accept",
  alternativesLabel = "Other options",
  defaultShowAlternatives = false,
  disabled = false,
  disabledNote = "No longer taking answers",
  className,
}: RecommendationCardProps) {
  const uid = useId();
  const [own, setOwn] = useState<string | undefined>(defaultValue);
  const [showAlt, setShowAlt] = useState(defaultShowAlternatives);
  const [trying, setTrying] = useState<string | null>(null);
  const chosenId = value ?? own;
  const { done, pending, error, submit } = useAnswerSubmit<[string]>({
    submitted,
    defaultSubmitted,
    onSubmit: (pick) => {
      if (value === undefined) setOwn(pick);
      return onSubmit?.(pick);
    },
    disabled,
  });
  const { ref, focusProps } = useKeepFocus<HTMLElement>();
  const name = titleText ?? (typeof title === "string" ? title : "the recommendation");
  const alt = alternatives.find((a) => a.id === chosenId);
  const receipt = alt ? `Went with ${alt.label}` : `Accepted: ${name}`;
  const conf = confidence ? CONFIDENCE[confidence] : null;

  const choose = async (pick: string) => {
    setTrying(pick);
    const ok = await submit(pick);
    if (!ok && value === undefined) setOwn(defaultValue);
    setTrying(null);
  };

  return (
    <section
      ref={ref}
      tabIndex={-1}
      {...focusProps}
      data-slot="recommendation-card"
      data-state={done ? "submitted" : pending ? "pending" : disabled ? "disabled" : "idle"}
      aria-labelledby={`${uid}-t`}
      aria-busy={pending || undefined}
      className={cn(answerCardClass, "max-w-md", className)}
    >
      <MotionStyle />
      {question ? <p className="mb-1.5 text-[12.5px] leading-snug text-muted-foreground">{question}</p> : null}
      <div className="flex items-start gap-2.5">
        <span aria-hidden="true" className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_10%,transparent)] text-foreground">
          <SparkGlyph className="size-3.5" />
        </span>
        <h3 id={`${uid}-t`} className={cn("min-w-0 text-[15px] leading-snug font-semibold tracking-tight text-pretty", done && alt && "text-muted-foreground line-through decoration-foreground/30")}>
          {title}
        </h3>
      </div>
      {children ? <div className="mt-2 text-[13.5px] leading-relaxed text-pretty text-foreground/85">{children}</div> : null}
      {conf ? (
        <p className="mt-3 flex items-center gap-2 text-[12.5px] text-muted-foreground">
          <span aria-hidden="true" className="flex items-end gap-[3px]">
            {[0, 1, 2].map((b) => (
              <span key={b} className={cn("w-1 rounded-full", b < conf.bars ? "bg-foreground/70" : "bg-foreground/15")} style={{ height: 6 + b * 3 }} />
            ))}
          </span>
          {confidenceLabel ?? conf.label}
        </p>
      ) : null}

      {!done && alternatives.length ? (
        <Fold open={showAlt}>
          <ul id={`${uid}-alt`} aria-label={alternativesLabel} className="mt-3 grid gap-1.5">
            {alternatives.map((a) => (
              <li key={a.id} className="flex items-center gap-3 rounded-xl border px-3 py-2.5">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="leading-snug break-words">{a.label}</span>
                  {a.description ? <span className="text-[12.5px] leading-snug break-words text-muted-foreground">{a.description}</span> : null}
                </span>
                {!disabled ? (
                  <Button size="sm" variant="secondary" aria-label={`Use ${a.label}`} loading={pending && trying === a.id} disabled={pending && trying !== a.id} onClick={() => void choose(a.id)}>
                    Use this
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </Fold>
      ) : null}

      <SubmitError message={done || disabled ? null : error} />
      <AnswerCardFooter>
        {done ? (
          <ReceiptNote>{receipt}</ReceiptNote>
        ) : disabled ? (
          <FooterNote>{disabledNote}</FooterNote>
        ) : (
          <>
            {alternatives.length ? (
              <Button
                variant="ghost"
                size="md"
                aria-expanded={showAlt}
                aria-controls={showAlt ? `${uid}-alt` : undefined}
                onClick={() => setShowAlt((v) => !v)}
                iconRight={<ChevronGlyph className={cn("transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", showAlt && "rotate-90")} />}
                className="-ml-2 mr-auto"
              >
                {alternativesLabel}
              </Button>
            ) : null}
            <Button size="md" loading={pending && trying === id} disabled={pending && trying !== id} onClick={() => void choose(id)}>
              {acceptLabel}
            </Button>
          </>
        )}
      </AnswerCardFooter>
      <LiveNote>{done ? receipt : pending ? "Sending" : ""}</LiveNote>
    </section>
  );
}

export default RecommendationCard;
