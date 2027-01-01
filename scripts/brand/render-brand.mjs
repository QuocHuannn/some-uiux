#!/usr/bin/env node
/**
 * Renders the brand pictures from their HTML sources with the repo's Playwright.
 *
 *   node scripts/brand/render-brand.mjs           writes public/brand/social-preview.png (1280x640) from social-preview.html
 *   node scripts/brand/render-brand.mjs --check   also writes review shots to <tmp>/some-uiux-brand/: the link preview at
 *                                                 the sizes X, Facebook and Slack show it, and the README hero (.github/assets/readme/
 *                                                 hero.svg, hand-written animated SVG) on GitHub's light and dark pages,
 *                                                 through readme-hero.html.
 *
 * The link preview has the site's own font, ground and pictures (see social-preview.html) and comes out the same anywhere.
 * GitHub shows its own copy of it: upload the file by hand in the repository's Settings, Social preview.
 * Needs a Playwright Chromium (`pnpm exec playwright install chromium` once) and ImageMagick 7 (`magick`), which brings the
 * picture to 256 colours: a third of the weight, and no difference to see.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "../..");
/**
 * 256 colours, without dithering, which would triple the weight. The cloth of the kingfisher alone would take nearly all of
 * them and leave rings in the soft shadow of the `smooth` tile, so that one gets a share of its own.
 */
function toPalette(png, out, smooth) {
  const palette = path.join(os.tmpdir(), `some-uiux-palette-${process.pid}.png`);
  const colours = (n) => ["+dither", "-colors", String(n), "-unique-colors", ")"];
  execFileSync("magick", ["png:-", "-write", "mpr:all", "+delete", "(", "mpr:all", "-crop", smooth, "+repage", ...colours(96), "(", "mpr:all", "-region", smooth, "-fill", "white", "-colorize", "100", "+region", ...colours(160), "-append", "-unique-colors", palette], { input: png });
  execFileSync("magick", ["png:-", "+dither", "-remap", palette, "-strip", "-define", "png:compression-level=9", `PNG8:${out}`], { input: png });
  fs.rmSync(palette);
}

const check = process.argv.includes("--check");

// The page reads its font and stylesheet from files beside it.
const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(path.join(HERE, "social-preview.html")).href, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const out = path.join(REPO, "public/brand/social-preview.png");
  const shot = await page.screenshot({ clip: { x: 0, y: 0, width: 1280, height: 640 } });
  const { x, y, width, height } = await page.locator("[data-smooth]").boundingBox();
  toPalette(shot, out, `${width}x${height}+${x}+${y}`);
  console.log(`wrote ${path.relative(REPO, out)} (${Math.round(fs.statSync(out).size / 1024)} KB)`);

  if (check) {
    const dir = path.join(os.tmpdir(), "some-uiux-brand");
    fs.mkdirSync(dir, { recursive: true });
    // Link previews: X's large card is about 500px wide, Slack's unfurl about 360px.
    const src = `data:image/png;base64,${fs.readFileSync(out).toString("base64")}`;
    for (const width of [600, 500, 400, 360]) {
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
