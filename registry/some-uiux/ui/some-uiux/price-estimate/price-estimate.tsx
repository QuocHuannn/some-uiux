"use client";
/** @registry name="price-estimate" type="ui" title="Price Estimate" description="A price range that narrows with every answer. Each question says how much its answer can take off the range, and then how much it did; not knowing is an answer too, and the lines always add up to the range on show." */

import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { cn, NONE, orSample } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle, SwapText } from "@/lib/some-uiux/motion";
import { RadioGroup } from "../radio-group";
import { addOf, askedAnswers, chosenOption, estimatePrice, isAsked, priceText, rangeOf, tookOff, UNSURE, widthOf, worthOf, type PriceAnswers, type PriceQuestion, type PriceRange } from "./price-estimate-utils";

export type { PriceAnswers, PriceOption, PriceQuestion, PriceRange } from "./price-estimate-utils";

export interface PriceEstimateResult {
  /** Answers to the questions that are asked now. */
  answers: PriceAnswers;
  /** The cheapest and the dearest it can be, in minor units. */
  range: PriceRange;
  /** Questions without an answer, or with "I don't know". */
  open: number;
}

export interface PriceEstimateProps {
  title?: ReactNode;
  description?: ReactNode;
  /** What is always in the price. Minor units. */
  base?: { label: string; price: number | PriceRange };
  questions?: readonly PriceQuestion[];
  value?: PriceAnswers;
  defaultValue?: PriceAnswers;
  onValueChange?: (answers: PriceAnswers, result: PriceEstimateResult) => void;
  /** ISO 4217 code. Default "USD". */
  currency?: string;
  /** Fixed by default, so server and client print the same digits. */
  locale?: string;
  /** The answer for people who can't say. null leaves it out. */
  unsureLabel?: string | null;
  /** Under the sums: a button, a promise. Gets the estimate as it stands. */
  footer?: ReactNode | ((result: PriceEstimateResult) => ReactNode);
  /** Heading level of the title. Default 3. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

const PIANO: readonly PriceQuestion[] = [
  { id: "kind", ask: "What kind of piano is it?", options: [{ id: "upright", label: "An upright", add: 0 }, { id: "baby", label: "A baby grand", add: 18000 }, { id: "grand", label: "A full grand", add: 32000 }] },
  { id: "stairs", ask: "Are there stairs on the way?", hint: "Count both ends: out of one home and into the other.", options: [{ id: "none", label: "None, or a lift it fits in", add: 0 }, { id: "few", label: "A few steps", add: 4000 }, { id: "flight", label: "A flight or more", add: [12000, 26000], note: "We look at the landing before we say how much." }] },
  { id: "far", ask: "How far does it go?", options: [{ id: "town", label: "Across town", add: 0 }, { id: "hour", label: "About an hour", add: [6000, 9000] }, { id: "day", label: "Further than that", add: [19000, 38000] }] },
  { id: "tune", ask: "Should we tune it after the move?", hint: "It needs two weeks to settle first.", options: [{ id: "yes", label: "Yes, please", line: "Tuning", add: 11000 }, { id: "no", label: "No, thanks", add: 0 }] },
];

const say = (r: PriceRange, money: (n: number) => string) => (r[0] === r[1] ? money(r[0]) : r[0] === 0 ? `up to ${money(r[1])}` : `${money(r[0])} to ${money(r[1])}`);

/** The range on a scale that is as wide as it was before the first answer, so what an answer takes off stays to be seen. */
function Scale({ range, widest, money }: { range: PriceRange; widest: PriceRange; money: (n: number) => string }) {
  const all = widthOf(widest) || 1;
  const vars = { "--su-lo": `min(${((range[0] - widest[0]) / all) * 100}%, 100% - 10px)`, "--su-hi": `${((widest[1] - range[1]) / all) * 100}%` } as CSSProperties;
  return (
    <div aria-hidden="true" className="mt-3">
      <div className="relative h-2.5 overflow-hidden rounded-full bg-muted forced-colors:border">
        <span
          style={vars}
          className="absolute inset-0 bg-[color:var(--su-accent,var(--primary))] transition-[clip-path] duration-(--su-dur-glide) ease-(--su-ease-glide) [clip-path:inset(0_min(var(--su-hi),100%_-_var(--su-lo)_-_10px)_0_var(--su-lo)_round_99px)] motion-reduce:transition-none rtl:[clip-path:inset(0_var(--su-lo)_0_min(var(--su-hi),100%_-_var(--su-lo)_-_10px)_round_99px)] forced-colors:bg-[Highlight]"
        />
      </div>
      <div className="mt-1.5 flex justify-between gap-4 text-[12px] text-muted-foreground tabular-nums">
        <span>{money(widest[0])}</span>
        <span>{money(widest[1])}</span>
      </div>
    </div>
  );
}

export function PriceEstimate(props: PriceEstimateProps) {
  // The sample job shows when neither a base nor questions are given.
  const data = orSample(props, { base: { label: "Three movers, a van and insurance", price: 24000 }, questions: PIANO });
  return <PriceEstimateView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function PriceEstimateView({ data, sample }: { data: PriceEstimateProps; sample: boolean }) {
  const {
    title = sample ? "Moving a piano" : "Your price",
    description = "Answer what you can. Every answer narrows the price.",
    base,
    questions = NONE,
    value,
    defaultValue = {},
    onValueChange,
    currency = "USD",
    locale = "en-US",
    unsureLabel = "I don’t know",
    footer,
    headingLevel = 3,
    className,
  } = data;
  const id = useId();
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
  const Sub = `h${headingLevel + 1}` as "h3" | "h4" | "h5";
  const [own, setOwn] = useState<PriceAnswers>(defaultValue);
  const answers = value ?? own;
  const money = priceText(locale, currency);
  const basis = addOf({ add: base?.price ?? 0 });

  const resultOf = (a: PriceAnswers): PriceEstimateResult => ({
    answers: askedAnswers(questions, a),
    range: estimatePrice(basis, questions, a),
    open: questions.filter((q) => isAsked(questions, q, a) && !chosenOption(q, a)).length,
  });
  const result = resultOf(answers);
  const { range, open } = result;
  const asked = questions.filter((q) => isAsked(questions, q, answers));
  const left = asked.filter((q) => !chosenOption(q, answers)).reduce<PriceRange>((sum, q) => [sum[0] + rangeOf(questions, q, answers)[0], sum[1] + rangeOf(questions, q, answers)[1]], [0, 0]);

  const answer = (question: string, option: string) => {
    // Answers of a branch that is closed now stay, for when somebody comes back to it.
    const next = { ...answers, [question]: option };
    if (value === undefined) setOwn(next);
    onValueChange?.(askedAnswers(questions, next), resultOf(next));
  };

  return (
    <section data-slot="price-estimate" aria-labelledby={`${id}-t`} className={cn("@container w-full rounded-2xl border bg-card text-card-foreground shadow-xs", className)}>
      <MotionStyle />
      <div className="grid gap-x-8 gap-y-6 p-4 @min-[42rem]:grid-cols-[minmax(0,1fr)_17rem] @min-[42rem]:grid-rows-[auto_auto_1fr] @min-[42rem]:p-6">
        <div className="min-w-0 @min-[42rem]:col-span-2">
          <Heading id={`${id}-t`} className="text-[16px] leading-snug font-semibold tracking-[-0.01em] text-balance">
            {title}
          </Heading>
          {description && <p className="mt-1 text-[13px] leading-relaxed text-pretty text-muted-foreground">{description}</p>}
        </div>
        <div className="-mt-1.5 min-w-0 @min-[42rem]:col-start-2 @min-[42rem]:row-start-2 @min-[42rem]:mt-0">
          <p role="status" className="text-[26px] leading-tight font-semibold tracking-[-0.02em] tabular-nums">
            <span className="sr-only">Price: </span>
            <SwapText value={say(range, money)}>{say(range, money)}</SwapText>
          </p>
          <Scale range={range} widest={estimatePrice(basis, questions, {})} money={money} />
        </div>

        <div className="grid content-start @min-[42rem]:col-start-1 @min-[42rem]:row-span-2 @min-[42rem]:row-start-2">
          {questions.map((q, i) => {
            const chosen = chosenOption(q, answers);
            const unsure = !chosen && answers[q.id] === UNSURE;
            const worth = worthOf(questions, q, answers);
            const took = tookOff(questions, q, answers);
            const line = chosen ? (took > 0 ? `Took ${money(took)} off the range` : "") : worth > 0 ? (unsure ? `Leaves the range up to ${money(worth)} wider` : `Can take up to ${money(worth)} off the range`) : "";
            return (
              <Fold key={q.id} open={isAsked(questions, q, answers)} className="-mx-1">
                {/* The space between questions folds away with the question. */}
                <div className={cn("px-1 pb-1", i > 0 && "pt-6")}>
                  <Sub id={`${id}-${q.id}`} className="text-[14.5px] leading-snug font-medium text-balance">
                    {q.ask}
                  </Sub>
                  {q.hint && <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">{q.hint}</p>}
                  <RadioGroup
                    aria-label={q.ask}
                    className="mt-2.5"
                    value={answers[q.id] ?? ""}
                    onValueChange={(v) => answer(q.id, v)}
                    options={[...q.options.map((o) => ({ value: o.id, label: o.label })), ...(unsureLabel ? [{ value: UNSURE, label: unsureLabel }] : [])]}
                  />
                  {line && (
                    <p className={cn("mt-2.5 text-[12.5px] leading-snug tabular-nums", chosen ? "font-medium" : "text-muted-foreground")}>
                      <SwapText value={line}>{line}</SwapText>
                    </p>
                  )}
                  <Fold open={!!chosen?.note}>
                    <p className="pt-1 text-[13px] leading-relaxed text-muted-foreground">{chosen?.note}</p>
                  </Fold>
                </div>
              </Fold>
            );
          })}
        </div>

        <div className="min-w-0 border-t pt-4 @min-[42rem]:col-start-2 @min-[42rem]:row-start-3">
          <dl className="grid gap-2 text-[13px] leading-snug">
            {[
              ...(base ? [{ key: "base", label: base.label, add: basis, soft: false }] : []),
              ...asked.flatMap((q) => {
                const o = chosenOption(q, answers);
                const add = o && addOf(o);
                // An answer that costs nothing has no line of its own.
                return add && (add[0] || add[1]) ? [{ key: q.id, label: o.line ?? o.label, add, soft: false }] : [];
              }),
              ...(open ? [{ key: "open", label: open === 1 ? "One open question" : `${open} open questions`, add: left, soft: true }] : []),
            ].map((r) => (
              <div key={r.key} className={cn("flex items-baseline justify-between gap-4", r.soft && "text-muted-foreground")}>
                <dt className="min-w-0 break-words">{r.label}</dt>
                <dd className="flex-none text-end tabular-nums">{say(r.add, money)}</dd>
              </div>
            ))}
            <div className="mt-1 flex items-baseline justify-between gap-4 border-t pt-2.5 font-semibold">
              <dt>In all</dt>
              <dd className="flex-none text-end tabular-nums">{say(range, money)}</dd>
            </div>
          </dl>
          {footer && <div className="mt-4">{typeof footer === "function" ? footer(result) : footer}</div>}
        </div>
      </div>
    </section>
  );
}

export default PriceEstimate;
