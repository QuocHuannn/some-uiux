import type { ExplainAnswer, ExplainContext, LeadSignal, ScorePoint } from "@/components/ui/some-uiux/blocks/crm/lead-score/lead-score";

/** Resolves after `ms`, rejects with an AbortError as soon as `signal` fires. */
export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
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

function series(start: string, scores: number[]): ScorePoint[] {
  const day = new Date(`${start}T12:00:00`);
  return scores.map((score, i) => {
    const at = new Date(day);
    at.setDate(day.getDate() + i);
    return { at: at.toISOString(), score };
  });
}

export interface DemoLead {
  score: number;
  signals: LeadSignal[];
  history?: ScorePoint[];
  answer: ExplainAnswer;
}

export const SUBJECT = "Ivo Brandt, Quill Mill";

export const LEADS = {
  rising: {
    score: 74,
    history: series("2026-11-06", [48, 49, 49, 50, 54, 56, 55, 55, 58, 61, 63, 64, 66, 67, 68, 69, 70, 71, 72, 73, 73, 74]),
    signals: [
      { id: "pricing", label: "Opened the pricing page 4 times", weight: 18, source: "Site visits", detail: "last 3 days" },
      { id: "champion", label: "Champion changed roles", weight: -16, source: "Contact sync", detail: "now in finance" },
      { id: "reply", label: "Replied within an hour", weight: 14, source: "Email thread", detail: "Renewal terms for next year" },
      { id: "security", label: "Asked for a security review", weight: 12, source: "Email thread", detail: "questionnaire due Nov 28" },
      { id: "size", label: "Team of 40 to 200 people", weight: 9, source: "Company profile" },
      { id: "seats", label: "Asked about six more seats", weight: 8, source: "Call notes" },
      { id: "quote", label: "No reply to the last quote", weight: -7, source: "Email thread", detail: "9 days" },
      { id: "personal", label: "Personal email address", weight: -4, source: "Contact record" },
    ],
    answer: {
      summary: "Up 26 points since Nov 6, mostly from buying signals in the last few days.",
      changes: [
        { label: "Opened the pricing page 4 times", delta: 18, source: "Site visits" },
        { label: "Replied within an hour", delta: 14, source: "Email thread" },
        { label: "Asked for a security review", delta: 12, source: "Email thread" },
      ],
    },
  },
  cooling: {
    score: 33,
    history: series("2026-10-20", [72, 72, 71, 70, 69, 68, 66, 64, 62, 60, 57, 54, 51, 48, 45, 43, 41, 39, 37, 35, 34, 33]),
    signals: [
      { id: "silence", label: "No reply in 21 days", weight: -22, source: "Email thread", detail: "3 follow-ups sent" },
      { id: "left", label: "Champion left the company", weight: -18, source: "Contact sync" },
      { id: "trial", label: "Finished the trial setup", weight: 11, source: "Product usage", detail: "week 1" },
      { id: "size", label: "Team of 40 to 200 people", weight: 9, source: "Company profile" },
      { id: "pricing", label: "Visited pricing once", weight: 6, source: "Site visits", detail: "38 days ago" },
    ],
    answer: {
      summary: "Down 39 points since Oct 20, mostly from three weeks of silence and a champion who left.",
      changes: [
        { label: "No reply in 21 days", delta: -22, source: "Email thread" },
        { label: "Champion left the company", delta: -18, source: "Contact sync" },
        { label: "Finished the trial setup", delta: 11, source: "Product usage" },
      ],
    },
  },
  new: {
    score: 28,
    signals: [
      { id: "form", label: "Filled in the demo form", weight: 12, source: "Website" },
      { id: "small", label: "Team under 10 people", weight: -5, source: "Company profile" },
    ],
    answer: {
      summary: "A new lead: 28 so far, from one demo request and a small team.",
      changes: [
        { label: "Filled in the demo form", delta: 12, source: "Website" },
        { label: "Team under 10 people", delta: -5, source: "Company profile" },
      ],
    },
  },
} satisfies Record<string, DemoLead>;

export type LeadKey = keyof typeof LEADS;

/** A canned answer for the demo; `ctx` is what the block sent. */
export function demoAnswer(lead: DemoLead, ctx: ExplainContext): ExplainAnswer {
  return ctx.to === lead.score ? lead.answer : { summary: "The score moved.", changes: [] };
}
