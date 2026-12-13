/**
 * The data of the Expense App: a fictional studio in US dollars with one lunch in dong. Replace it with yours.
 * TRANSACTIONS, BUDGET, SUBSCRIPTIONS, REPORT and INSIGHTS feed the screens; `read` stands in for your receipt
 * reader and `ask` for your spending assistant.
 */
import type { BudgetLine } from "@/components/ui/some-uiux/blocks/expense/category-budget";
import type { ExpenseReportData, PolicySuggestion } from "@/components/ui/some-uiux/blocks/expense/expense-report";
import type { ReceiptEvent, ReceiptSample } from "@/components/ui/some-uiux/blocks/expense/receipt-capture";
import type { AskAnswer, Evidence, Insight } from "@/components/ui/some-uiux/blocks/expense/spend-insights";
import type { Subscription } from "@/components/ui/some-uiux/blocks/expense/subscriptions";
import type { Transaction } from "@/components/ui/some-uiux/blocks/expense/transactions-list";

/** The day the app is read on. */
export const TODAY = "2026-12-18";

export const TRANSACTIONS: Transaction[] = [
  { id: "t1", merchant: "Copperleaf Kitchen", date: "2026-12-18", time: "12:40", amount: -142.6, category: "meals", account: "Card 4821", note: "Team lunch", receipt: true },
  { id: "t2", merchant: "Pinewire Cloud", date: "2026-12-18", time: "09:02", amount: -23.2, category: "software", account: "Card 1009", note: "Monthly plan", receipt: false },
  { id: "t3", merchant: "Northline Transit", date: "2026-12-18", time: "08:15", amount: -18.4, category: "transport", account: "Card 4821", note: "Airport train", receipt: true },
  { id: "t4", merchant: "Bếp Lá Saigon", date: "2026-12-17", time: "12:48", amount: -49.3, original: { amount: -1250000, currency: "VND" }, category: "meals", account: "Card 4821", note: "Client lunch", receipt: true },
  { id: "t5", merchant: "Fieldline Mobile", date: "2026-12-17", amount: -45, category: "utilities", account: "Bank 7730", receipt: true },
  { id: "t6", merchant: "Harbor & Vale Hotels", date: "2026-12-16", amount: -486, category: "travel", account: "Card 1009", note: "2 nights", receipt: true },
  { id: "t7", merchant: "Skyway Air", date: "2026-12-16", amount: -612.3, category: "travel", account: "Card 1009", note: "Porto to Lisbon", receipt: true },
  { id: "t8", merchant: "Refund: Skyway Air", date: "2026-12-16", amount: 64, category: "travel", account: "Card 1009", note: "Seat upgrade", receipt: true },
  { id: "t9", merchant: "Paperlane Supply", date: "2026-12-15", amount: -86.45, category: "office", account: "Card 4821", note: "Notebooks and pens", receipt: false },
  { id: "t10", merchant: "Gridlight Power", date: "2026-12-01", time: "07:04", amount: -93.2, category: "utilities", account: "Bank 7730", receipt: true },
  { id: "t11", merchant: "Gridlight Power", date: "2026-12-01", time: "07:00", amount: -93.2, category: "utilities", account: "Bank 7730", receipt: true },
];

/** What Home lists under Recent. */
export const RECENT = TRANSACTIONS.slice(0, 6);

export const BUDGET = {
  period: "December",
  day: 18,
  days: 31,
  lines: [
    { category: "travel", spent: 2140, limit: 3000 },
    { category: "meals", spent: 820, limit: 1000 },
    { category: "office", spent: 520, limit: 500 },
    { category: "software", spent: 290, limit: 600 },
    { category: "utilities", spent: 210, limit: 350 },
    { category: "transport", spent: 180, limit: 400 },
  ] as BudgetLine[],
};

export const SUBSCRIPTIONS: Subscription[] = [
  { id: "quietroom", name: "Quietroom Focus", category: "office", amount: 11.99, cadence: "monthly", next: "2026-12-19", account: "Card 4821", history: [11.99, 11.99, 11.99, 11.99, 11.99, 11.99], lastUsed: "2026-10-18" },
  { id: "tallyform", name: "Tallyform", category: "software", amount: 8.8, cadence: "monthly", next: "2026-12-21", account: "Card 1009", isNew: true },
  { id: "fieldline", name: "Fieldline Mobile", category: "utilities", amount: 45, cadence: "monthly", next: "2026-12-22", account: "Bank 7730", history: [45, 45, 45, 45, 45, 45], lastUsed: "2026-12-17" },
  { id: "northline", name: "Northline Pass", category: "transport", amount: 64, cadence: "monthly", next: "2027-01-01", account: "Card 4821", history: [64, 64, 64, 64, 64, 64], lastUsed: "2026-12-16" },
  { id: "lumen", name: "Lumen Notes", category: "software", amount: 12, cadence: "monthly", next: "2027-01-02", account: "Card 1009", isNew: true },
  { id: "pinewire", name: "Pinewire Cloud", category: "software", amount: 23.2, cadence: "monthly", next: "2027-01-03", account: "Card 1009", history: [19, 19, 19, 19, 19, 23.2], lastUsed: "2026-12-18" },
  { id: "inkbook", name: "Inkbook Team", category: "software", amount: 122.19, cadence: "monthly", next: "2027-01-08", account: "Card 1009", history: [122.19, 122.19, 122.19, 122.19, 122.19, 122.19], lastUsed: "2026-12-17" },
  { id: "brightdesk", name: "Brightdesk Design", category: "software", amount: 180, cadence: "yearly", next: "2027-01-14", account: "Card 1009", history: [180, 180], lastUsed: "2026-12-15" },
];

export const REPORT: ExpenseReportData = {
  title: "Lisbon offsite",
  period: "Nov 30 to Dec 2",
  employee: "Mara Ilic",
  status: "submitted",
  items: [
    { id: "hotel", merchant: "Harbor & Vale Hotels", date: "2026-11-30", amount: 486, category: "travel", note: "2 nights", receipt: true },
    { id: "air", merchant: "Skyway Air", date: "2026-11-30", amount: 612.3, category: "travel", note: "Porto to Lisbon", receipt: true },
    { id: "dinner", merchant: "Tasca do Rio", date: "2026-12-01", amount: 68, category: "meals", note: "dinner for 1", receipt: true, reason: "The client meeting ran late and the hotel kitchen was closed." },
    { id: "taxi", merchant: "Northline Taxi", date: "2026-12-02", amount: 38.5, category: "transport", note: "airport", receipt: false },
    { id: "summit", merchant: "Formwork Summit", date: "2026-12-01", amount: 350, category: "office", note: "conference pass", receipt: true },
  ],
  comments: [{ id: "c1", author: "Mara Ilic", at: "Dec 3, 9:12 AM", text: "The taxi driver only took cash and had no receipt pad. Happy to cover it myself if needed." }],
};

export const SUGGESTION: PolicySuggestion = {
  title: "Approve 4 items, return the taxi",
  detail: "The dinner is $18 over the limit; Mara says the client ran late. The taxi has no receipt.",
  items: ["taxi"],
};

export const INSIGHTS: Insight[] = [
  {
    id: "travel",
    tone: "danger",
    kicker: "Budget · Travel",
    title: "Travel runs out around Dec 26",
    body: "$119 a day against a $3,000 limit. That is a week before the month ends.",
    meter: { spent: 2140, limit: 3000, pace: 18 / 31 },
    series: {
      label: "Travel by day this week",
      points: [
        { x: "Dec 12", value: 64 },
        { x: "Dec 13", value: 0 },
        { x: "Dec 14", value: 122 },
        { x: "Dec 15", value: 0 },
        { x: "Dec 16", value: 1000 },
        { x: "Dec 17", value: 0 },
        { x: "Dec 18", value: 0 },
      ],
    },
    evidence: [
      { id: "e1", merchant: "Skyway Air", date: "2026-12-16", amount: 612.3, category: "travel", note: "Porto to Lisbon" },
      { id: "e2", merchant: "Harbor & Vale Hotels", date: "2026-12-16", amount: 486, category: "travel", note: "2 nights" },
    ],
    actions: [
      { id: "raise", label: "Raise to $3,600" },
      { id: "dismiss", label: "Dismiss" },
    ],
  },
  {
    id: "duplicate",
    tone: "info",
    kicker: "Possible duplicate",
    title: "Gridlight Power charged twice on Dec 1",
    body: "Two $93.20 charges, 4 minutes apart, on the same account.",
    icon: "repeat",
    evidence: [
      { id: "d1", merchant: "Gridlight Power", date: "2026-12-01", time: "07:00", amount: 93.2, category: "utilities", account: "Bank 7730" },
      { id: "d2", merchant: "Gridlight Power", date: "2026-12-01", time: "07:04", amount: 93.2, category: "utilities", account: "Bank 7730", tag: { label: "Duplicate?", tone: "info" } },
    ],
    actions: [
      { id: "refund", label: "Flag for refund" },
      { id: "dismiss", label: "It is fine" },
    ],
  },
  {
    id: "software",
    tone: "warning",
    kicker: "Trend · Software",
    title: "Software up 18% this month",
    body: "$290 so far in December against $246 in all of November. Two new tools and one price rise explain most of it.",
    series: {
      label: "Software by month",
      points: [
        { x: "Jul", value: 205 },
        { x: "Aug", value: 212 },
        { x: "Sep", value: 219 },
        { x: "Oct", value: 231 },
        { x: "Nov", value: 246 },
        { x: "Dec", value: 290 },
      ],
    },
    evidence: [
      { id: "s1", merchant: "Pinewire Cloud", date: "2026-12-03", amount: 23.2, category: "software", note: "was $19.00", tag: { label: "Up $4.20", tone: "warning" } },
      { id: "s2", merchant: "Lumen Notes", date: "2026-12-02", amount: 12, category: "software", note: "first charge", tag: { label: "New", tone: "info" } },
      { id: "s3", merchant: "Tallyform", date: "2026-12-01", amount: 8.8, category: "software", note: "first charge", tag: { label: "New", tone: "info" } },
    ],
    actions: [
      { id: "limit", label: "Set a $300 limit" },
      { id: "remind", label: "Remind me" },
    ],
  },
];

const MEALS: AskAnswer = {
  text: "$412.80 across 7 client meals, 24% of November meal spend. The largest was Copperleaf Kitchen[1]. Two were over the $50 per person limit[2][3].",
  sources: [
    { id: "m1", merchant: "Copperleaf Kitchen", date: "2026-11-14", amount: 142.6, category: "meals" },
    { id: "m2", merchant: "Tasca do Rio", date: "2026-11-20", amount: 118, category: "meals" },
    { id: "m3", merchant: "Saffron Lane", date: "2026-11-27", amount: 61.4, category: "meals" },
  ],
};

const ANSWERS: Record<string, AskAnswer> = {
  "Biggest jump vs October": {
    text: "Travel moved most: $2,140 so far against $1,980 in all of October, almost all of it the Lisbon trip[1][2].",
    sources: [
      { id: "j1", merchant: "Skyway Air", date: "2026-12-16", amount: 612.3, category: "travel" },
      { id: "j2", merchant: "Harbor & Vale Hotels", date: "2026-12-16", amount: 486, category: "travel" },
    ],
  },
  "Unused subscriptions": {
    text: "One plan looks unused: Quietroom Focus has not been opened since Oct 18[1]. Cancelling it saves $143.88 a year. Two new tools started this month[2][3].",
    sources: [
      { id: "u1", merchant: "Quietroom Focus", date: "2026-11-19", amount: 11.99, category: "office" },
      { id: "u2", merchant: "Lumen Notes", date: "2026-12-02", amount: 12, category: "software" },
      { id: "u3", merchant: "Tallyform", date: "2026-12-01", amount: 8.8, category: "software" },
    ],
  },
  "Meals by person": MEALS,
};

export const FIRST_QUESTION = "What did client meals cost in November?";
export const THREAD = [{ question: FIRST_QUESTION, answer: MEALS }];
export const SUGGESTIONS = ["Biggest jump vs October", "Unused subscriptions", "Meals by person"];

/** Demo stand-in for your assistant: answers the suggested questions with the transactions it used. It stops when the signal aborts. */
export function ask(question: string, signal: AbortSignal): Promise<AskAnswer> {
  const { promise, resolve, reject } = Promise.withResolvers<AskAnswer>();
  const timer = setTimeout(() => resolve(ANSWERS[question] ?? { text: "I could not find that in your transactions. Try asking about a category or a month.", sources: [] as Evidence[] }), 1400);
  signal.addEventListener("abort", () => {
    clearTimeout(timer);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

const LINES: [string, string][] = [
  ["Phở bò x4", "340.000"],
  ["Gỏi cuốn x2", "120.000"],
  ["Cơm tấm x3", "285.000"],
  ["Trà đá x6", "60.000"],
  ["Cà phê sữa x5", "225.000"],
  ["VAT 8%", "82.400"],
  ["Phí dịch vụ", "137.600"],
];

/** The paper receipt the sample "scans". */
const PAPER = (
  <div className="flex w-[78%] max-w-56 -rotate-2 flex-col gap-1 rounded-sm bg-[#fbfaf7] px-4 py-4 font-mono text-[10.5px] text-[#3f3a33] shadow-[0_6px_18px_rgb(0_0_0/0.12)]">
    <span className="text-center text-[12px] font-semibold tracking-wide">BẾP LÁ SAIGON</span>
    <span className="mb-1.5 text-center text-[10px] text-[#7a7266]">17/12/2026 12:48</span>
    {LINES.map(([name, price]) => (
      <span key={name} className="flex justify-between gap-2">
        <span>{name}</span>
        <span>{price}</span>
      </span>
    ))}
    <span className="mt-1 flex justify-between border-t border-dashed border-[#cfc8bb] pt-1.5 font-semibold">
      <span>TỔNG</span>
      <span>1.250.000 ₫</span>
    </span>
  </div>
);

export const SAMPLES: ReceiptSample[] = [{ id: "saigon", label: "Sample: a lunch in Saigon", preview: PAPER }];

function wait(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(t);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

/** Demo stand-in for your receipt reader: four steps and the fields they find, about 1.7 seconds in all. */
export async function* read(_source: unknown, signal: AbortSignal): AsyncGenerator<ReceiptEvent> {
  yield { type: "step", id: "find", title: "Found the receipt", detail: "Cropped and straightened", status: "active" };
  await wait(350, signal);
  yield { type: "step", id: "find", title: "Found the receipt", detail: "Cropped and straightened", status: "done" };
  yield { type: "step", id: "text", title: "Read the text", detail: "Vietnamese, 11 lines", status: "active" };
  await wait(350, signal);
  yield { type: "step", id: "text", title: "Read the text", detail: "Vietnamese, 11 lines", status: "done" };
  yield { type: "field", field: { key: "merchant", label: "Merchant", value: "Bếp Lá Saigon", confidence: 0.98 } };
  yield { type: "field", field: { key: "date", label: "Date", value: "2026-12-17T12:48", display: "Thu, Dec 17, 12:48 PM", kind: "date", confidence: 0.96 } };
  yield { type: "step", id: "match", title: "Matched the amounts", detail: "Items 1,030,000 + VAT 82,400 + fee 137,600", status: "active" };
  await wait(350, signal);
  yield { type: "step", id: "match", title: "Matched the amounts", detail: "Items 1,030,000 + VAT 82,400 + fee 137,600", status: "done" };
  yield { type: "field", field: { key: "total", label: "Total", value: 1250000, display: "1,250,000 ₫", note: "about $49.30 · VAT 82,400 ₫", kind: "money", confidence: 0.99 } };
  yield { type: "field", field: { key: "fee", label: "Service fee", value: 137600, display: "137,600 ₫", kind: "money", confidence: 0.62, reason: "The fee is 13.4% of the subtotal, more than the usual 5 to 10%. It may include a tip." } };
  yield { type: "step", id: "usd", title: "Converted to USD", detail: "At 25,355 ₫ to the dollar", status: "active" };
  await wait(350, signal);
  yield { type: "step", id: "usd", title: "Converted to USD", detail: "At 25,355 ₫ to the dollar", status: "done" };
  yield { type: "field", field: { key: "category", label: "Category", value: "meals", kind: "category", confidence: 0.91 } };
  yield { type: "field", field: { key: "account", label: "Paid with", value: "Card 4821", confidence: 0.88 } };
  await wait(200, signal);
}
