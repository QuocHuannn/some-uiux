#!/usr/bin/env node
// Draws the repository's star history as two SVGs (dark and light) for the README.
// Usage: GITHUB_TOKEN=… node .github/scripts/star-chart.mjs <owner/repo> <out-dir>
// The exact history comes from the stargazer list (starred_at), which GitHub only serves with a
// token that can read the repo. Every run also records the day's total in <out-dir>/stars.json, and
// the chart falls back to those daily totals when the list is unavailable.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const [repo = process.env.GITHUB_REPOSITORY, outDir = "."] = process.argv.slice(2);
if (!repo) throw new Error("usage: star-chart.mjs <owner/repo> <out-dir>");

const headers = { "User-Agent": "star-chart", "X-GitHub-Api-Version": "2022-11-28" };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function api(url, accept = "application/vnd.github+json") {
  const res = await fetch(url, { headers: { ...headers, Accept: accept } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.json();
}

const info = await api(`https://api.github.com/repos/${repo}`);
const now = Date.now();
const total = info.stargazers_count;
const today = new Date(now).toISOString().slice(0, 10);

const historyFile = path.join(outDir, "stars.json");
const history = JSON.parse(await readFile(historyFile, "utf8").catch(() => "{}"));
history[today] = total;

let starredAt = null;
try {
  starredAt = [];
  for (let page = 1; ; page++) {
    const batch = await api(
      `https://api.github.com/repos/${repo}/stargazers?per_page=100&page=${page}`,
      "application/vnd.github.star+json",
    );
    for (const s of batch) starredAt.push(Date.parse(s.starred_at));
    // GitHub stops listing stargazers after 400 pages (40,000 stars).
    if (batch.length < 100 || page === 400) break;
  }
  starredAt.sort((a, b) => a - b);
} catch (err) {
  console.warn(`stargazer list unavailable (${err.message}); charting daily totals`);
  starredAt = null;
}

const created = Date.parse(info.created_at);
const series = [];
if (starredAt) {
  // Cumulative step line from the exact timestamps, thinned to at most 360 points.
  series.push([Math.min(created, starredAt[0] ?? now), 0]);
  const step = Math.max(1, Math.ceil(starredAt.length / 360));
  starredAt.forEach((t, i) => {
    if ((i + 1) % step === 0 || i === starredAt.length - 1) series.push([t, i + 1]);
  });
  series.push([now, total]);
} else {
  const days = Object.keys(history).sort();
  if (Date.parse(days[0]) > created) series.push([created, 0]);
  for (const d of days) series.push([Date.parse(d), history[d]]);
  series.push([now, total]);
}
// Show at least two weeks so a young repo still gets distinct date ticks and "now" sits at the right edge.
const start = Math.min(series[0][0], now - 14 * 86_400_000);
if (series[0][0] > start) series.unshift([start, 0]);

const W = 900, H = 340;
const plot = { x: 64, y: 96, w: W - 64 - 36, h: H - 96 - 48 };
const niceMax = (v) => {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v);
};
const yMax = niceMax(Math.max(...series.map(([, v]) => v)));
const span = now - start;
const X = (t) => plot.x + ((t - start) / span) * plot.w;
const Y = (v) => plot.y + plot.h - (v / yMax) * plot.h;
const f = (n) => n.toFixed(1);

let line = `M${f(X(series[0][0]))} ${f(Y(series[0][1]))}`;
for (let i = 1; i < series.length; i++) {
  line += ` H${f(X(series[i][0]))} V${f(Y(series[i][1]))}`;
}
const area = `${line} V${f(plot.y + plot.h)} H${f(plot.x)} Z`;

const fmtDate = (t, withYear) =>
  new Date(t).toLocaleDateString("en-US", {
    month: "short",
    ...(withYear ? { year: "numeric" } : { day: "numeric" }),
    timeZone: "UTC",
  });
const longSpan = span > 200 * 86_400_000;
const xTicks = [0, 0.25, 0.5, 0.75, 1].map((k) => start + k * span);
const yTicks = [0, 0.25, 0.5, 0.75, 1].map((k) => k * yMax);
const updated = today;
const last = series[series.length - 1];

const themes = {
  dark: { bg: "#0d1117", border: "#30363d", grid: "#21262d", text: "#e6edf3", muted: "#8b949e" },
  light: { bg: "#ffffff", border: "#d0d7de", grid: "#eaeef2", text: "#1f2328", muted: "#59636e" },
};

function svg(name) {
  const c = themes[name];
  const font = "ui-sans-serif, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
  const label = `${total.toLocaleString("en-US")} ${total === 1 ? "star" : "stars"}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${repo} star history: ${label} as of ${updated}">
  <defs>
    <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#7c6cff" stop-opacity="${name === "dark" ? 0.38 : 0.26}"/>
      <stop offset="1" stop-color="#7c6cff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="stroke" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#a78bfa"/>
      <stop offset="1" stop-color="#6d5dfc"/>
    </linearGradient>
  </defs>
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="14" fill="${c.bg}" stroke="${c.border}"/>
  <g font-family="${font}">
    <path d="M40 34.6l3.5 7.1 7.8 1.1-5.6 5.5 1.3 7.8-7-3.7-7 3.7 1.3-7.8-5.6-5.5 7.8-1.1z" transform="translate(-4 -6)" fill="url(#stroke)"/>
    <text x="60" y="52" fill="${c.text}" font-size="26" font-weight="700" letter-spacing="-.5">${label}</text>
    <text x="${W - 36}" y="44" fill="${c.muted}" font-size="13" text-anchor="end">${repo}</text>
    <text x="${W - 36}" y="63" fill="${c.muted}" font-size="12" text-anchor="end">updated ${updated}</text>
    ${yTicks
      .map(
        (v) => `<line x1="${plot.x}" x2="${plot.x + plot.w}" y1="${f(Y(v))}" y2="${f(Y(v))}" stroke="${c.grid}"/>
    <text x="${plot.x - 12}" y="${f(Y(v) + 4)}" fill="${c.muted}" font-size="12" text-anchor="end">${Math.round(v).toLocaleString("en-US")}</text>`,
      )
      .join("\n    ")}
    ${xTicks
      .map(
        (t, i) =>
          `<text x="${f(X(t))}" y="${H - 20}" fill="${c.muted}" font-size="12" text-anchor="${i === 0 ? "start" : i === 4 ? "end" : "middle"}">${fmtDate(t, longSpan)}</text>`,
      )
      .join("\n    ")}
    <path d="${area}" fill="url(#fill)"/>
    <path d="${line}" fill="none" stroke="url(#stroke)" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="${f(X(last[0]))}" cy="${f(Y(last[1]))}" r="9" fill="#7c6cff" fill-opacity=".22"/>
    <circle cx="${f(X(last[0]))}" cy="${f(Y(last[1]))}" r="4.5" fill="#7c6cff" stroke="${c.bg}" stroke-width="2"/>
    ${
      total === 0
        ? `<text x="${plot.x + plot.w / 2}" y="${plot.y + plot.h / 2}" fill="${c.muted}" font-size="16" text-anchor="middle">No stars yet. Be the first one.</text>`
        : ""
    }
  </g>
</svg>
`;
}

await mkdir(outDir, { recursive: true });
await writeFile(path.join(outDir, "stars-dark.svg"), svg("dark"));
await writeFile(path.join(outDir, "stars-light.svg"), svg("light"));
await writeFile(historyFile, `${JSON.stringify(history, null, 2)}\n`);
console.log(`${repo}: ${total} stars (${starredAt ? "exact history" : "daily totals"}) -> ${outDir}`);
