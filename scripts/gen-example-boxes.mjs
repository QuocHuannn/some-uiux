#!/usr/bin/env node
/**
 * How tall every example is in the item pages' frames (/preview/<slug>/<n>?ground=clear&controls=1), kept in
 * content/example-boxes.json, so a page gives each frame its room before it runs and nothing moves.
 *
 *   node scripts/gen-example-boxes.mjs                                check (pnpm gen runs this): every example has a line
 *   node scripts/gen-example-boxes.mjs --warn                         the same, but only says so
 *   node scripts/gen-example-boxes.mjs --only <slug,slug> [--from <origin>]  measure these on a running site (default
 *                                                                     http://localhost:3000) and write their lines
 *   node scripts/gen-example-boxes.mjs --missing | --all [--from <origin>] [--jobs 6]  the ones without a line, or every one
 *   … --export <dir>                                                  measure on a static export instead: much faster
 *   … --report <file>                                                 also write which demos have more than their width shows
 *
 * A line is { "<n>": [its height at WIDTHS, the height of its controls on a phone and on a wide page] }: a demo is shown at
 * its real size, so a page needs its height at the width it gets. The height is the tallest the demo gets by itself in its
 * first seconds. A 1 at the end marks an example that opens something over its page (a dialog, a menu, a toast):
 * src/lib/example-boxes.ts gives it more room.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE = path.join(ROOT, "content/example-boxes.json");
/** Frame widths, px: two phones, a tablet, a small and a usual desktop. item.css takes the next smaller one. */
const WIDTHS = { phone: [390, 320], page: [1392, 1000, 720] };
const ITEMS = path.join(ROOT, "content/items");
/** A template fills the window it is shown in: it has no height of its own. */
const WINDOWED = /section:\s*"Templates"/;
const OVERLAY = /from\s+"[^"]*\/(?:popover|menu|dropdown|dialog|sheet|drawer|select|combobox|toast|date-picker|command-menu)"|showModal\(|showPopover\(|popover=|createPortal\(|<Toaster\b|aria-haspopup/;
const { values: opt } = parseArgs({ options: { only: { type: "string" }, all: { type: "boolean" }, missing: { type: "boolean" }, from: { type: "string" }, export: { type: "string" }, report: { type: "string" }, warn: { type: "boolean" }, jobs: { type: "string" } } });

/** Every example with a height of its own: its slug, number and source file. */
const examples = fs.readdirSync(ITEMS).flatMap((slug) => {
  const dir = path.join(ITEMS, slug, "examples");
  if (WINDOWED.test(fs.readFileSync(path.join(ITEMS, slug, "meta.ts"), "utf8"))) return [];
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^\d+-.*\.tsx$/.test(f)).map((f) => ({ slug, n: String(Number.parseInt(f, 10)), file: path.join(dir, f) })) : [];
});

/** Whether the example, or a kit file it imports, opens something over its page. */
function opens(file) {
  const source = fs.readFileSync(file, "utf8");
  if (OVERLAY.test(source)) return true;
  return [...source.matchAll(/from\s+"@\/components\/ui\/some-uiux\/([^"]+)"/g)].some(([, at]) => {
    const kit = [`${at}.tsx`, `${at}/index.tsx`].map((f) => path.join(ROOT, "registry/some-uiux/ui/some-uiux", f)).find((f) => fs.existsSync(f));
    return kit && OVERLAY.test(fs.readFileSync(kit, "utf8"));
  });
}

const boxes = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : {};
const save = () => {
  // Read from the sources, so it is right again on every line whenever the file is written.
  for (const e of examples) {
    const line = boxes[e.slug]?.[e.n];
    if (line) boxes[e.slug][e.n] = [...line.slice(0, 7), ...(opens(e.file) ? [1] : [])];
  }
  const lines = Object.keys(boxes).sort().map((slug) => `${JSON.stringify(slug)}: ${JSON.stringify(boxes[slug])}`);
  fs.writeFileSync(FILE, `{\n${lines.join(",\n")}\n}\n`);
};

if (opt.only || opt.all || opt.missing) {
  const served = opt.export && (await (await import("./shots-lib.mjs")).serveDir(opt.export));
  const origin = served ? served.origin : (opt.from ?? "http://localhost:3000");
  const only = opt.only?.split(",");
  const queue = examples.filter((e) => (only ? only.includes(e.slug) : opt.all || !(boxes[e.slug]?.[e.n]?.length >= 7)));
  const live = new Set(examples.map((e) => e.slug));
  for (const slug of Object.keys(boxes)) if (!live.has(slug)) delete boxes[slug];
  const { chromium } = createRequire(import.meta.url)("playwright");
  const browser = await chromium.launch();
  const bad = [];
  let done = 0;
  const cut = [];
  /** The heights of a demo at `widths`, the first of them as the tallest of its first seconds, and its controls' height. */
  const measureIn = async (page, e, widths) => {
    const res = await page.goto(`${origin}/preview/${e.slug}/${e.n}?theme=light&ground=clear&controls=1`, { waitUntil: "load", timeout: 60000 });
    if (!res?.ok()) throw new Error(`HTTP ${res?.status()}`);
    const first = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      // The free room above the demo (data-spare in the frame) is not its own.
      const whole = () => Math.max(innerHeight, document.documentElement.scrollHeight - (document.querySelector("[data-spare]")?.offsetHeight ?? 0));
      await document.fonts.ready;
      const began = performance.now();
      let [tall, last] = [0, began];
      const touch = () => { last = performance.now(); };
      new ResizeObserver(touch).observe(document.body);
      new MutationObserver(touch).observe(document.body, { childList: true, subtree: true, characterData: true });
      for (;;) {
        await wait(150);
        tall = Math.max(tall, whole());
        const now = performance.now();
        // Still for 1.2 s and past a late start, or six seconds of moving.
        if ((now - began > 2600 && now - last > 1200) || now - began > 6000) return [tall, tall - whole()];
      }
    });
    const heights = [];
    let strip = 0;
    for (const [i, width] of widths.entries()) {
      if (i) {
        await page.setViewportSize({ width, height: 120 });
        await page.waitForTimeout(250);
      }
      const [height, controls, more] = await page.evaluate(() => {
        // What scrolls sideways: a table or a board that shows only some of its columns.
        const more = [...document.querySelectorAll("body *")].filter((el) => el.clientWidth > innerWidth * 0.4 && el.scrollWidth > el.clientWidth + 8 && /auto|scroll/.test(getComputedStyle(el).overflowX) && !el.closest("[data-controls]")).map((el) => el.scrollWidth - el.clientWidth);
        return [Math.max(innerHeight, document.documentElement.scrollHeight - (document.querySelector("[data-spare]")?.offsetHeight ?? 0)), document.querySelector("[data-controls]")?.offsetHeight ?? 0, Math.max(0, ...more, document.documentElement.scrollWidth - innerWidth)];
      });
      // What had grown and is gone again (an answer that starts over) counts at every width.
      heights.push(Math.ceil(i ? height + first[1] : first[0]));
      if (!i) strip = controls;
      if (more) cut.push([`${e.slug}/${e.n}`, width, more]);
    }
    return [heights, strip];
  };
  /** A page of its own for every try: what one leaves behind (a reload, an open dialog) cannot reach the next. */
  const measure = async (context, e, widths) => {
    for (let again = false; ; again = true) {
      const page = await context.newPage();
      try {
        return await measureIn(page, e, widths);
      } catch (err) {
        if (again) throw err;
      } finally {
        await page.close();
      }
    }
  };
  const work = async () => {
    const wide = await browser.newContext({ viewport: { width: WIDTHS.page[0], height: 120 } });
    const phone = await browser.newContext({ viewport: { width: WIDTHS.phone[0], height: 120 }, isMobile: true, hasTouch: true });
    for (let e = queue.shift(); e; e = queue.shift()) {
      const [a, b] = await Promise.allSettled([measure(wide, e, WIDTHS.page), measure(phone, e, WIDTHS.phone)]);
      const failed = a.reason ?? b.reason;
      // Smallest width first.
      if (failed) bad.push(`${e.slug}/${e.n}: ${String(failed).split("\n")[0]}`);
      else (boxes[e.slug] ??= {})[e.n] = [...b.value[0].toReversed(), ...a.value[0].toReversed(), b.value[1], a.value[1]];
      if (++done % 400 === 0) {
        save();
        console.log(`example boxes: ${done} measured`);
      }
    }
    await wide.close();
    await phone.close();
  };
  await Promise.all(Array.from({ length: Math.min(Number(opt.jobs ?? 6), queue.length) }, work));
  await browser.close();
  served?.close();
  save();
  if (opt.report) fs.writeFileSync(opt.report, JSON.stringify(cut));
  if (bad.length) {
    console.error(`example boxes: not measured:\n  ${bad.join("\n  ")}`);
    process.exitCode = 1;
  }
}

const missing = [...new Set(examples.filter((e) => !(boxes[e.slug]?.[e.n]?.length >= 7)).map((e) => e.slug))];
if (missing.length) {
  const some = missing.slice(0, 20).join(",");
  console.error(`gen-example-boxes: no height in content/example-boxes.json for ${some}${missing.length > 20 ? ` and ${missing.length - 20} more` : ""}.\n  With the site running (pnpm dev): node scripts/gen-example-boxes.mjs --only ${some}`);
  if (!opt.warn) process.exit(1);
}
console.log(`example boxes: ${examples.length} examples of ${new Set(examples.map((e) => e.slug)).size} items`);
