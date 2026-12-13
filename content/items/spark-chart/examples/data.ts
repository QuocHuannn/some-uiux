/** Fourteen days of p95 latency per service, and a week of runs, for the spark chart examples. */
const DAYS = ["Nov 20", "Nov 21", "Nov 22", "Nov 23", "Nov 24", "Nov 25", "Nov 26", "Nov 27", "Nov 28", "Nov 29", "Nov 30", "Dec 1", "Dec 2", "Dec 3"];

const series = (values: (number | null)[]) => DAYS.map((day, i) => ({ day, ms: values[i] ?? null }));

export interface ServiceRow {
  name: string;
  region: string;
  data: { day: string; ms: number | null }[];
  /** The change over the window, as a fraction: -0.12 is 12% faster. */
  change: number;
}

export const SERVICES: ServiceRow[] = [
  { name: "API gateway", region: "eu-west", data: series([182, 176, 190, 188, 171, 166, 160, 158, 162, 151, 149, 144, 139, 141]), change: -0.23 },
  { name: "Search", region: "us-east", data: series([96, 101, 99, 104, 120, 133, 128, 141, 138, 136, 150, 147, 158, 162]), change: 0.69 },
  { name: "Embeddings worker", region: "eu-west", data: series([410, 402, 415, 398, 405, 412, 380, 377, 390, 384, 379, 381, 376, 372]), change: -0.09 },
  { name: "Billing webhooks", region: "us-west", data: series([64, 61, 66, 63, 65, 62, 64, 60, 63, 61, 62, 64, 63, 62]), change: -0.03 },
  { name: "Document ingest pipeline", region: "ap-south", data: series([620, 640, null, null, 702, 688, 676, 690, 710, 735, 720, 742, 760, 751]), change: 0.21 },
];

export const RUNS = [
  { day: "Mon", ok: 412, failed: 18, cost: 38.2, lastWeek: 31.4 },
  { day: "Tue", ok: 468, failed: 22, cost: 41.9, lastWeek: 35.0 },
  { day: "Wed", ok: 501, failed: 14, cost: 44.1, lastWeek: 37.2 },
  { day: "Thu", ok: 476, failed: 31, cost: 40.6, lastWeek: 39.8 },
  { day: "Fri", ok: 455, failed: 12, cost: 39.3, lastWeek: 36.1 },
  { day: "Sat", ok: 188, failed: 6, cost: 16.0, lastWeek: 18.9 },
  { day: "Sun", ok: 142, failed: 9, cost: 12.7, lastWeek: 14.2 },
];

export const QUEUE = Array.from({ length: 48 }, (_, i) => ({
  t: `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`,
  depth: Math.round(40 + 30 * Math.sin(i / 5) + 18 * Math.sin(i / 1.7) + (i > 30 && i < 38 ? 60 : 0) + 22),
}));
