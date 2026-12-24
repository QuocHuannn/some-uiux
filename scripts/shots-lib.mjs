/**
 * Repeatable screenshots of a static export, and the pixel comparison between two of them. Used by visual-diff.mjs and
 * kits-shoot.mjs.
 *
 * The same page of the same export gives the same PNG byte for byte, so equality is a sha256 and any difference is a
 * real one. What that rests on: Playwright's pinned Chromium on one machine, a fresh context per picture, reduced
 * motion, density 1, and a clock and random numbers that are the same in every run: a demo that shows the time, plays
 * by itself or draws a shader frame is always caught at the same instant, however busy the machine is. A picture is always the whole page, never one element's box: tall
 * accents (Vietnamese capitals) are drawn outside a tight line box and would be cut off.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { chromium } from "playwright";

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".mp4": "video/mp4", ".webm": "video/webm", ".glb": "model/gltf-binary", ".txt": "text/plain", ".ico": "image/x-icon" };

/**
 * Serves a static export on a free local port, with the preview host's lookup: the path, then .html, then /index.html.
 * `headHtml` is added at the end of every page's <head>, so a theme is there before the first paint, in iframes too.
 */
export async function serveDir(root, { headHtml } = {}) {
  const ROOT = path.resolve(root);
  const server = http.createServer((req, res) => {
    let url;
    try {
      url = decodeURIComponent(new URL(req.url, "http://x").pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }
    const base = path.join(ROOT, path.normalize(url).replace(/^(\.\.[/\\])+/, ""));
    const file = [base, `${base}.html`, path.join(base, "index.html")].find((f) => f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isFile());
    if (!file) {
      res.writeHead(404).end();
      return;
    }
    const type = TYPES[path.extname(file)] ?? "application/octet-stream";
    res.writeHead(200, { "content-type": type });
    if (headHtml && type === "text/html") res.end(fs.readFileSync(file, "utf8").replace("</head>", () => `${headHtml}</head>`));
    else fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

/** Chromium for pictures: tiles are drawn whole and on the CPU, as the GPU and half-redrawn tiles leave edges a shade apart between runs. */
export const launch = () => chromium.launch({ args: ["--disable-gpu-rasterization", "--disable-partial-raster"] });

/**
 * The instant every page opens at, and how long its timers and animation frames run, in steps, before the picture:
 * about three seconds, by an odd step so that no round interval (1,000 ms, 1,500 ms) falls due just as the time ends.
 */
const NOW = new Date("2026-06-15T10:00:00");
const STEPS = 12;
const STEP_MS = 259;

/**
 * Runs in the page before its own scripts and before the clock is replaced: Math.random as a fixed sequence
 * (mulberry32), and `__suFrames`, which waits for real frames.
 */
function prepare() {
  const raf = window.requestAnimationFrame.bind(window);
  window.__suFrames = async (n) => {
    for (let i = 0; i < n; i++) await new Promise((r) => raf(r));
  };
  let a = 0x5eed;
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Runs in every frame of the page: moves its CSS and Web Animations on by `ms`; one that reaches its end finishes, so what waits for it goes on. */
function advanceAnimations(ms) {
  for (const a of document.getAnimations()) {
    if (a.playState !== "running" || typeof a.currentTime !== "number") continue;
    const next = a.currentTime + ms * a.playbackRate;
    if (a.playbackRate > 0 && next >= (a.effect?.getComputedTiming().endTime ?? Infinity)) a.finish();
    else a.currentTime = next;
  }
}

/** Runs in every frame of the page: waits for its fonts and every picture, also those below the window that would load on scroll. */
async function loadPictures() {
  await Promise.all(
    Array.from(document.images, async (img) => {
      img.loading = "eager";
      if (!img.complete) await new Promise((r) => ["load", "error"].forEach((e) => img.addEventListener(e, r, { once: true })));
      await img.decode().catch(() => {});
    }),
  );
  await document.fonts.ready;
}

/** Runs in every frame of the page, last: endless animations back to their first frame, where nothing is drawn between two pixels. */
function resetLoops() {
  for (const a of document.getAnimations()) if (a.effect?.getComputedTiming().endTime === Infinity) a.cancel();
}

/** Opens one job's page and writes its PNG; `onError` hears what the page throws. */
async function take(browser, job, onError) {
  const ctx = await browser.newContext({ viewport: { width: job.width, height: job.height ?? 800 }, deviceScaleFactor: 1, reducedMotion: "reduce", colorScheme: job.theme });
  try {
    const page = await ctx.newPage();
    page.on("pageerror", onError);
    const loading = new Set();
    page.on("request", (req) => loading.add(req));
    if (job.needsImages) page.on("response", (res) => res.status() >= 400 && res.request().resourceType() === "image" && onError(`no picture at ${res.url()}`));
    for (const end of ["requestfinished", "requestfailed"]) page.on(end, (req) => loading.delete(req));
    await page.addInitScript(prepare);
    // The page's clock and its animations stand still until the page has loaded; the steps below then move both.
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Animation.enable");
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 0 });
    await page.clock.install({ time: NOW });
    await page.clock.pauseAt(NOW);
    const res = await page.goto(job.url, { waitUntil: "networkidle", timeout: 60000 });
    if (!res?.ok()) throw new Error(`HTTP ${res?.status()}`);
    // Every frame of the page: a template can show its app in an iframe, with a clock of its own.
    const inFrames = (fn, arg) => Promise.all(page.frames().map((f) => f.evaluate(fn, arg)));
    await inFrames(loadPictures);
    await inFrames(() => window.__suFrames(20));
    // In steps, with real frames between them for what the clock does not drive: an observer's callback, and the render
    // it causes, must land in the same step in every run.
    // So must a script or an iframe the page asks for on the way, so the clock waits for whatever is still loading.
    const settle = async () => {
      await inFrames(() => window.__suFrames(4));
      // Two seconds at most: a video keeps its request open for as long as it has more to fetch.
      for (let waited = 0; loading.size && waited < 2000; waited += 20) {
        await sleep(20);
        if (!loading.size) await inFrames(() => window.__suFrames(8));
      }
    };
    for (let i = 0; i < STEPS; i++) {
      await page.clock.runFor(STEP_MS);
      await inFrames(advanceAnimations, STEP_MS);
      await settle();
    }
    if (job.ready && !(await page.locator(job.ready).count())) throw new Error(`the page never showed ${job.ready}`);
    await inFrames(resetLoops);
    await inFrames(loadPictures);
    await settle();
    fs.mkdirSync(path.dirname(job.file), { recursive: true });
    await page.screenshot({ path: job.file, fullPage: job.fullPage ?? true, caret: "hide" });
  } finally {
    await ctx.close();
  }
}

/**
 * Takes one PNG per job, `{ url, file, width, height?, theme, fullPage?, ready?, needsImages? }`, `jobs` at a time: `fullPage: false`
 * keeps to the window, `ready` is a selector the page has to show by then, `needsImages` reports pictures the server does
 * not have. Returns what went wrong as
 * `{ file, error }`: a page that threw is still pictured; one that could not be opened or captured is tried once more.
 */
export async function shoot(browser, list, { jobs = 4 } = {}) {
  const queue = [...list];
  const problems = [];
  async function worker() {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const report = (e) => problems.push({ file: job.file, error: String(e).split("\n")[0] });
      await take(browser, job, report)
        .catch(() => take(browser, job, report))
        .catch(report);
      if (!browser.isConnected()) throw new Error(`the browser went away at ${job.file}; run it again, with fewer --jobs`);
    }
  }
  await Promise.all(Array.from({ length: jobs }, worker));
  return problems;
}

export const sha256 = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");

/**
 * How two PNGs differ, or null when they are the same picture: `{ px, pct, maxDelta, sizeA, sizeB }`, counting every
 * pixel with any channel off by one or more (area only one of them has counts too). With `composite`, writes the two
 * and a map of the differing pixels side by side to that file. `page` is any blank page: its canvas does the reading.
 */
export async function diffPng(page, a, b, composite) {
  if (sha256(a) === sha256(b)) return null;
  const { png, ...result } = await page.evaluate(
    async ({ a64, b64, wantComposite }) => {
      const load = async (s) => {
        const img = new Image();
        img.src = `data:image/png;base64,${s}`;
        await img.decode();
        return img;
      };
      const [A, B] = await Promise.all([load(a64), load(b64)]);
      const w = Math.max(A.width, B.width);
      const h = Math.max(A.height, B.height);
      const read = (img) => {
        const g = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
        g.drawImage(img, 0, 0);
        return g.getImageData(0, 0, w, h).data;
      };
      const da = read(A);
      const db = read(B);
      const map = new ImageData(w, h);
      let px = 0;
      let maxDelta = 0;
      for (let i = 0; i < da.length; i += 4) {
        const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]), Math.abs(da[i + 3] - db[i + 3]));
        const grey = 255 - (255 - (da[i] + da[i + 1] + da[i + 2]) / 3) * 0.2;
        map.data.set(d ? [220, 0, 60, 255] : [grey, grey, grey, 255], i);
        if (d) px++;
        if (d > maxDelta) maxDelta = d;
      }
      const out = { px, pct: (100 * px) / (w * h), maxDelta, sizeA: [A.width, A.height], sizeB: [B.width, B.height] };
      if (!px || !wantComposite) return out;
      const GAP = 16;
      const c = document.createElement("canvas");
      c.width = w * 3 + GAP * 2;
      c.height = h;
      const g = c.getContext("2d");
      g.fillStyle = "#888";
      g.fillRect(0, 0, c.width, h);
      g.drawImage(A, 0, 0);
      g.drawImage(B, w + GAP, 0);
      g.putImageData(map, (w + GAP) * 2, 0);
      return { ...out, png: c.toDataURL("image/png").split(",")[1] };
    },
    { a64: fs.readFileSync(a).toString("base64"), b64: fs.readFileSync(b).toString("base64"), wantComposite: Boolean(composite) },
  );
  if (!result.px) return null;
  if (png) {
    fs.mkdirSync(path.dirname(composite), { recursive: true });
    fs.writeFileSync(composite, Buffer.from(png, "base64"));
  }
  return result;
}
