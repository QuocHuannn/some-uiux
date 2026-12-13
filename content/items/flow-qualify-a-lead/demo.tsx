"use client";

import { useCallback, useState } from "react";
import { QualifyALeadFlow, type QualifyALeadStage, type QualifyLead } from "@/components/ui/some-uiux/flows/qualify-a-lead";
import type { ExplainAnswer, LeadSignal, ScorePoint } from "@/components/ui/some-uiux/blocks/crm/lead-score/lead-score";
import type { EnrichmentField } from "@/components/ui/some-uiux/blocks/crm/enrichment-panel/enrichment-panel";
import type { DraftRequest, DraftResult, EmailFact, EmailMessage } from "@/components/ui/some-uiux/blocks/crm/ai-email-draft/ai-email-draft";
import type { Deal, PipelineStage } from "@/components/ui/some-uiux/blocks/crm/deal-pipeline";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";
import { demoAvatar } from "@/content/demo-avatars";

/** Resolves after `ms`, rejects with an AbortError as soon as `signal` fires. */
function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException("Aborted", "AbortError"));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });
}

const LEAD: QualifyLead = { name: "Ana Costa", company: "Fernhill Bakeries", email: "ana@fernhill.example.com", avatar: demoAvatar("Ana Costa") };
const TODAY = "2026-12-10";

function series(start: string, scores: number[]): ScorePoint[] {
  const day = new Date(`${start}T12:00:00`);
  return scores.map((score, i) => {
    const at = new Date(day);
    at.setDate(day.getDate() + i);
    return { at: at.toISOString(), score };
  });
}

const SCORE = 76;
const HISTORY = series("2026-11-18", [49, 49, 50, 50, 52, 53, 53, 55, 57, 58, 58, 61, 63, 64, 66, 67, 69, 71, 72, 74, 75, 76]);
const SIGNALS: LeadSignal[] = [
  { id: "pricing", label: "Opened the pricing page", weight: 17, source: "Site visits", detail: "3 visits this week" },
  { id: "reply", label: "Replied to the intro email", weight: 13, source: "Email thread", detail: "answered the same day" },
  { id: "size", label: "51-200 employees", weight: 11, source: "Company profile" },
  { id: "title", label: "Head of Operations", weight: 9, source: "Contact record" },
  { id: "budget", label: "No budget mentioned yet", weight: -5, source: "Call notes" },
];
const ANSWER: ExplainAnswer = {
  summary: "Up 27 points since Nov 18, mostly from three pricing visits and a same-day reply.",
  changes: [
    { label: "Opened the pricing page", delta: 17, source: "Site visits" },
    { label: "Replied to the intro email", delta: 13, source: "Email thread" },
    { label: "No budget mentioned yet", delta: -5, source: "Call notes" },
  ],
};

const FIELDS: EnrichmentField[] = [
  { key: "locations", label: "Locations", current: "3 shops", proposed: "9 bakeries in two cities", source: { label: "fernhill.example.com/shops", href: "https://fernhill.example.com/shops" }, confidence: 0.94 },
  { key: "employees", label: "Employees", current: "11-50", proposed: "51-200", source: { label: "fernhill.example.com/careers", href: "https://fernhill.example.com/careers" }, confidence: 0.79, note: "14 open roles on the careers page" },
  { key: "industry", label: "Industry", current: "Food", proposed: "Bakery and café chain", source: { label: "fernhill.example.com/about", href: "https://fernhill.example.com/about" }, confidence: 0.9 },
  { key: "ordering", label: "Ordering today", proposed: "Spreadsheets and a shared inbox", source: { label: "Job post: inventory lead" }, confidence: 0.62, note: "One job post mentions it" },
  { key: "revenue", label: "Annual revenue", proposed: "$10M to $20M", source: { label: "Estimate from team size" }, confidence: 0.32, note: "No source states it" },
];

/** What the record holds before the lookup. */
const RECORD: EmailFact[] = [
  { id: "deal", label: "Open deal", value: "Ordering pilot, $11,400", source: "Pipeline" },
  { id: "score", label: "Lead score", value: "76, Hot", source: "Lead score" },
];
/** The same record once the locations and team size were applied (a frame opened at the email). */
const ENRICHED: EmailFact[] = [
  { id: "locations", label: "Locations", value: "9 bakeries in two cities", source: "fernhill.example.com/shops" },
  { id: "employees", label: "Employees", value: "51-200", source: "fernhill.example.com/careers" },
  ...RECORD,
];

const SUBJECT = "An ordering pilot for Fernhill";
const THREAD: EmailMessage[] = [
  { from: "Sana Whitfield", at: "2026-12-04T16:20:00Z", body: "Hi Ana, good to meet you at the trade fair. Here is a short note on how teams order across several sites with us." },
  { from: "Ana Costa", at: "2026-12-08T09:12:00Z", body: "Thanks for the intro. We bake for all our shops from one kitchen and every order still goes through a spreadsheet. Could you send what a pilot would look like?" },
];

const GREETING = { warm: "Hi Ana,", direct: "Ana,", formal: "Dear Ana," } as const;
const SIGN_OFF = { warm: "Warmly,\nSana", direct: "Best,\nSana", formal: "Kind regards,\nSana Whitfield" } as const;

/** A canned reply, shaped by tone, length, the instruction and the facts the record has. */
function draftFor(req: DraftRequest): DraftResult {
  const has = (id: string) => req.facts.some((f) => f.id === id);
  const p: string[] = [GREETING[req.tone]];
  if (req.length !== "short") p.push("Thanks for laying out how ordering works today; that makes a pilot easy to shape.");
  p.push(
    has("locations")
      ? "A pilot would start with three of your nine bakeries for four weeks: each shop places its orders in one place, and the kitchen sees the totals by 6 AM."
      : "A pilot would start with three of your shops for four weeks: each shop places its orders in one place, and the kitchen sees the totals by 6 AM.",
  );
  p.push(has("employees") ? "For a team of 51 to 200 people the pilot is $11,400, and it only becomes the full plan if the numbers hold up." : "The pilot is $11,400, and it only becomes the full plan if the numbers hold up.");
  if (req.length === "long") p.push("At the end of the four weeks you get a side-by-side of waste, late orders and time spent on ordering, shop by shop, so the decision is yours to make on numbers.");
  p.push(req.instruction ? `${req.instruction.replace(/[.\s]+$/, "")}.` : "Could we find 30 minutes next week to pick the three shops?");
  p.push(SIGN_OFF[req.tone]);
  return { body: p.join("\n\n"), factIds: ["locations", "employees", "deal"].filter(has) };
}

const STAGES: PipelineStage[] = [
  { id: "lead", title: "Lead", probability: 0.1, tone: "neutral" },
  { id: "qualified", title: "Qualified", probability: 0.3, tone: "info" },
  { id: "proposal", title: "Proposal", probability: 0.5, tone: "accent" },
  { id: "won", title: "Won", probability: 1, tone: "success" },
];

const owner = (name: string) => ({ owner: name, ownerSrc: demoAvatar(name) });
const DEAL_ID = "fernhill";
const OTHERS: Deal[] = [
  { id: "brookline", stage: "lead", title: "Front desk booking", company: "Brookline Physio", amount: 5800, close: "2027-02-12", lastTouch: "2w ago", ...owner("Maya Okafor") },
  { id: "northpass", stage: "qualified", title: "Route planning pilot", company: "Northpass Couriers", amount: 9600, close: "2026-12-19", lastTouch: "4d ago", ...owner("Theo Lindqvist") },
  { id: "harlow", stage: "proposal", title: "Shift rota rollout", company: "Harlow Care Homes", amount: 32000, close: "2026-12-30", lastTouch: "Today", ...owner("Maya Okafor") },
  { id: "stonebridge", stage: "won", title: "Plant inventory tool", company: "Stonebridge Nurseries", amount: 41800, close: "2026-12-12", lastTouch: "3w ago", ...owner("Theo Lindqvist") },
];
const FERNHILL: Deal = { id: DEAL_ID, stage: "lead", title: "Ordering pilot", company: "Fernhill Bakeries", amount: 11400, close: "2027-01-22", lastTouch: "6d ago", ...owner("Sana Whitfield") };

/** The board before the email (the deal waits in Lead) and after it (qualified, at the top of its column). */
const dealsBefore = (): Deal[] => [OTHERS[0], FERNHILL, ...OTHERS.slice(1)];
const dealsAfter = (deals: Deal[]): Deal[] => {
  const moved: Deal = { ...FERNHILL, ...deals.find((d) => d.id === DEAL_ID), stage: "qualified", lastTouch: "Just now" };
  const rest = deals.filter((d) => d.id !== DEAL_ID);
  const at = rest.findIndex((d) => d.stage === "qualified");
  return at < 0 ? [...rest, moved] : [...rest.slice(0, at), moved, ...rest.slice(at)];
};

const STEPS: QualifyALeadStage[] = ["score", "enrich", "draft-email", "pipeline"];

/** The journey opened at `start` (0 score, 1 enrich, 2 draft email, 3 pipeline), then live from there. */
export function QualifyALeadDemo({ start }: { start: number }) {
  const at = Math.min(3, Math.max(0, start));
  const [run, setRun] = useState(0);
  const [deals, setDeals] = useState<Deal[]>(() => (at === 3 ? dealsAfter(dealsBefore()) : dealsBefore()));

  const restart = useCallback(() => {
    setDeals(at === 3 ? dealsAfter(dealsBefore()) : dealsBefore());
    setRun((n) => n + 1);
  }, [at]);

  return (
    <>
      <div className="mx-auto w-full max-w-[1100px] px-4 py-8 sm:py-10">
        <QualifyALeadFlow
          key={run}
          defaultStage={STEPS[at]}
          lead={LEAD}
          score={SCORE}
          signals={SIGNALS}
          history={HISTORY}
          onExplain={async (_ctx, signal) => {
            await sleep(1600, signal);
            return ANSWER;
          }}
          onEnrich={async (signal) => {
            await sleep(2600, signal);
            return FIELDS;
          }}
          onApply={() => sleep(500)}
          subject={SUBJECT}
          thread={THREAD}
          facts={at >= 2 ? ENRICHED : RECORD}
          onDraft={async (req, signal) => {
            await sleep(1800, signal);
            return draftFor(req);
          }}
          onSend={async () => {
            await sleep(1200);
            setDeals(dealsAfter);
          }}
          agentName="Sales agent"
          stages={STAGES}
          deals={deals}
          dealId={DEAL_ID}
          today={TODAY}
          onDealsChange={setDeals}
          onDealOpen={() => {}}
        />
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={restart}>
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
