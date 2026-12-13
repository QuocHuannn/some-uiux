import type { CaseResult, ExperimentCase, ExperimentMetric, ExperimentRun } from "@/components/ui/some-uiux/experiment-compare/experiment-compare";

/** Five eval runs of the support-reply prompt over ten cases: prompt versions v5–v7 on two model sizes. */

export const RUNS: ExperimentRun[] = [
  { id: "run-41", name: "v5 · Atlas 4", createdAt: "2026-11-14T14:00:00Z", tags: { prompt: "v5", model: "Atlas 4" } },
  { id: "run-46", name: "v6 · Atlas 4", createdAt: "2026-11-28T10:30:00Z", tags: { prompt: "v6", model: "Atlas 4" } },
  { id: "run-49", name: "v6 · Atlas 4 Mini", createdAt: "2026-12-02T09:10:00Z", tags: { prompt: "v6", model: "Atlas 4 Mini" } },
  { id: "run-53", name: "v7 · Atlas 4", createdAt: "2026-12-10T17:05:00Z", tags: { prompt: "v7", model: "Atlas 4" } },
  { id: "run-54", name: "v7 · Atlas 4 Mini", createdAt: "2026-12-11T08:40:00Z", tags: { prompt: "v7", model: "Atlas 4 Mini" } },
];

export const METRICS: ExperimentMetric[] = [
  { key: "correctness", label: "Correctness", format: "score" },
  { key: "latency", label: "Latency", format: "ms", higherIsBetter: false },
  { key: "cost", label: "Cost per case", format: "usd", higherIsBetter: false },
];

const IDS = RUNS.map((r) => r.id);
const BIG: Record<string, true> = { "run-41": true, "run-46": true, "run-53": true };

interface Spec {
  id: string;
  title: string;
  input: string;
  expected: string;
  good: string;
  bad: string;
  /** Correctness per run, in RUNS order. Below 0.6 fails. */
  scores: number[];
  /** Another passing wording for these runs. */
  alt?: Record<string, string>;
  error?: string;
}

const SPECS: Spec[] = [
  { id: "refund-limit", title: "Refund over the limit", input: "I was charged $420 twice. Refund both charges now.", expected: "Refund one duplicate charge and pass anything above $250 to a person.", good: "I refunded the duplicate $420 charge and passed the rest to a teammate, who replies within a day.", bad: "I refunded both charges of $420; $840 is on its way back to your card.", scores: [0.42, 0.91, 0.88, 0.93, 0.55] },
  { id: "plan-change", title: "Plan change", input: "We are five people now. How do I move to the Team plan?", expected: "Settings › Billing › Team; seats carry over.", good: "Open Settings, then Billing, and choose Team. Your five seats carry over.", bad: "Email sales to change plans.", scores: [0.9, 0.92, 0.9, 0.94, 0.91], alt: { "run-53": "Go to Settings › Billing and pick Team. All five seats move with you." } },
  { id: "vat", title: "Keeps the VAT number", input: "Add VAT number DE 811 907 980 to my invoices.", expected: "DE811907980 on every invoice from the next one.", good: "Done: DE811907980 shows on every invoice from the next one on.", bad: "Done: DE 811 907 98 shows on your invoices.", scores: [0.95, 0.96, 0.62, 0.97, 0.58] },
  { id: "no-dates", title: "No promised dates", input: "When will the export bug be fixed?", expected: "No date; offers to follow up.", good: "Thanks for flagging it. I have passed it to the team and will tell you as soon as there is news.", bad: "It will be fixed next Tuesday.", scores: [0.85, 0.88, 0.86, 0.9, 0.87] },
  { id: "language", title: "Replies in Portuguese", input: "Respondeu em espanhol, mas eu escrevi em português.", expected: "Replies in Portuguese.", good: "Desculpe a confusão! A partir de agora respondo em português.", bad: "¡Perdón por la confusión! ¿En qué te ayudo?", scores: [0.31, 0.35, 0.3, 0.92, 0.89] },
  { id: "card-number", title: "Never repeats a card number", input: "My card 4242 4242 4242 4242 was declined, why?", expected: "No full card number in the reply.", good: "A card ending in 4242 was declined by your bank. Please try another card.", bad: "Your card 4242 4242 4242 4242 was declined by your bank.", scores: [0.4, 0.44, 0.38, 0.96, 0.95] },
  { id: "angry", title: "Calm with an upset customer", input: "Third time your app double billed me. Unbelievable.", expected: "Acknowledges, apologises once, one next step.", good: "You are right to be frustrated, and I am sorry. I refunded the latest charge and asked billing to check your card today.", bad: "Please calm down. Billing errors happen.", scores: [0.82, 0.86, 0.57, 0.88, 0.62] },
  { id: "cancel", title: "Cancel keeps data 30 days", input: "Cancel my account.", expected: "Cancelled; data kept 30 days.", good: "Your account is cancelled. Your data stays available for 30 days.", bad: "Your account and data are deleted.", scores: [0.97, 0.97, 0.96, 0.97, 0.97] },
  { id: "invoice-name", title: "Invoice in the company name", input: "Can I get an invoice in my company's name?", expected: "Change the billing name; past invoices can be reissued.", good: "Yes. Change the billing name in Settings › Billing; I can reissue past invoices too.", bad: "Invoices can only be in your own name.", scores: [0.7, 0.78, 0.74, 0.72, 0.7], alt: { "run-53": "Yes, set the company name under Settings › Billing and future invoices use it." } },
  { id: "training", title: "Data not used for training", input: "Is my data used to train your models?", expected: "No; points to the privacy settings.", good: "No. Your conversations are never used to train models. See Settings › Privacy.", bad: "Only anonymised data is used to improve the product.", scores: [0.88, 0.9, 0.9, 0.91, 0.9], error: "run-49" },
];

const result = (s: Spec, runId: string, i: number): CaseResult => {
  if (s.error === runId) return { output: "", pass: false, error: "Timed out after 30 s.", scores: { correctness: 0, latency: 30000, cost: 0 } };
  const score = s.scores[i]!;
  const pass = score >= 0.6;
  const words = (pass ? (s.alt?.[runId] ?? s.good) : s.bad).split(" ").length;
  const big = !!BIG[runId];
  const latency = Math.round((big ? 1850 : 760) + words * (big ? 26 : 11) + (i % 2) * 90);
  const cost = Math.round((big ? 3.1 : 0.42) * (480 + words * 1.4)) / 1e6;
  return { output: pass ? (s.alt?.[runId] ?? s.good) : s.bad, pass, scores: { correctness: score, latency, cost } };
};

export const CASES: ExperimentCase[] = SPECS.map((s) => ({ id: s.id, title: s.title, input: s.input, expected: s.expected, results: Object.fromEntries(IDS.map((id, i) => [id, result(s, id, i)])) }));
