#!/usr/bin/env node
/**
 * Renders the brand pictures from their HTML sources with the repo's Playwright.
 *
 *   node scripts/brand/render-brand.mjs           writes public/brand/social-preview.png (1280x640) from social-preview.html
 *   node scripts/brand/render-brand.mjs --check   also writes review shots to <tmp>/some-uiux-brand/: the link preview at
 *                                                 the sizes X and Slack show it, and the README hero (.github/assets/readme/
 *                                                 hero.svg, hand-written animated SVG) on GitHub's light and dark pages,
 *                                                 through readme-hero.html.
 *
 * Fonts come from the system stack the site uses; render on macOS so they match the site.
 * Needs a Playwright Chromium (`pnpm exec playwright install chromium` once).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "../..");
const check = process.argv.includes("--check");

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(path.join(HERE, "social-preview.html")).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const out = path.join(REPO, "public/brand/social-preview.png");
  await page.screenshot({ path: out, clip: { x: 0, y: 0, width: 1280, height: 640 } });
  console.log(`wrote ${path.relative(REPO, out)} (${Math.round(fs.statSync(out).size / 1024)} KB)`);

  if (check) {
    const dir = path.join(os.tmpdir(), "some-uiux-brand");
    fs.mkdirSync(dir, { recursive: true });
    // Link previews: X's large card is about 500px wide, Slack's unfurl about 360px.
    const src = `data:image/png;base64,${fs.readFileSync(out).toString("base64")}`;
    for (const width of [600, 500, 360]) {
      const small = await browser.newPage({ viewport: { width, height: width / 2 }, deviceScaleFactor: 2 });
      await small.setContent(`<body style="margin:0"><img src="${src}" style="display:block;width:${width}px"></body>`, { waitUntil: "load" });
      await small.screenshot({ path: path.join(dir, `social-${width}.png`) });
      await small.close();
    }
    const hero = await browser.newPage({ viewport: { width: 1320, height: 900 }, deviceScaleFactor: 1 });
    await hero.goto(pathToFileURL(path.join(HERE, "readme-hero.html")).href, { waitUntil: "load" });
    await hero.waitForTimeout(4500); // let the plan, ripple and typing animations reach a full frame
    await hero.screenshot({ path: path.join(dir, "readme-hero.png"), fullPage: true });
    await hero.close();
    console.log(`review shots in ${dir}`);
  }
} finally {
  await browser.close();
}
