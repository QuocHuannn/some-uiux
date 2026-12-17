import type { AskDataResult } from "@/components/ui/some-uiux/ask-your-data/ask-your-data";

/** A three-shop bakery's sales, invented for the demo. */
export const BAKERY_SOURCE = { name: "bakery_sales", dialect: "SQL" };

export const LOAVES_QUESTION = "Loaves sold per month this year, by shop";
const BASKET_QUESTION = "Average basket by weekday";
const SELL_OUT_QUESTION = "Which pastries sell out before 10?";
export const BAKERY_SUGGESTIONS = [BASKET_QUESTION, SELL_OUT_QUESTION, LOAVES_QUESTION];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep"];

const ANSWERS: Record<string, { sql: string; result: AskDataResult }> = {
  [LOAVES_QUESTION.toLowerCase()]: {
    sql: `-- loaves per shop and month, this year
SELECT strftime('%m', s.sold_at) AS month,
       sh.name AS shop,
       SUM(s.quantity) AS loaves
FROM sales AS s
JOIN shops AS sh ON sh.id = s.shop_id
WHERE s.category = 'loaf'
  AND s.sold_at >= '2026-01-01'
GROUP BY month, shop
ORDER BY month, shop;`,
    result: {
      title: "Loaves sold by shop",
      subtitle: "January to September · 3 shops",
      categoryLabel: "Month",
      categories: MONTHS,
      series: [
        { id: "station", label: "Station Rd", values: [1420, 1385, 1510, 1602, 1688, 1745, 1810, 2034, 1880] },
        { id: "harbour", label: "Harbour St", values: [980, 1012, 1104, 1150, 1236, 1302, 1388, 1462, 1270] },
        { id: "mill", label: "Mill Lane", values: [610, 645, 702, 388, 690, 731, 770, 802, 744] },
      ],
      insight: "Station Rd leads every month and passed 2,000 loaves in August. Mill Lane fell to 388 in April while its oven was replaced, then came straight back.",
      rows: 27,
      ms: 386,
    },
  },
  [BASKET_QUESTION.toLowerCase()]: {
    sql: `SELECT strftime('%w', sold_at) AS weekday,
       ROUND(AVG(basket_total), 2) AS avg_basket
FROM baskets
WHERE sold_at >= date('now', '-90 days')
GROUP BY weekday
ORDER BY weekday;`,
    result: {
      title: "Average basket by weekday",
      subtitle: "Last 90 days, all shops",
      categoryLabel: "Weekday",
      categories: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      series: [{ id: "avg", label: "Average basket", values: [7.4, 7.1, 7.6, 7.9, 8.8, 11.6, 10.9] }],
      stacked: false,
      format: (n) => `€${n.toFixed(2)}`,
      insight: "Weekend baskets run about half again as large as weekday ones, led by Saturday at €11.60.",
      rows: 7,
      ms: 188,
    },
  },
  [SELL_OUT_QUESTION.toLowerCase()]: {
    sql: `SELECT product, MIN(time(sold_out_at)) AS first_sell_out
FROM stock_events
WHERE event = 'sold_out'
  AND time(sold_out_at) < '10:00'
GROUP BY product;`,
    result: { title: "Pastries that sell out before 10", categories: [], series: [], rows: 0, ms: 96 },
  },
};

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

const answerFor = (question: string) => ANSWERS[question.trim().toLowerCase()];

/** Stand-in model: written SQL for the three sample questions, a polite refusal for anything else. Nothing is sent. */
export async function demoWriteSql(question: string, { signal }: { signal: AbortSignal }, fail = false): Promise<string> {
  await wait(500, signal);
  if (fail) throw new Error("The model could not match the question to a table.");
  const known = answerFor(question);
  if (known) return known.sql;
  return `-- No sample data for this question; the demo knows three.\nSELECT NULL WHERE 1 = 0;`;
}

/** Stand-in database: rolls the row count, then answers. Nothing is queried. */
export async function demoRunQuery(sql: string, { signal, onProgress, question }: { signal: AbortSignal; onProgress: (rows: number) => void; question: string }, fail = false): Promise<AskDataResult> {
  const known = answerFor(question);
  const total = known?.result.rows ?? 0;
  for (let i = 1; i <= 4; i++) {
    await wait(220, signal);
    onProgress(Math.round((total * i) / 4));
  }
  if (fail) throw new Error('ERROR: column "category" does not exist (line 7)');
  void sql;
  return known?.result ?? { title: "No matching rows", categories: [], series: [], rows: 0, ms: 40 };
}
