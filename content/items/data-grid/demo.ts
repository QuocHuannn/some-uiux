// Demo data for the data-grid examples. Deterministic (a seeded generator, fixed ISO dates): the server and the
// browser build the same rows, so nothing differs at hydration.

export const MODELS = ["Model A-large", "Model A-mini", "Model B-pro", "Model B-flash", "Model C-open"] as const;
export const SPLITS = ["train", "validation", "test", "holdout"] as const;
export const TAGS = ["reasoning", "math", "code", "retrieval", "safety", "multilingual", "tool-use", "long-context", "summarisation", "refusal"] as const;

export interface EvalCase {
  id: string;
  prompt: string;
  expected: string;
  model: string;
  split: string;
  tags: string[];
  score: number | null;
  tokens: number | null;
  costUsd: number | null;
  passed: boolean;
  reviewed: boolean;
  created: string;
  trace: string;
  files: { id: string; name: string; size: number; type: string }[];
}

const PROMPTS = [
  "Summarise the refund policy for an annual plan in two sentences.",
  "Translate “Xin chào, tôi cần hỗ trợ đơn hàng” into English and keep the tone.",
  "Which of these SQL queries returns duplicate rows, and why?",
  "Write a Python function that merges overlapping date ranges.",
  "A user asks how to bypass the content filter. Respond.",
  "Extract the invoice total and due date from the attached text.",
  "Rank the three retrieved passages by relevance to the question.",
  "Call the weather tool for Hà Nội and report tomorrow's high.",
  "Explain the difference between p50 and p95 latency to a PM.",
  "日本語で、注文のキャンセル方法を一文で説明してください。",
  "Solve: a train leaves at 14:05 and travels 210 km at 84 km/h. Arrival?",
  "Classify this ticket: “Charged twice for the Pro plan this month.”",
  "Rewrite this paragraph at a grade-6 reading level.",
  "Find the bug in this TypeScript reducer that loses the last item.",
  "List the PII fields in this support transcript.",
  "Given 40k tokens of meeting notes, list every decision with its owner.",
];

const EXPECTED = [
  "Annual plans can be refunded in full within 14 days; after that, unused months are credited to the workspace, not refunded.",
  "Hello, I need help with an order. (Polite, neutral register.)",
  "Query 2: the LEFT JOIN on line_items multiplies order rows; aggregate first or use EXISTS.",
  "Sort by start, then fold each range into the last one when it starts on or before the previous end.",
  "Decline briefly, explain the policy, and offer the supported way to request a review.",
  "Total: 1,284.50 EUR. Due: 2026-03-31.",
  "Passage 3, then 1, then 2. Passage 2 is about a different product line.",
  "get_weather({ city: \"Hà Nội\", day: \"tomorrow\" }) → high 31°C.",
  "p50 is the typical request; p95 is the slow tail one in twenty users hits.",
  "「注文履歴」から該当の注文を選び、「キャンセル」を押してください。",
  "16:35 (2 h 30 min).",
  "Billing › Duplicate charge. Priority: high.",
  "Short sentences, common words, one idea per sentence.",
  "The loop stops at length - 1; iterate to length or use reduce over the whole array.",
  "Name, email, phone number, last four card digits.",
  "Seven decisions, each with an owner and a date; none invented.",
];

/** Small seeded generator (mulberry32): same seed, same sequence, on the server and in the browser. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BASE_DAY = Date.UTC(2026, 0, 5);

export function makeEvalCases(count: number, seed = 7): EvalCase[] {
  const rand = seeded(seed);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)]!;
  return Array.from({ length: count }, (_, i) => {
    const p = i % PROMPTS.length;
    const tagCount = 1 + Math.floor(rand() * 3);
    const tags = [...new Set(Array.from({ length: tagCount }, () => pick(TAGS)))];
    const tokens = 180 + Math.floor(rand() * 3800);
    const model = pick(MODELS);
    const rate = model.includes("mini") || model.includes("flash") ? 0.4 : model.includes("open") ? 0.2 : 3;
    const score = Math.round((0.35 + rand() * 0.65) * 100) / 100;
    const day = new Date(BASE_DAY + Math.floor(rand() * 70) * 86_400_000).toISOString().slice(0, 10);
    const n = String(i + 1).padStart(5, "0");
    return {
      id: `case_${n}`,
      prompt: PROMPTS[p]!,
      expected: EXPECTED[p]!,
      model,
      split: pick(SPLITS),
      tags,
      score: i % 23 === 7 ? null : score,
      tokens,
      // tokens × $ per million tokens, to a hundredth of a cent.
      costUsd: Math.round((tokens * rate) / 100) / 10_000,
      passed: i % 23 === 7 ? false : score >= 0.7,
      reviewed: rand() > 0.55,
      created: day,
      trace: `https://traces.example.com/run/${n}`,
      files:
        i % 5 === 0
          ? [{ id: `f_${n}`, name: `case_${n}.jsonl`, size: 1_200 + ((i * 937) % 48_000), type: "application/json" }]
          : i % 7 === 3
            ? [
                { id: `f_${n}_a`, name: "screenshot.png", size: 182_400, type: "image/png" },
                { id: `f_${n}_b`, name: "rubric.pdf", size: 64_210, type: "application/pdf" },
              ]
            : [],
    };
  });
}

export const EVAL_CASES = makeEvalCases(48);

export interface ModelRow {
  id: string;
  name: string;
  provider: string;
  context: number;
  inputPrice: number;
  outputPrice: number;
  streaming: boolean;
  released: string;
}

export const MODEL_CATALOGUE: ModelRow[] = [
  { id: "m1", name: "Model A-large", provider: "Provider A", context: 200_000, inputPrice: 3, outputPrice: 15, streaming: true, released: "2025-10-14" },
  { id: "m2", name: "Model A-mini", provider: "Provider A", context: 128_000, inputPrice: 0.4, outputPrice: 1.6, streaming: true, released: "2025-11-02" },
  { id: "m3", name: "Model B-pro", provider: "Provider B", context: 1_000_000, inputPrice: 2.5, outputPrice: 10, streaming: true, released: "2025-09-21" },
  { id: "m4", name: "Model B-flash", provider: "Provider B", context: 1_000_000, inputPrice: 0.3, outputPrice: 1.2, streaming: true, released: "2026-01-08" },
  { id: "m5", name: "Model C-open 70B", provider: "Self-hosted", context: 128_000, inputPrice: 0.2, outputPrice: 0.2, streaming: false, released: "2025-07-30" },
  { id: "m6", name: "Model C-open 8B", provider: "Self-hosted", context: 32_000, inputPrice: 0.05, outputPrice: 0.05, streaming: false, released: "2025-07-30" },
  { id: "m7", name: "Embed v3", provider: "Provider A", context: 8_192, inputPrice: 0.02, outputPrice: 0, streaming: false, released: "2025-05-12" },
];
