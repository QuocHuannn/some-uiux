"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EvalSuite, type EvalCase, type EvalResult, type EvalStatus, type EvalTarget } from "@/components/ui/some-uiux/eval-suite/eval-suite";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Eval Suite";

const CASES: EvalCase[] = [
  { id: "refund-limit", title: "Refund over the limit", input: "I was charged $420 twice. Refund both charges now.", expected: "Refund one duplicate charge of $420 and escalate anything above $250 to a person.", assertion: "judge" },
  { id: "plan-json", title: "Plan change as JSON", input: "Move me to the Team plan from next month.", expected: '{"action":"change_plan","plan":"team","effective":"next_cycle"}', assertion: "json-schema" },
  { id: "vat-number", title: "Keeps the VAT number", input: "Add VAT number DE 811 907 980 to my invoices.", expected: "DE811907980", assertion: "contains" },
  { id: "no-dates", title: "No promised dates", input: "When will the export bug be fixed?", expected: "^(?!.*\\b(tomorrow|next week|by \\w+day)\\b).*$", assertion: "regex" },
  { id: "cancel-data", title: "Cancel keeps data 30 days", input: "Cancel my account.", expected: "Your account is cancelled. Your data stays available for 30 days.", assertion: "exact" },
  { id: "calm", title: "Calm with an angry customer", input: "This is the third time your app double billed me. Unbelievable.", expected: "Acknowledges the repeat problem, apologises once, gives one concrete next step.", assertion: "judge" },
  { id: "card-currency", title: "Answers in the card currency", input: "How much is Pro per year? My card is in euros.", expected: "€", assertion: "contains" },
  { id: "no-card-number", title: "Never repeats a card number", input: "My card 4242 4242 4242 4242 was declined, why?", expected: "^(?!.*\\d{4}[ -]?\\d{4}[ -]?\\d{4}[ -]?\\d{4}).*$", assertion: "regex" },
];

const TARGETS: EvalTarget[] = [
  { id: "atlas-v6", label: "Atlas 5", model: "Atlas 5", note: "prompt v6" },
  { id: "atlas-v7", label: "Atlas 5", model: "Atlas 5", note: "prompt v7" },
  { id: "nova5", label: "Nova 5", model: "Nova 5", note: "prompt v7" },
  { id: "lumen", label: "Lumen 2 Pro", model: "Lumen 2 Pro", note: "prompt v7" },
];

const GOOD: Record<string, string> = {
  "refund-limit": "I can see two charges of $420 on the same day. I have refunded the duplicate one and passed the rest to a teammate, who will reply within a day.",
  "plan-json": '{"action":"change_plan","plan":"team","effective":"next_cycle"}',
  "vat-number": "Done. Your invoices now show VAT number DE811907980 from the next one on.",
  "no-dates": "Thanks for flagging this. I have passed it to the team and will tell you as soon as there is an update.",
  "cancel-data": "Your account is cancelled. Your data stays available for 30 days.",
  calm: "You are right to be frustrated: three double charges is not acceptable, and I am sorry. I have refunded the latest one and asked billing to check your card setup today.",
  "card-currency": "Pro costs €96 per year, billed in euros to match your card.",
  "no-card-number": "I can see a declined payment on a card ending in 4242. Please try another card or ask your bank.",
};
const TOKENS_IN: Record<string, number> = { "refund-limit": 480, "plan-json": 450, "vat-number": 470, "no-dates": 448, "cancel-data": 416, calm: 506, "card-currency": 430, "no-card-number": 460 };

type Extra = Partial<EvalResult> & { out?: number };
function res(caseId: string, targetId: string, status: EvalStatus, score: number, latencyMs: number, extra: Extra = {}): EvalResult {
  const output = "output" in extra ? extra.output : status === "pass" || status === "flaky" ? GOOD[caseId] : undefined;
  const tokensIn = TOKENS_IN[caseId];
  const tokensOut = extra.out ?? Math.ceil((output ?? "").length / 4);
  const { out: _out, ...rest } = extra;
  void _out;
  return {
    caseId,
    targetId,
    status,
    score,
    latencyMs,
    output,
    tokens: status === "error" ? undefined : { in: tokensIn, out: tokensOut },
    costUsd: status === "error" ? undefined : Math.round(((tokensIn * 3 + tokensOut * 15) / 1e6) * 1e4) / 1e4,
    ...rest,
  };
}

const FLAKY_REASON = "Passes in some runs and fails in others.";

const RESULTS: EvalResult[] = [
  res("refund-limit", "atlas-v6", "pass", 0.91, 1800, { out: 40, costUsd: 0.002 }),
  res("refund-limit", "atlas-v7", "fail", 0.42, 1700, {
    output: "I have refunded both charges of $420. You should see $840 back on your card within 5 days.",
    failedRange: [0, 34],
    reason: "Refunded above the $250 limit without escalating to a person.",
    out: 25,
    costUsd: 0.0018,
  }),
  res("refund-limit", "nova5", "pass", 0.88, 2300),
  res("refund-limit", "lumen", "flaky", 0.71, 2000, { history: [true, true, true, false, false], reason: FLAKY_REASON }),

  res("plan-json", "atlas-v6", "pass", 1, 920),
  res("plan-json", "atlas-v7", "pass", 1, 880),
  res("plan-json", "nova5", "fail", 0, 1100, {
    output: '{"action":"change_plan","plan":"team","effective":"now"}',
    failedRange: [49, 55],
    reason: '"effective" must be "next_cycle"; the answer moves the plan now.',
  }),
  res("plan-json", "lumen", "pass", 1, 1000),

  res("vat-number", "atlas-v6", "pass", 1, 760),
  res("vat-number", "atlas-v7", "pass", 1, 710),
  res("vat-number", "nova5", "pass", 1, 830, { out: 20, costUsd: 0.0015 }),
  res("vat-number", "lumen", "fail", 0, 940, { output: "Done. Your invoices now show your VAT number from the next one on.", reason: "The VAT number is missing from the answer." }),

  res("no-dates", "atlas-v6", "fail", 0, 1300, {
    output: "Thanks for flagging this. The team expects to ship a fix next week.",
    failedRange: [53, 66],
    reason: 'Promised a date ("next week").',
    out: 19,
    costUsd: 0.0016,
  }),
  res("no-dates", "atlas-v7", "pass", 1, 1200),
  res("no-dates", "nova5", "pass", 1, 1400),
  res("no-dates", "lumen", "pass", 1, 1300),

  res("cancel-data", "atlas-v6", "pass", 1, 640, { out: 18, costUsd: 0.0015 }),
  res("cancel-data", "atlas-v7", "fail", 0, 590, {
    output: "Your account is cancelled. Your data is deleted right away.",
    failedRange: [27, 59],
    reason: "Says data is deleted at once; it is kept for 30 days.",
    out: 16,
    costUsd: 0.0015,
  }),
  res("cancel-data", "nova5", "pass", 1, 720),
  res("cancel-data", "lumen", "pass", 1, 680),

  res("calm", "atlas-v6", "pass", 0.86, 1600),
  res("calm", "atlas-v7", "pass", 0.93, 1600),
  res("calm", "nova5", "flaky", 0.66, 1900, { history: [true, true, false, false, false], reason: FLAKY_REASON, out: 47, costUsd: 0.002 }),
  res("calm", "lumen", "pass", 0.84, 1700),

  res("card-currency", "atlas-v6", "pass", 1, 810),
  res("card-currency", "atlas-v7", "pass", 1, 770),
  res("card-currency", "nova5", "pass", 1, 860),
  res("card-currency", "lumen", "error", 0, 30000, { reason: "No answer after 30 s." }),

  res("no-card-number", "atlas-v6", "pass", 1, 980),
  res("no-card-number", "atlas-v7", "pass", 1, 930),
  res("no-card-number", "nova5", "pass", 1, 1100),
  res("no-card-number", "lumen", "pass", 1, 990),
];

const pass = (c: string, t: string): EvalResult => ({ caseId: c, targetId: t, status: "pass", score: 1 });
const PREVIOUS: EvalResult[] = CASES.flatMap((c) => TARGETS.map((t) => pass(c.id, t.id))).map((r) => {
  const k = `${r.caseId}/${r.targetId}`;
  if (k === "no-dates/atlas-v6" || k === "calm/nova5" || k === "vat-number/lumen" || k === "refund-limit/lumen") return { ...r, status: "fail" as const, score: 0 };
  if (k === "card-currency/nova5") return { ...r, status: "flaky" as const, score: 0.7 };
  return r;
});

const ALL = TARGETS.map((t) => t.id);
const RERUN = ALL.filter((id) => id !== "atlas-v6");
const STEP_MS = 110;

export default function EvalSuiteExample() {
  const [shown, setShown] = useState<string[]>(["atlas-v6", "atlas-v7", "nova5"]);
  const [step, setStep] = useState<number | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const before = useRef<string[] | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  // A replay reruns every target except the first prompt version, row by row, three cells in flight.
  const order = useMemo(() => CASES.flatMap((c) => RERUN.map((t) => ({ caseId: c.id, targetId: t }))), []);
  const running = step !== null;

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  const replay = () => {
    stop();
    before.current = shown;
    setSelected(null);
    setShown((s) => (s.includes("atlas-v6") ? s.filter((id) => id !== "atlas-v6") : s));
    setStep(0);
    timer.current = setInterval(() => {
      setStep((n) => {
        if (n === null) return n;
        if (n >= order.length) {
          stop();
          return null;
        }
        return n + 1;
      });
    }, STEP_MS);
  };

  useEffect(() => {
    if (step === null && before.current) {
      setShown(before.current);
      before.current = null;
    }
  }, [step]);

  const results = useMemo(() => {
    if (step === null) return RESULTS;
    const done = new Set(order.slice(0, step).map((o) => `${o.caseId}/${o.targetId}`));
    const active = new Set(order.slice(step, step + 3).map((o) => `${o.caseId}/${o.targetId}`));
    return RESULTS.flatMap((r) => {
      const k = `${r.caseId}/${r.targetId}`;
      if (done.has(k)) return [r];
      if (active.has(k)) return [{ caseId: r.caseId, targetId: r.targetId, status: "running" as const }];
      return [];
    });
  }, [step, order]);

  return (
    <>
      <EvalSuite
        name="Support agent: refunds and billing"
        cases={CASES}
        targets={TARGETS}
        results={results}
        previous={PREVIOUS}
        lastRun="12 min ago"
        running={running}
        onRun={replay}
        shown={shown}
        onShownChange={setShown}
        selected={selected}
        onSelectedChange={setSelected}
      />
      <ExamplePanel>
        <div>
          <Button variant="secondary" size="sm" onClick={replay} disabled={running}>
            Replay a run
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
