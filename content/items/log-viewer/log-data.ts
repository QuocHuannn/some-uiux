import type { LogLevel, LogLine } from "@/components/ui/some-uiux/log-viewer/log-viewer";

/** Small seeded generator: the same log on every visit. */
function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

const ROUTES = ["/v1/bookings", "/v1/bookings/{id}", "/v1/ferries/today", "/v1/passengers/{id}/luggage", "/v1/quotes", "/healthz"];
const PORTS = ["Kirkwall", "Stromness", "Lerwick", "Rousay", "Tingwall"];

/** One line of a ferry-booking service. `i` counts lines, so the text says which one it is. */
export function serviceLine(rnd: () => number, at: number): LogLine {
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rnd() * list.length)]!;
  const line = (level: LogLevel, source: string, text: string): LogLine => ({ at, level, source, text });
  const id = Math.floor(rnd() * 90000 + 10000);
  const r = rnd();
  if (r < 0.004)
    return line("error", "payments", `charge for booking ${id} failed: card issuer did not answer within 8000 ms\n    at charge (payments/charge.ts:88:13)\n    at settle (payments/settle.ts:41:7)\n    at async bookings/confirm.ts:126:5`);
  if (r < 0.009) return line("error", "api", `POST /v1/bookings 503 in ${8000 + Math.floor(rnd() * 400)} ms, request ${id}`);
  if (r < 0.03) return line("warn", "tides", `forecast for ${pick(PORTS)} is ${2 + Math.floor(rnd() * 9)} h old, using the last one`);
  if (r < 0.05) return line("warn", "api", `slow query on sailings, ${600 + Math.floor(rnd() * 900)} ms, port=${pick(PORTS)}`);
  if (r < 0.2) return line("debug", "cache", `hit sailings:${pick(PORTS).toLowerCase()}:${id % 31}`);
  if (r < 0.28) return line("info", "bookings", `booking ${id} confirmed, ${2 + Math.floor(rnd() * 5)} passengers, ${pick(PORTS)} to ${pick(PORTS)}`);
  return line("info", "api", `GET ${pick(ROUTES).replace("{id}", String(id))} 200 in ${3 + Math.floor(rnd() * 60)} ms`);
}

/** `count` lines that end at `end`. */
export function serviceLog(count: number, end: number, seed = 41): { lines: LogLine[]; next: (at: number) => LogLine } {
  const rnd = seeded(seed);
  const lines: LogLine[] = [];
  let at = end - count * 420;
  for (let i = 0; i < count; i++) {
    lines.push(serviceLine(rnd, at));
    at += Math.floor(rnd() * 840);
  }
  return { lines, next: (when) => serviceLine(rnd, when) };
}

const E = "\u001b";
const START = Date.UTC(2026, 10, 18, 9, 14, 3, 120);
const BUILD: [ms: number, text: string, level?: LogLevel][] = [
  [0, `${E}[1mtidemark build${E}[0m ${E}[2mv4.12.0${E}[0m`],
  [180, `${E}[36m>${E}[0m reading 214 pages from ${E}[4mcontent/${E}[0m`],
  [912, `${E}[32m✓${E}[0m 214 pages read in 732 ms`],
  [948, `${E}[36m>${E}[0m checking links`],
  [2410, `${E}[33mwarning${E}[0m content/harbours/scapa.md:41 links to ${E}[4m/tides/2025${E}[0m, which moved to /tides`, "warn"],
  [2412, `${E}[33mwarning${E}[0m content/harbours/burray.md:12 picture has no description`, "warn"],
  [2690, `${E}[32m✓${E}[0m 1,806 links checked, ${E}[33m2 warnings${E}[0m`],
  [2704, `${E}[36m>${E}[0m compiling styles`],
  [3377, `  ${E}[38;5;141mbase.css${E}[0m      18.2 kB ${E}[2m→${E}[0m ${E}[32m4.1 kB${E}[0m`],
  [3391, `  ${E}[38;5;141mchart.css${E}[0m     42.7 kB ${E}[2m→${E}[0m ${E}[32m7.9 kB${E}[0m`],
  [3402, `  ${E}[38;5;141mprint.css${E}[0m      3.0 kB ${E}[2m→${E}[0m ${E}[32m0.9 kB${E}[0m`],
  [3560, `${E}[36m>${E}[0m drawing charts  10%\r${E}[36m>${E}[0m drawing charts  55%\r${E}[36m>${E}[0m drawing charts 100%`],
  [9120, `${E}[1;41m ERROR ${E}[0m ${E}[31mcould not draw the chart for Stroma${E}[0m\n${E}[2m    at readSoundings (charts/soundings.ts:73:11)\n    at drawChart (charts/draw.ts:120:18)\n    at async Promise.all (index 41)${E}[0m\n  reason: soundings/stroma.csv line 1,288 has 3 columns, expected 4, and the row after it starts with a date from 1974, so the file may have been joined from two surveys`, "error"],
  [9133, `${E}[36m>${E}[0m trying again without Stroma`],
  [14870, `${E}[32m✓${E}[0m 58 charts drawn, ${E}[31m1 left out${E}[0m`],
  [14902, `${E}[36m>${E}[0m writing ${E}[4mdist/${E}[0m`],
  [16544, `${E}[32m✓${E}[0m 1,204 files, 38.6 MB`],
  [16560, `${E}[1;33mdone with problems${E}[0m in 16.6 s`],
];
export const BUILD_LOG: LogLine[] = BUILD.map(([ms, text, level]) => ({ at: START + ms, text, level }));
