"use client";
/** @registry part-of="template-home-repairs" */
/* What is wrong, a few questions about it, and the price range they narrow. */
import type { ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import type { Crew, Problem, Range } from "./home-repairs-data";
import { chosen, comesUp, estimate, hoursText, rangeText, refusal, stillOpen, UNSURE, type Answers } from "./home-repairs-utils";

export const DISPLAY = "font-(family-name:--display) font-bold tracking-[-0.005em]";
export const H2 = cn(DISPLAY, "text-[32px] leading-[1.05] text-balance @min-[44rem]/tiles:text-[44px]");
export type Money = (minor: number) => string;

export function Rows({ rows }: { rows: { label: ReactNode; value: ReactNode; strong?: boolean }[] }) {
  return (
    <dl className="text-[15px]">
      {rows.map((r, i) => (
        <div key={i} className={cn("flex items-baseline justify-between gap-5 border-t border-border py-2.5 first:border-0", r.strong && "border-t-2 border-foreground font-semibold")}>
          <dt className="min-w-0">{r.label}</dt>
          <dd className="flex-none text-end tabular-nums">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export interface QuestionsProps {
  crew: Crew;
  problem: Problem;
  answers: Answers;
  money: Money;
  onProblem: (id: string) => void;
  onAnswer: (question: string, option: string) => void;
}

export function Questions({ crew: c, problem: p, answers: a, money, onProblem, onAnswer }: QuestionsProps) {
  return (
    <div className="min-w-0">
      <RadioGroup aria-label="What’s wrong" value={p.id} onValueChange={onProblem} options={c.problems.map((x) => ({ value: x.id, label: <span className="text-[16px]">{x.label}</span>, description: <span className="text-[14.5px]">{x.line}</span> }))} />
      <div className="mt-10 grid gap-8 border-t border-border pt-8">
        {p.questions
          .filter((q) => comesUp(q, a) === "yes")
          .map((q) => {
            const o = chosen(q, a);
            const open = stillOpen(c, p, a, q);
            return (
              <div key={`${p.id}-${q.id}`}>
                <h3 className={cn(DISPLAY, "text-[21px] leading-tight")}>{q.ask}</h3>
                {q.hint && <p className="mt-1.5 max-w-[58ch] text-[15px] leading-relaxed text-muted-foreground">{q.hint}</p>}
                <RadioGroup aria-label={q.ask} className="mt-3" value={a[q.id]} onValueChange={(v) => onAnswer(q.id, v)} options={[...q.options.map((x) => ({ value: x.id, label: <span className="text-[16px]">{x.label}</span> })), { value: UNSURE, label: <span className="text-[16px]">I don’t know</span> }]} />
                {(o?.note || open > 0) && (
                  <p className="mt-3 max-w-[58ch] text-[15px] leading-relaxed">
                    {o?.note ?? (a[q.id] === UNSURE ? `That’s fine, we’ll see when we’re there. It leaves the range ${money(open)} wider.` : `The answer can take ${money(open)} off the range.`)}
                  </p>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}

export interface EstimatePanelProps {
  crew: Crew;
  problem: Problem;
  answers: Answers;
  money: Money;
  /** The far end of the scale: the dearest any problem here can be. */
  scale: number;
}

/** The range as a stretch of pipe on a scale that stays the same, so an answer is seen to shorten it. */
function Stretch({ range, scale, money }: { range: Range; scale: number; money: Money }) {
  const at = (n: number) => `${(n / scale) * 100}%`;
  return (
    <div aria-hidden="true" className="mt-5">
      <div className="relative h-5 rounded-full bg-muted">
        <div style={{ insetInlineStart: at(range[0]), width: `max(14px, ${((range[1] - range[0]) / scale) * 100}%)` }} className="absolute inset-y-0 rounded-full border-y-[5px] border-t-(--copper-hi) border-b-(--copper-lo) bg-(--copper) transition-[inset-inline-start,width] duration-(--su-dur-travel) motion-reduce:transition-none" />
      </div>
      <div className="mt-1.5 flex justify-between text-[13px] text-muted-foreground tabular-nums">
        <span>{money(0)}</span>
        <span>{money(scale)}</span>
      </div>
    </div>
  );
}

export function EstimatePanel({ crew: c, problem: p, answers: a, money, scale }: EstimatePanelProps) {
  const no = refusal(p, a);
  const e = estimate(c, p, a);
  if (no)
    return (
      <div role="status" className="border-t-4 border-(--alarm) pt-5">
        <h3 className={cn(DISPLAY, "text-[28px] leading-[1.1] text-balance")}>{no.title}</h3>
        <p className="mt-3 text-[16px] leading-relaxed">{no.text}</p>
        {no.link && (
          <p className="mt-3">
            <a href={no.link.href} className={cn("rounded-sm text-[16px] font-semibold underline underline-offset-4", focusRing)}>
              {no.link.label}
            </a>
          </p>
        )}
      </div>
    );
  const waiting = p.questions.filter((q) => comesUp(q, a) === "yes" && !a[q.id]).length;
  return (
    <div className="border-t-4 border-foreground pt-5">
      <p role="status">
        <span className="block text-[15px] text-muted-foreground">Likely to cost</span>
        <strong className={cn(DISPLAY, "mt-1 block text-[38px] leading-none tabular-nums @min-[70rem]/tiles:text-[44px]")}>{rangeText(e.total, money)}</strong>
      </p>
      <Stretch range={e.total} scale={scale} money={money} />
      <div className="mt-4">
        <Rows
          rows={[
            { label: "First hour, with the drive", value: money(c.rates.first) },
            { label: e.more[1] ? `More time, ${hoursText(e.minutes[0])} to ${hoursText(e.minutes[1])} in all` : "More time: none, it fits the hour", value: rangeText(e.more, money) },
            { label: "Parts", value: rangeText(e.parts, money) },
          ]}
        />
      </div>
      <p className="mt-3 text-[15px] leading-relaxed">{p.does}</p>
      <p className="mt-3 text-[15px] leading-relaxed">{c.rates.promise}</p>
      {waiting > 0 && <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{waiting === 1 ? "One more answer" : `${waiting} more answers`} would narrow it.</p>}
    </div>
  );
}
