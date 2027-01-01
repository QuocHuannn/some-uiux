#!/usr/bin/env node
/**
 * Every item stands on a ground in its own colour. The colours are measured from the items' pictures and kept in
 * content/grounds.json, because a build needs them before its pictures are taken. Nobody picks a colour by hand.
 *
 *   node scripts/gen-grounds.mjs                                     check (pnpm gen runs this): every item has an entry
 *   node scripts/gen-grounds.mjs --warn                              the same, but only says so: pnpm dev has to start for a new
 *                                                                    item to get its picture taken
 *   node scripts/gen-grounds.mjs --only <slug,slug> [--from <origin>]  take these items' pictures from a running site
 *                                                                    (default http://localhost:3000) and write their lines
 *   node scripts/gen-grounds.mjs --all [--from <origin> | --export <dir>]  every item, e.g. from a fresh static export
 *   node scripts/gen-grounds.mjs --kits                              the style kits ("kit-<id>"), from the top of their first
 *                                                                    screen's pictures in public/kits; needs no running site
 *
 * The pictures land in public/thumbs (not in git), where `pnpm dev` shows them. Run it again for an item whose look or
 * height changed: an old line only makes its tile a little off, so the check does not ask for that.
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { groundOf, groundsText, listItems, measureHues, stageContrast } from "./ground-lib.mjs";
import { KITS } from "./kits-lib.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE = path.join(ROOT, "content/grounds.json");
const { values: opt } = parseArgs({
  options: { only: { type: "string" }, all: { type: "boolean" }, from: { type: "string" }, export: { type: "string" }, clips: { type: "boolean" }, kits: { type: "boolean" }, warn: { type: "boolean" }, jobs: { type: "string" } },
});
const items = [...listItems(ROOT).keys()];
const kits = KITS.map((kit) => `kit-${kit.id}`);
const wanted = [...items, ...kits];

if (opt.only || opt.all) {
  const source = opt.export ? [opt.export] : ["--from", opt.from ?? "http://localhost:3000"];
  const more = [...(opt.only ? ["--only", opt.only] : []), ...(opt.jobs ? ["--jobs", opt.jobs] : []), ...(opt.clips ? ["--clips"] : [])];
  const run = spawnSync(process.execPath, [path.join(ROOT, "scripts/gen-thumbs.mjs"), ...source, "--out", path.join(ROOT, "public/thumbs"), "--grounds", ...more], { stdio: "inherit", cwd: ROOT });
  if (run.status) process.exit(run.status);
  // And which part of them a tile shows.
  const crops = spawnSync(process.execPath, [path.join(ROOT, "scripts/gen-crops.mjs"), ...(opt.only ? ["--only", opt.only] : [])], { stdio: "inherit", cwd: ROOT });
  if (crops.status) process.exit(crops.status);
}

const grounds = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : {};
if (opt.kits) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.evaluate(`window.measureHues = ${measureHues}`);
  for (const kit of KITS) {
    const of = async (theme) => {
      const file = path.join(ROOT, `public/kits/${kit.id}/${kit.screens[0].id}-1280-${theme}.webp`);
      const hues = await page.evaluate(async (webp) => {
        const img = new Image();
        img.src = `data:image/webp;base64,${webp}`;
        await img.decode();
        const ctx = new OffscreenCanvas(180, 112).getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, img.width, (img.width * 800) / 1280, 0, 0, 180, 112);
        return window.measureHues(ctx.getImageData(0, 0, 180, 112).data);
      }, fs.readFileSync(file, "base64"));
      return [...groundOf(hues, false), "o"];
    };
    grounds[`kit-${kit.id}`] = { l: await of("light"), d: await of("dark") };
  }
  await browser.close();
  fs.writeFileSync(FILE, groundsText(grounds));
}
const gone = Object.keys(grounds).filter((slug) => !wanted.includes(slug));
if (gone.length && (opt.only || opt.all)) {
  for (const slug of gone) delete grounds[slug];
  fs.writeFileSync(FILE, groundsText(grounds));
}
const side = (g) => Array.isArray(g) && g.length === 3 && g[0] >= 0 && g[0] < 360 && g[1] >= 0 && g[1] <= 1 && (g[2] === "c" || g[2] === "o");
const missing = wanted.filter((slug) => !grounds[slug] || !side(grounds[slug].l) || !side(grounds[slug].d));
if (missing.length) {
  const [noItem, noKit] = [items, kits].map((list) => list.filter((slug) => missing.includes(slug)));
  console.error(
    `gen-grounds: no ground in content/grounds.json for ${missing.slice(0, 20).join(", ")}${missing.length > 20 ? ` and ${missing.length - 20} more` : ""}.` +
      (noItem.length ? `\n  With the site running (pnpm dev): node scripts/gen-grounds.mjs --only ${noItem.slice(0, 20).join(",")}` : "") +
      (noKit.length ? "\n  For the kits: node scripts/gen-grounds.mjs --kits" : ""),
  );
  if (!opt.warn) process.exit(1);
}
const pale = wanted.filter((slug) => !missing.includes(slug) && stageContrast(grounds[slug].l) < 4.5);
if (pale.length) {
  console.error(`gen-grounds: the kit's muted text has under 4.5:1 on the stage of ${pale.join(", ")}: lighten --site-live-* in src/components/site/site.css and stageContrast in scripts/ground-lib.mjs`);
  process.exit(1);
}
console.log(`grounds: ${items.filter((slug) => !missing.includes(slug)).length} items, ${kits.filter((slug) => !missing.includes(slug)).length} kits${gone.length ? `, ${gone.length} without a page${opt.only || opt.all ? " removed" : ` (${gone.slice(0, 5).join(", ")})`}` : ""}`);
