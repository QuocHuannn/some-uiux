#!/usr/bin/env node
/**
 * Takes the pictures a style kit is judged by, and compares them with the signed ones.
 *
 *   pnpm kits:shoot <id…> | --all | --affected [--export .next-export] [--jobs 4]
 *
 * From a static export (`STATIC_EXPORT=1 pnpm exec next build`, after `pnpm gen`), never the dev server: every screen at
 * 1280 and 390, light and dark, under each preset of the kit, plus the font sheet. An export built before the last change
 * to the kit is refused. --all takes every kit with pages, --affected the signed ones that changed since.
 *
 *   same pictures as signed    the signature holds: the lock gets the new hashes. Exit 0.
 *   other pictures, or none    writes .kits-shots/<id>/review.md for two reviewers and a before|after|difference
 *                              picture per change. Exit 2.
 *   a page that throws or lacks a picture, or more than 200 KB of fonts on a kit's pages    exit 1.
 *
 * A review of other pictures is not lost: it waits in .kits-shots/<id>/reviews/ and comes back with its pictures.
 * A kit signed as a rehearsal (kits-sign --dry) is compared with that.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { parseArgs } from "node:util";
import { changedSince, digestOf, DRY_LOCK_FILE, FONT_BUDGET, hashesOf, kitFiles, KITS, kitsNamed, LOCK_FILE, readJson, readRegistry, ROOT, RUBRIC, SHOTS, shotsOf, SPECIMEN, writeJson } from "./kits-lib.mjs";
import { diffPng, launch, serveDir, sha256, shoot } from "./shots-lib.mjs";

const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: { all: { type: "boolean" }, affected: { type: "boolean" }, export: { type: "string", default: path.join(ROOT, ".next-export") }, jobs: { type: "string", default: "4" } },
});
const registry = readRegistry();
const lock = readJson(LOCK_FILE, {});
const dryLock = readJson(DRY_LOCK_FILE, {});
const kits = opt.affected ? KITS.filter((k) => lock[k.id] && changedSince(lock[k.id], hashesOf(k, registry)).length) : opt.all ? KITS.filter((k) => kitFiles(k).length) : kitsNamed(positionals);
if (!kits.length) {
  console.log(opt.affected ? "kits-shoot: no signed kit changed" : "usage: pnpm kits:shoot <id…> | --all | --affected [--export <dir>]");
  process.exit(opt.affected ? 0 : 1);
}
const EXPORT = path.resolve(opt.export);
const playwright = createRequire(import.meta.url)("playwright/package.json").version;

const server = await serveDir(EXPORT);
const browser = await launch();
const engine = { playwright, chromium: browser.version() };
const frameUrl = (kit, screen, query = "") => `${server.origin}/kits/${kit.id}/frame/${screen}${query}`;

/** Bytes of the fonts a visitor of the kit's screens downloads (the font sheet left out: it is not a page). */
async function fontBytes(kit) {
  const files = new Map();
  const page = await browser.newPage();
  page.on("response", (res) => {
    if (/\.woff2(\?|$)/.test(res.url())) files.set(res.url(), res.body().then((b) => b.length));
  });
  for (const s of kit.screens) {
    await page.goto(frameUrl(kit, s.id), { waitUntil: "networkidle" });
    await page.waitForSelector("[data-su-kit-ready]");
  }
  const total = (await Promise.all(files.values())).reduce((a, b) => a + b, 0);
  await page.close();
  return total;
}

function reviewText(kit, { digest, shots, bytes, reasons, differing }) {
  const keys = Object.keys(shots);
  const cell = (n, key) => (key.startsWith(`${SPECIMEN}/`) && n !== RUBRIC.specimen ? "–" : " ");
  const table = [
    `| # | Criterion | ${keys.join(" | ")} |`,
    `| --- | --- |${" --- |".repeat(keys.length)}`,
    ...RUBRIC.criteria.map(([name], i) => `| ${i + 1} | ${name} | ${keys.map((k) => cell(i + 1, k)).join(" | ")} |`),
  ].join("\n");
  return `# ${kit.name} (${kit.id}), rubric ${RUBRIC.version}

<!-- pictures: ${digest} -->

${reasons.join("\n")}

Every cell takes \`pass\` or \`fail\`; a kit passes with \`pass\` in all of them, from both reviewers. The second reviewer
sees the pictures and the rubric, not the first table. These marks count for the pictures below only: when a picture
changes, this file is written anew.

${RUBRIC.criteria.map(([name, how], i) => `${i + 1}. **${name}**: ${how}.`).join("\n")}

Style: ${kit.family}. Preset: ${[kit.preset, ...(kit.altPresets ?? [])].join(", ")}. Declared hues: ${kit.hues.join(", ") || "none"}. Accents: ${kit.accents.join(", ") || "none"}. Fonts: ${(bytes / 1024).toFixed(0)} KB.

## Pictures

Live, from the export: ${[...kit.screens.map((s) => s.id), SPECIMEN].map((s) => `\`/kits/${kit.id}/frame/${s}?theme=${kit.bestMode}\``).join(", ")}

${keys.map((k) => `- [${k}](./shots/${k}.png)${differing.has(k) ? ` · [before, after, difference](./diff/${k}.png): ${differing.get(k)}` : ""}`).join("\n")}

## First reviewer

Name:

${table}

## Second reviewer

Name:

${table}

## Signature

- [ ] I looked at the pictures and at the live page, and this is one site.
`;
}

let code = 0;
for (const kit of kits) {
  const say = (msg) => console.log(`kits-shoot: ${kit.id}: ${msg}`);
  const dir = path.join(SHOTS, kit.id);
  const now = hashesOf(kit, registry);
  const frame = path.join(EXPORT, `kits/${kit.id}/frame/${kit.screens[0].id}.html`);
  const built = fs.existsSync(frame) && fs.readFileSync(frame, "utf8").match(/data-su-kit-build="([^"]*)"/)?.[1];
  if (built !== now.build) {
    say(built ? `${path.relative(ROOT, EXPORT)} was built from other sources. Run pnpm gen and build the export again` : `no page in ${path.relative(ROOT, EXPORT)}; build the export first`);
    code = 1;
    continue;
  }

  const list = shotsOf(kit);
  const file = (folder, key) => path.join(dir, folder, `${key}.png`);
  for (const folder of ["shots", "diff"]) fs.rmSync(path.join(dir, folder), { recursive: true, force: true });
  const problems = await shoot(
    browser,
    list.map((s) => ({ url: frameUrl(kit, s.screen, `?theme=${s.theme}&preset=${s.preset}`), file: file("shots", s.key), width: s.width, height: s.height, theme: s.theme, fullPage: s.fullPage, ready: "[data-su-kit-ready]", needsImages: true })),
    { jobs: Number(opt.jobs) },
  );
  if (problems.length) {
    for (const p of problems) say(`${path.relative(dir, p.file)}: ${p.error}`);
    code = 1;
    continue;
  }
  const shots = Object.fromEntries(list.map((s) => [s.key, sha256(file("shots", s.key))]));
  const digest = digestOf(shots);
  const bytes = await fontBytes(kit);
  writeJson(path.join(dir, "shots.json"), { digest, ...now, shots, browser: engine, fontBytes: bytes });
  if (bytes > FONT_BUDGET) {
    say(`its pages load ${(bytes / 1024).toFixed(0)} KB of fonts, over the budget of ${FONT_BUDGET / 1024} KB`);
    code = 1;
  }

  const review = path.join(dir, "review.md");
  /** The review of exactly these pictures: the one at hand, an earlier one put aside when the pictures changed, or a new one. */
  function keepReview(reasons, differing) {
    const about = fs.existsSync(review) && fs.readFileSync(review, "utf8").match(/<!-- pictures: (\w+) -->/)?.[1];
    if (about === digest) return;
    const aside = (of) => path.join(dir, "reviews", `${of}.md`);
    if (about) {
      fs.mkdirSync(path.dirname(aside(about)), { recursive: true });
      fs.renameSync(review, aside(about));
    }
    if (fs.existsSync(aside(digest))) fs.renameSync(aside(digest), review);
    else fs.writeFileSync(review, reviewText(kit, { digest, shots, bytes, reasons, differing }));
  }

  const [where, entries] = lock[kit.id] ? [LOCK_FILE, lock] : [DRY_LOCK_FILE, dryLock];
  const signed = entries[kit.id];
  if (signed && digestOf(signed.shots) === digest && !kit.noisy?.length && bytes <= FONT_BUDGET) {
    entries[kit.id] = { ...signed, items: now.items, theme: now.theme, page: now.page, fontBytes: bytes };
    writeJson(where, entries);
    say(`${list.length} pictures, the same as signed on ${signed.signedAt}: the ${where === LOCK_FILE ? "signature" : "rehearsal signature"} holds, ${path.relative(ROOT, where)} is up to date`);
    // A rehearsal is not a signature: its review still has to be there.
    if (where === DRY_LOCK_FILE) keepReview(["Not signed yet."], new Map());
    continue;
  }

  const reasons = [];
  const differing = new Map();
  if (!signed) reasons.push("Not signed yet.");
  else {
    const page = await browser.newPage();
    for (const [key, sha] of Object.entries(shots)) {
      if (signed.shots[key] === sha) continue;
      const before = file("signed", key);
      if (!signed.shots[key]) differing.set(key, "new picture");
      else if (!fs.existsSync(before) || sha256(before) !== signed.shots[key]) differing.set(key, "the signed picture is not on this machine; take it again at the signed commit to compare");
      else {
        const d = await diffPng(page, before, file("shots", key), file("diff", key));
        differing.set(key, d ? `${d.px} pixels (${d.pct.toFixed(2)}%)` : "the same pixels, saved differently");
      }
    }
    await page.close();
    reasons.push(`Signed on ${signed.signedAt}. Since then: ${changedSince(signed, now).join(", ") || "no source"}; ${differing.size} of ${list.length} pictures differ.`);
    if (signed.browser.chromium !== engine.chromium) reasons.push(`Signed with Chromium ${signed.browser.chromium}, now ${engine.chromium}: a browser update alone can change pictures.`);
    if (kit.noisy?.length) reasons.push(`Always looked at, as they differ between runs: ${kit.noisy.join(", ")}.`);
  }
  keepReview(reasons, differing);
  say(`${list.length} pictures, ${(bytes / 1024).toFixed(0)} KB of fonts. ${reasons.join(" ")} To review: ${path.relative(ROOT, review)}`);
  code ||= 2;
}
await browser.close();
server.close();
process.exitCode = code;
