#!/usr/bin/env node
/**
 * Pictures for the gallery tiles: the first example of every page in each theme, `<out>/<slug>/<n>-<light|dark>.jpg`,
 * every one 1080×675 (16:10, the shape of every box that shows them).
 * The gallery shows the picture at once and loads the live preview only while a mouse rests on the tile.
 * Every picture also gets a 720px WebP, `<n>-<light|dark>-sm.webp`, scaled from the JPEG in the browser, for the cards
 * about 340px wide (homepage wall, group pages, What's new, Works with, search): a third of the bytes.
 *
 *   node scripts/gen-thumbs.mjs [exportDir=.next-export] [--out <exportDir>/thumbs] [--only slug,slug] [--jobs 4]
 *                               [--clips | --clips-only] [--detect]
 *
 * Serves the static export on a local port and opens /preview/<slug>/<n>?theme=… at the docs card's frame width
 * (720px) with reduced motion (every demo then shows its still, complete state). Each picture is framed on the demo
 * itself, not on the 720px frame: the script measures the box of what the demo draws (text, pictures, controls and
 * anything with a fill, border or shadow; a large fill whose content is small, such as a stage behind a small
 * component, counts as background), pads it and widens it to 16:10, at least MIN_W wide so a tiny component is not
 * blown up (240px for the Components section, whose controls are small, 360px for the rest), at most the frame (a
 * large demo then shows its top 450px, as before). A whole-page example (a template) is as tall as the window it is
 * shown in, so its box is the whole window: 1152×720 in the Templates section, where the picture has to show the page's
 * desktop layout, 720×450 elsewhere. The box is captured at the pixel
 * density that makes it 1080px wide, so a small component is as sharp as a large one. Where the box reaches past the
 * page (a wide, short demo), the rest is filled with the page's corner colour, its background. The light picture sets
 * the box; the dark one uses the same, so the two line up.
 *
 * Every box is also written to `<out>/frames.json` as `{ "<slug>": [x, y, width, height] }` in CSS pixels of the
 * 720px frame (of a frame as wide as the box when that is wider), so the gallery can scale its live preview to exactly
 * what the picture shows. With --only the file is
 * updated, not replaced. Needs playwright's Chromium.
 *
 * Clips (`--clips` after the pictures, `--clips-only` from the pictures and frames.json already there): items that
 * move on their own (tagged `animated` in content/motion.generated.ts, written by scripts/gen-motion-tags.mjs; --only
 * names any items instead) are recorded at the same box, without reduced motion, in each theme: the page's screencast
 * cropped to the box at 720×450, LOOP seconds plus a FADE-second crossfade from the recording's end into its start so
 * it loops without a jump, then encoded by ffmpeg as `<n>-<theme>.webm` (VP9) and `<n>-<theme>.mp4` (H.264, for
 * browsers without VP9). An item whose recording barely changes (under MOVING of its pixels) gets no clip: a still in
 * motion is just bytes. Each clip-carrying entry of frames.json gets a fifth value, 1. `--detect` records and measures
 * only, printing every item's moving share (to check the tags). Without ffmpeg on the PATH the clips are skipped.
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import os from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args.splice(i, 2)[1] : undefined;
};
const only = flag("--only")?.split(",");
const jobs = Number(flag("--jobs") ?? 4);
const outFlag = flag("--out");
const switches = (name) => {
  const i = args.indexOf(name);
  if (i >= 0) args.splice(i, 1);
  return i >= 0;
};
const clipsOnly = switches("--clips-only");
const clips = clipsOnly || switches("--clips");
const detect = switches("--detect");
const ROOT = path.resolve(args[0] ?? ".next-export");
const OUT = path.resolve(outFlag ?? path.join(ROOT, "thumbs"));
/** The docs card's frame width: demos are laid out as the docs show them. */
const W = 720;
/** The window of a Templates page: wide enough for its desktop layout, narrow enough to read at a card's size. */
const TEMPLATE_W = 1152;
/** The pictures' shape (16:10) and width in pixels. */
const RATIO = 1.6;
const OUT_W = 1080;
const OUT_H = OUT_W / RATIO;
/**
 * The narrowest box, in CSS pixels: a tiny component keeps some room around it instead of filling the picture. The
 * Components section's controls (a switch, a segmented control, a menu) are small, so their box is tighter: at a
 * 340px card a 240px box shows them at about 1.4×, close to their real size on a phone.
 */
const MIN_W_DEFAULT = 360;
const MIN_W_COMPONENTS = 240;
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sectionOf = (slug) => {
  const meta = path.join(REPO, "content/items", slug, "meta.ts");
  return fs.existsSync(meta) ? fs.readFileSync(meta, "utf8").match(/^\s*section: "([^"]*)"/m)?.[1] : undefined;
};
const frameW = (slug) => (sectionOf(slug) === "Templates" ? TEMPLATE_W : W);
const minW = (slug) => (sectionOf(slug) === "Components" ? MIN_W_COMPONENTS : MIN_W_DEFAULT);

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".mp4": "video/mp4", ".webm": "video/webm", ".txt": "text/plain", ".ico": "image/x-icon" };
// The same lookup as the preview's caddy: the path, then .html, then /index.html.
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
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

// The example a gallery tile shows: the first one the export has, preview/<slug>/<lowest n>.html. A flow (`flow-*`)
// shows every step as a picture, so all its examples are taken; only the first one's box goes to frames.json.
const previewDir = path.join(ROOT, "preview");
const items = [];
for (const slug of fs.readdirSync(previewDir).sort()) {
  if (only && !only.includes(slug)) continue;
  const ns = fs.readdirSync(path.join(previewDir, slug)).flatMap((f) => (/^\d+\.html$/.test(f) ? [Number(f.slice(0, -5))] : [])).sort((a, b) => a - b);
  if (!ns.length) continue;
  items.push({ slug, n: String(ns[0]) });
  if (slug.startsWith("flow-")) for (const n of ns.slice(1)) items.push({ slug, n: String(n), extra: true });
}

/**
 * Runs in the page: the box of what the demo draws, [left, top, right, bottom] in CSS pixels, or null when it draws
 * nothing. Walks the DOM once; each element adds its text, its own box when it paints one (replaced elements, fills,
 * borders, shadows) and its children's boxes, clipped by every ancestor that clips its overflow. A painted box at
 * least 85% of the page each way whose content covers under half of it is a backdrop (a stage, a page fill): only
 * its content counts, so the picture frames the component on it.
 */
function measureContent() {
  const root = document.documentElement;
  const PW = root.clientWidth;
  const PH = root.scrollHeight;
  const REPLACED = new Set(["img", "svg", "canvas", "video", "iframe", "input", "textarea", "select", "hr", "progress", "meter", "object", "embed"]);
  const clear = (c) => c === "transparent" || /(?:,|\/)\s*0(?:\.0+)?\s*\)$/.test(c);
  const union = (a, b) => (!a ? b : !b ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
  const clip = (r, c) => {
    const box = [Math.max(r.left, c[0]), Math.max(r.top, c[1]), Math.min(r.right, c[2]), Math.min(r.bottom, c[3])];
    return box[2] - box[0] > 1 && box[3] - box[1] > 1 ? box : null;
  };
  const paints = (cs) =>
    !clear(cs.backgroundColor) ||
    cs.backgroundImage !== "none" ||
    cs.boxShadow !== "none" ||
    ["Top", "Right", "Bottom", "Left"].some((s) => parseFloat(cs[`border${s}Width`]) > 0 && cs[`border${s}Style`] !== "none" && !clear(cs[`border${s}Color`]));
  const range = document.createRange();
  const walk = (el, c) => {
    const cs = getComputedStyle(el);
    // Hidden, or visually hidden (screen-reader text: a 1px box clipped away).
    if (cs.display === "none" || Number(cs.opacity) === 0 || cs.clipPath === "inset(50%)" || cs.getPropertyValue("clip") === "rect(0px, 0px, 0px, 0px)") return null;
    const r = el.getBoundingClientRect();
    const shown = cs.visibility !== "hidden";
    if (REPLACED.has(el.localName)) return shown ? clip(r, c) : null;
    let inner = c;
    if (cs.overflowX !== "visible") inner = [Math.max(inner[0], r.left), inner[1], Math.min(inner[2], r.right), inner[3]];
    if (cs.overflowY !== "visible") inner = [inner[0], Math.max(inner[1], r.top), inner[2], Math.min(inner[3], r.bottom)];
    let kids = null;
    for (const node of el.childNodes) {
      if (node.nodeType === 1) kids = union(kids, walk(node, inner));
      else if (node.nodeType === 3 && shown && /\S/.test(node.data)) {
        range.selectNodeContents(node);
        kids = union(kids, clip(range.getBoundingClientRect(), inner));
      }
    }
    if (!shown || !paints(cs) || el === document.body || el === root) return kids;
    const big = r.width >= 0.85 * PW && r.height >= 0.85 * PH;
    if (big && (!kids || (kids[2] - kids[0]) * (kids[3] - kids[1]) < 0.5 * r.width * r.height)) return kids;
    return union(clip(r, c), kids);
  };
  return walk(document.body, [0, 0, PW, PH]);
}

/** The picture's box for a demo `docH` tall whose content is `b`: padded, 16:10, `min` to W wide, inside the frame's width. */
function frameBox(b, docH, min) {
  const H = W / RATIO;
  if (!b) return { x: 0, y: 0, w: W, h: H };
  const bw = b[2] - b[0];
  const bh = b[3] - b[1];
  const pad = Math.round(Math.min(32, Math.max(16, 0.06 * Math.max(bw, bh * RATIO))));
  // Width in steps of 8, so the height (5/8 of it) is whole.
  const w = Math.min(W, Math.ceil(Math.max(bw + 2 * pad, (bh + 2 * pad) * RATIO, min) / 8) * 8);
  const h = (w * 5) / 8;
  const x = Math.min(W - w, Math.max(0, Math.round((b[0] + b[2]) / 2 - w / 2)));
  let y;
  // Taller than any box: its top, as the docs card first shows it.
  if (bh + 2 * pad > h) y = Math.max(0, Math.round(b[1] - pad));
  else {
    y = Math.round((b[1] + b[3]) / 2 - h / 2);
    // Inside the page when the page is tall enough; else centred, the page's background continued around it.
    if (h <= docH) y = Math.min(docH - h, Math.max(0, y));
  }
  return { x, y, w, h };
}

/**
 * The largest 16:10 box inside a page `docH` tall, centred on the content `b` (on the frame without it): for a demo
 * whose edge is not one colour (a photo, a gradient), which a box reaching past the page could not continue.
 */
function insideBox(b, docH) {
  const w = Math.min(W, Math.floor((docH * RATIO) / 8) * 8);
  const h = (w * 5) / 8;
  const [cx, cy] = b ? [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2] : [W / 2, docH / 2];
  return { x: Math.min(W - w, Math.max(0, Math.round(cx - w / 2))), y: Math.min(docH - h, Math.max(0, Math.round(cy - h / 2))), w, h };
}

const framesFile = path.join(OUT, "frames.json");
const frames = (only || clipsOnly) && fs.existsSync(framesFile) ? JSON.parse(fs.readFileSync(framesFile, "utf8")) : {};

const browser = await chromium.launch();
const failed = [];
let done = 0;
let shot = 0;
const started = Date.now();
async function worker() {
  const ctx = await browser.newContext({ viewport: { width: W, height: 120 }, reducedMotion: "reduce" });
  let page = await ctx.newPage();
  let cdp = await ctx.newCDPSession(page);
  // Composes the pictures whose box reaches past the page (a blank page of its own; data URLs never taint a canvas).
  const canvasPage = await ctx.newPage();
  // The viewport and pixel density through CDP alone: playwright's setViewportSize would reset the density.
  let dsf = 1;
  let width = W;
  const metrics = (height) => cdp.send("Emulation.setDeviceMetricsOverride", { width, height: Math.max(1, Math.ceil(height)), deviceScaleFactor: dsf, mobile: false });
  const frame = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  /**
   * Whether the page's rows the box reaches past (its first above, its last below) are each one flat colour across
   * the box, so the space beyond can be filled with it.
   */
  const flatEdges = async (box, docH) => {
    const rows = [...(box.y < 0 ? [0] : []), ...(box.y + box.h > docH ? [docH - 1] : [])];
    for (const y of rows) {
      const { data } = await cdp.send("Page.captureScreenshot", { format: "png", clip: { x: box.x, y, width: box.w, height: 1, scale: 1 } });
      const flat = await canvasPage.evaluate(async (png) => {
        const img = new Image();
        img.src = `data:image/png;base64,${png}`;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const g = c.getContext("2d");
        g.drawImage(img, 0, 0);
        const px = g.getImageData(0, 0, c.width, 1).data;
        // A few levels of noise allowed (anti-aliasing, a faint border fading out); a photo or gradient is far past it.
        for (let i = 4; i < px.length; i += 4) if (Math.abs(px[i] - px[0]) + Math.abs(px[i + 1] - px[1]) + Math.abs(px[i + 2] - px[2]) > 6) return false;
        return true;
      }, data);
      if (!flat) return false;
    }
    return true;
  };
  /**
   * Loads the example and returns its own height (laid out in a short viewport first, as the tile's iframe starts
   * short) and whether it is a whole page sized to the window.
   */
  const load = async (s, theme, errors) => {
    // The system colour scheme as well as ?theme=: a demo that reads the scheme or its colours on mount must see it.
    await page.emulateMedia({ colorScheme: theme });
    await metrics(120);
    const res = await page.goto(`${origin}/preview/${s.slug}/${s.n}?theme=${theme}`, { waitUntil: "networkidle", timeout: 30000 });
    if (!res?.ok()) throw new Error(`HTTP ${res?.status()}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    // A whole-page example (a template) sizes to --su-showcase-h, which the preview sets to the window's height: in the
    // short viewport it is a 120px strip. It gets the frame's 16:10 window instead, the size the gallery's live preview
    // gives it once its box is that window.
    const windowed = width > W || (await page.evaluate(() => Boolean(document.querySelector('[class*="--su-showcase-h"]'))));
    const h = windowed ? width / RATIO : await page.evaluate(() => document.documentElement.scrollHeight);
    await metrics(h);
    await page.waitForTimeout(250);
    // A demo that threw would be pictured as its error screen, and the picture would replace the live fallback.
    if (errors.length) throw new Error(errors[0]);
    return { h, windowed };
  };
  for (let s = items.shift(); s; s = items.shift()) {
    // A crashed or closed page fails every later goto at once: start a fresh one.
    if (page.isClosed()) {
      page = await ctx.newPage();
      cdp = await ctx.newCDPSession(page);
    }
    let box = null;
    width = frameW(s.slug);
    for (const theme of ["light", "dark"]) {
      const out = path.join(OUT, s.slug, `${s.n}-${theme}.jpg`);
      const errors = [];
      const onError = (e) => errors.push(String(e).split("\n")[0]);
      const onCrash = () => errors.push("page crashed");
      page.on("pageerror", onError);
      page.on("crash", onCrash);
      try {
        const loaded = await load(s, theme, errors);
        const windowed = loaded.windowed;
        let docH = loaded.h;
        if (!box) {
          const content = windowed ? null : await page.evaluate(measureContent);
          // A whole page: the picture is its window, as a browser would show it.
          box = windowed ? { x: 0, y: 0, w: width, h: docH } : frameBox(content, docH, minW(s.slug));
          // Past an edge that is not one colour (a photo, a gradient) the fill would show as a band: keep the box inside
          // the page instead, unless that would cut much off the content's sides (a photo backdrop may lose a sliver; a
          // card ending at the page's edge keeps the fill rather than lose half its width).
          if ((box.y < 0 || box.y + box.h > docH) && !(await flatEdges(box, docH))) {
            const inner = insideBox(content, docH);
            if (!content || inner.w >= 0.9 * (content[2] - content[0])) box = inner;
            else console.warn(`thumbs: ${s.slug}: an edge filled past the page is not one colour`);
          }
          const want = OUT_W / box.w;
          if (want !== dsf) {
            dsf = want;
            // A canvas is drawn at the density it loaded with: load it again at the new one, or it is blurred.
            if (await page.evaluate(() => Boolean(document.querySelector("canvas")))) docH = (await load(s, theme, errors)).h;
            else {
              await metrics(docH);
              await frame();
            }
          }
          if (!s.extra) frames[s.slug] = [box.x, box.y, box.w, box.h];
        } else if ((box.y < 0 || box.y + box.h > docH) && !(await flatEdges(box, docH))) console.warn(`thumbs: ${s.slug} ${theme}: an edge filled past the page is not one colour`);
        const top = Math.max(0, box.y);
        const bottom = Math.min(docH, box.y + box.h);
        const inside = top === box.y && bottom === box.y + box.h;
        const { data } = await cdp.send("Page.captureScreenshot", {
          format: inside ? "jpeg" : "png",
          ...(inside ? { quality: 72 } : {}),
          clip: { x: box.x, y: top, width: box.w, height: bottom - top, scale: 1 },
        });
        let jpeg = data;
        if (!inside)
          jpeg = await canvasPage.evaluate(
            async ({ png, w, h, dy }) => {
              const img = new Image();
              img.src = `data:image/png;base64,${png}`;
              await img.decode();
              const c = document.createElement("canvas");
              c.width = w;
              c.height = h;
              const g = c.getContext("2d");
              const ih = Math.round((img.naturalHeight * w) / img.naturalWidth);
              g.drawImage(img, 0, dy, w, ih);
              // Above and below the page: the colour of its top-left and bottom-left corners, the page's own background
              // (the edge rows were checked to be one colour).
              const fill = (y, top, height) => {
                const [r, gr, b] = g.getImageData(0, y, 1, 1).data;
                g.fillStyle = `rgb(${r} ${gr} ${b})`;
                g.fillRect(0, top, w, height);
              };
              if (dy > 0) fill(dy, 0, dy);
              if (dy + ih < h) fill(dy + ih - 1, dy + ih, h - dy - ih);
              return c.toDataURL("image/jpeg", 0.72).split(",")[1];
            },
            { png: data, w: OUT_W, h: OUT_H, dy: Math.round((top - box.y) * dsf) },
          );
        fs.mkdirSync(path.dirname(out), { recursive: true });
        fs.writeFileSync(out, Buffer.from(jpeg, "base64"));
        shot++;
      } catch (e) {
        failed.push(`${s.slug}/${s.n} ${theme}: ${String(e).split("\n")[0]}`);
        if (!page.isClosed() && (errors.includes("page crashed") || /crash|closed/i.test(String(e)))) await page.close().catch(() => {});
      } finally {
        if (!page.isClosed()) {
          page.off("pageerror", onError);
          page.off("crash", onCrash);
        }
      }
      if (++done % 100 === 0) console.log(`thumbs: ${done}`);
    }
  }
  await ctx.close();
}
const total = items.length * 2;
const picturesFrom = [...items];
if (!clipsOnly) await Promise.all(Array.from({ length: jobs }, worker));
const seconds = (Date.now() - started) / 1000;
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(framesFile, JSON.stringify(frames));

// The 720px WebP of every picture just taken, scaled in the browser (high-quality smoothing) from the JPEG.
if (!clipsOnly) {
  const small = picturesFrom.flatMap((s) => ["light", "dark"].map((t) => `${s.slug}/${s.n}-${t}.jpg`)).filter((rel) => fs.existsSync(path.join(OUT, rel)));
  const smallStarted = Date.now();
  let made = 0;
  let bytes = 0;
  await Promise.all(
    Array.from({ length: jobs }, async () => {
      const page = await browser.newPage();
      for (let rel = small.shift(); rel; rel = small.shift()) {
        try {
          const data = await page.evaluate(async (url) => {
            const img = new Image();
            img.src = url;
            await img.decode();
            const c = document.createElement("canvas");
            c.width = 720;
            c.height = Math.round((img.naturalHeight * 720) / img.naturalWidth);
            const ctx = c.getContext("2d");
            ctx.imageSmoothingQuality = "high";
            ctx.drawImage(img, 0, 0, c.width, c.height);
            return c.toDataURL("image/webp", 0.8).split(",")[1];
          }, `data:image/jpeg;base64,${fs.readFileSync(path.join(OUT, rel)).toString("base64")}`);
          const buf = Buffer.from(data, "base64");
          fs.writeFileSync(path.join(OUT, rel.replace(/\.jpg$/, "-sm.webp")), buf);
          bytes += buf.length;
          made++;
        } catch (e) {
          failed.push(`${rel} small: ${String(e).split("\n")[0]}`);
        }
      }
      await page.close();
    }),
  );
  console.log(`thumbs: ${made} small WebP pictures (${(bytes / 1048576).toFixed(1)} MB) in ${((Date.now() - smallStarted) / 1000).toFixed(0)}s`);
}

/* ── Clips ── */

/** Seconds of the loop, and of the crossfade from the recording's end into its start (recorded on top of the loop). */
const LOOP = 3.5;
const FADE = 0.5;
/** Frames per second of the clips, and their size (the pictures' 16:10 at the width of a card at 2× density). */
const FPS = 30;
const CLIP_W = 720;
const CLIP_H = CLIP_W / RATIO;
/** The share of the box's pixels that must change during the recording for it to count as moving. */
const MOVING = 0.002;
const hasFfmpeg = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0;
const ffmpeg = (argv) =>
  new Promise((resolve, reject) => {
    const p = spawn("ffmpeg", ["-v", "error", "-y", ...argv], { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(err.trim().split("\n").at(-1) || `ffmpeg exit ${code}`))));
  });

/** Runs in a blank page: the share of pixels that differ (by more than a little) between the first frame and each later one, the largest. */
async function movingShare(jpegs) {
  const decode = async (b64) => {
    const img = new Image();
    img.src = `data:image/jpeg;base64,${b64}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = 180;
    c.height = Math.round((img.naturalHeight * 180) / img.naturalWidth);
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0, c.width, c.height);
    return g.getImageData(0, 0, c.width, c.height).data;
  };
  const first = await decode(jpegs[0]);
  let most = 0;
  for (const b64 of jpegs.slice(1)) {
    const px = await decode(b64);
    let moved = 0;
    for (let i = 0; i < px.length; i += 4) if (Math.abs(px[i] - first[i]) + Math.abs(px[i + 1] - first[i + 1]) + Math.abs(px[i + 2] - first[i + 2]) > 16) moved++;
    most = Math.max(most, moved / (px.length / 4));
  }
  return most;
}

if (clips && !hasFfmpeg) console.warn("thumbs: no ffmpeg on the PATH: clips skipped (tiles keep their pictures)");
if (clips && hasFfmpeg) {
  const { MOTION } = await import(pathToFileURL(path.join(REPO, "content/motion.generated.ts")).href);
  const queue = (only ?? Object.keys(MOTION).filter((slug) => MOTION[slug].includes("animated")))
    .map((slug) => ({ slug, n: picturesFrom.find((s) => s.slug === slug)?.n ?? items.find((s) => s.slug === slug)?.n }))
    .filter((s) => s.n !== undefined && frames[s.slug]);
  const clipTotal = queue.length;
  const scores = {};
  let made = 0;
  let still = 0;
  let clipBytes = 0;
  const clipStarted = Date.now();
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "su-clips-"));
  async function clipWorker(id) {
    const ctx = await browser.newContext({ viewport: { width: W, height: 120 }, reducedMotion: "no-preference" });
    let page = await ctx.newPage();
    let cdp = await ctx.newCDPSession(page);
    const canvasPage = await ctx.newPage();
    for (let s = queue.shift(); s; s = queue.shift()) {
      if (page.isClosed()) {
        page = await ctx.newPage();
        cdp = await ctx.newCDPSession(page);
      }
      const [bx, by, bw, bh] = frames[s.slug];
      const width = frameW(s.slug);
      const recorded = {};
      try {
        for (const theme of detect ? ["light"] : ["light", "dark"]) {
          const errors = [];
          const onError = (e) => errors.push(String(e).split("\n")[0]);
          page.on("pageerror", onError);
          try {
            // Laid out as the picture was: in a short viewport first, then at the page's own height.
            await page.emulateMedia({ colorScheme: theme, reducedMotion: "no-preference" });
            await cdp.send("Emulation.setDeviceMetricsOverride", { width, height: 120, deviceScaleFactor: 1, mobile: false });
            const res = await page.goto(`${origin}/preview/${s.slug}/${s.n}?theme=${theme}`, { waitUntil: "networkidle", timeout: 30000 });
            if (!res?.ok()) throw new Error(`HTTP ${res?.status()}`);
            await page.evaluate(() => document.fonts.ready);
            await page.waitForTimeout(300);
            // A whole page sized to the window gets the picture's window, as in load().
            const windowed = width > W || (await page.evaluate(() => Boolean(document.querySelector('[class*="--su-showcase-h"]'))));
            const docH = windowed ? width / RATIO : await page.evaluate(() => document.documentElement.scrollHeight);
            // The part of the box on the page; the rest is filled with the page's colour, as in the picture.
            const top = Math.max(0, by);
            const bottom = Math.min(docH, by + bh);
            const scale = CLIP_W / bw;
            await cdp.send("Emulation.setDeviceMetricsOverride", {
              width,
              height: docH,
              deviceScaleFactor: 1,
              mobile: false,
              viewport: { x: bx, y: top, width: bw, height: bottom - top, scale },
            });
            await page.waitForTimeout(300);
            if (errors.length) throw new Error(errors[0]);
            const shots = [];
            const onFrame = (f) => {
              shots.push({ data: f.data, t: f.metadata.timestamp });
              cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
            };
            cdp.on("Page.screencastFrame", onFrame);
            await cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, everyNthFrame: 1 });
            const t0 = Date.now() / 1000;
            await page.waitForTimeout((detect ? 3 : LOOP + FADE + 0.15) * 1000);
            await cdp.send("Page.stopScreencast");
            cdp.off("Page.screencastFrame", onFrame);
            // The first frame stands for the time before it (the screencast sends a frame only when the page paints).
            const kept = shots.filter((f) => f.t >= t0);
            if (shots.length && (!kept.length || kept[0].t > t0)) kept.unshift({ ...(shots.findLast((f) => f.t < t0) ?? shots[0]), t: t0 });
            if (kept.length < 2) {
              recorded[theme] = { score: 0 };
              continue;
            }
            const sample = [0, 0.25, 0.5, 0.75, 1].map((p) => kept[Math.min(kept.length - 1, Math.round(p * (kept.length - 1)))].data);
            const score = await canvasPage.evaluate(movingShare, sample);
            recorded[theme] = { score, frames: kept, t0, padTop: Math.round((top - by) * scale), padH: Math.round((bottom - top) * scale) };
          } finally {
            if (!page.isClosed()) page.off("pageerror", onError);
          }
        }
        scores[s.slug] = Number(recorded.light.score.toFixed(4));
        const moving = recorded.light.score >= MOVING || (recorded.dark && recorded.dark.score >= MOVING);
        const clipFiles = ["light", "dark"].flatMap((t) => ["webm", "mp4"].map((x) => path.join(OUT, s.slug, `${s.n}-${t}.${x}`)));
        if (detect) continue;
        if (!moving) {
          still++;
          for (const f of clipFiles) fs.rmSync(f, { force: true });
          frames[s.slug] = frames[s.slug].slice(0, 4);
          continue;
        }
        for (const theme of ["light", "dark"]) {
          const r = recorded[theme];
          const dir = path.join(tmpRoot, `${id}-${theme}`);
          fs.rmSync(dir, { recursive: true, force: true });
          fs.mkdirSync(dir, { recursive: true });
          // Each frame for as long as it stayed on screen; ffmpeg then resamples to a steady FPS.
          const list = [];
          r.frames.forEach((f, i) => {
            const file = `${String(i).padStart(4, "0")}.jpg`;
            fs.writeFileSync(path.join(dir, file), Buffer.from(f.data, "base64"));
            const next = r.frames[i + 1]?.t ?? r.t0 + LOOP + FADE + 0.15;
            list.push(`file '${file}'`, `duration ${Math.max(0.001, next - f.t).toFixed(4)}`);
          });
          list.push(`file '${String(r.frames.length - 1).padStart(4, "0")}.jpg'`);
          fs.writeFileSync(path.join(dir, "list.txt"), list.join("\n"));
          // The box's part beyond the page: the page's own colour (its first pixel), as in the picture.
          const fill = r.padH < CLIP_H - 1 ? await canvasPage.evaluate(async (b64) => {
            const img = new Image();
            img.src = `data:image/jpeg;base64,${b64}`;
            await img.decode();
            const c = document.createElement("canvas");
            c.width = c.height = 1;
            const g = c.getContext("2d");
            g.drawImage(img, 0, 0, 1, 1, 0, 0, 1, 1);
            const [rr, gg, bb] = g.getImageData(0, 0, 1, 1).data;
            return [rr, gg, bb].map((v) => v.toString(16).padStart(2, "0")).join("");
          }, r.frames[0].data) : null;
          // Scaled to the clip's width, padded to at least its height (a frame a pixel short after rounding too), cropped.
          const shape = `scale=${CLIP_W}:-2,pad=${CLIP_W}:'max(ih,${CLIP_H})':0:${fill ? r.padTop : 0}:0x${fill ?? "000000"},crop=${CLIP_W}:${CLIP_H}:0:0,setsar=1`;
          // The loop: the recording from FADE to its end, its last FADE seconds dissolving into its first FADE seconds.
          const graph = [
            `[0:v]fps=${FPS},${shape},format=yuv420p,split[a][b]`,
            `[a]trim=start=${FADE}:end=${LOOP + FADE},setpts=PTS-STARTPTS[main]`,
            `[b]trim=start=0:end=${FADE},setpts=PTS-STARTPTS[head]`,
            `[main][head]xfade=transition=fade:duration=${FADE}:offset=${LOOP - FADE},split[w][m]`,
          ].join(";");
          const base = path.join(OUT, s.slug, `${s.n}-${theme}`);
          fs.mkdirSync(path.dirname(base), { recursive: true });
          await ffmpeg([
            "-f", "concat", "-safe", "0", "-i", path.join(dir, "list.txt"),
            "-filter_complex", graph,
            "-map", "[w]", "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "42", "-deadline", "good", "-cpu-used", "4", "-row-mt", "1", "-g", String(FPS * 4), "-an", `${base}.webm`,
            "-map", "[m]", "-c:v", "libx264", "-crf", "30", "-preset", "slow", "-profile:v", "main", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-g", String(FPS * 4), "-an", `${base}.mp4`,
          ]);
          clipBytes += fs.statSync(`${base}.webm`).size + fs.statSync(`${base}.mp4`).size;
          fs.rmSync(dir, { recursive: true, force: true });
        }
        frames[s.slug] = [...frames[s.slug].slice(0, 4), 1];
        made++;
      } catch (e) {
        failed.push(`${s.slug}/${s.n} clip: ${String(e).split("\n")[0]}`);
        if (!page.isClosed() && /crash|closed/i.test(String(e))) await page.close().catch(() => {});
      }
    }
    await ctx.close();
  }
  await Promise.all(Array.from({ length: jobs }, (_, i) => clipWorker(i)));
  fs.rmSync(tmpRoot, { recursive: true, force: true });
  const clipSeconds = (Date.now() - clipStarted) / 1000;
  if (detect) {
    // The measurements gen-motion-tags reads (`animated` is what moved), updated item by item.
    const file = path.join(REPO, "scripts/motion-recorded.json");
    const all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
    const share = { ...(all.share ?? {}), ...scores };
    fs.writeFileSync(file, `${JSON.stringify({ threshold: MOVING, share: Object.fromEntries(Object.entries(share).sort(([a], [b]) => a.localeCompare(b))) }, null, 1)}\n`);
    console.log(`thumbs: measured ${Object.keys(scores).length}/${clipTotal} items in ${clipSeconds.toFixed(0)}s; moving (>= ${MOVING}): ${Object.values(scores).filter((v) => v >= MOVING).length}; written to scripts/motion-recorded.json`);
  } else {
    fs.writeFileSync(framesFile, JSON.stringify(frames));
    console.log(
      `thumbs: clips for ${made}/${clipTotal} items (${made * 4} files, ${(clipBytes / 1048576).toFixed(1)} MB, ${made ? (clipBytes / made / 4 / 1024).toFixed(0) : 0} KB per file), ${still} recorded still, in ${clipSeconds.toFixed(0)}s (${clipTotal ? ((clipSeconds * jobs) / clipTotal).toFixed(1) : 0}s per item per job, ${jobs} jobs)`,
    );
  }
}

await browser.close();
server.close();
if (!clipsOnly) console.log(`thumbs: ${shot}/${total} written to ${path.relative(process.cwd(), OUT)} in ${seconds.toFixed(0)}s (${shot ? ((seconds * 1000 * jobs) / shot).toFixed(0) : 0} ms per picture per job, ${jobs} jobs)`);
// A missing picture or clip is not fatal: that tile falls back to the live preview, or keeps its picture.
for (const f of failed) console.warn(`thumbs: failed ${f}`);
