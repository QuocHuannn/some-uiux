#!/usr/bin/env node
/**
 * Signs a style kit: writes its pictures, as hashes, into content/kits.lock.json, and publishes them as WebP.
 *
 *   pnpm kits:sign <id>         for the maintainer, once .kits-shots/<id>/review.md is filled in
 *   pnpm kits:sign <id> --dry   a rehearsal: everything lands in .kits-shots/, and it says what a signature still lacks
 *
 * Refuses when the kit changed since its pictures were taken, when its fonts are over budget, or when the review is of
 * other pictures, misses a mark, has a `fail`, or lacks the maintainer's tick. The check of who signs only prevents a
 * slip: what protects the lock is that every commit to it is read by the maintainer.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { changedSince, DRY_LOCK_FILE, FONT_BUDGET, hashesOf, kitsNamed, LOCK_FILE, publicName, readJson, readRegistry, ROOT, RUBRIC, SHOTS, shotsOf, SPECIMEN, writeJson } from "./kits-lib.mjs";
import { launch, sha256 } from "./shots-lib.mjs";

const SIGNERS = { "truonghuan0709@gmail.com": "huan" };

const { values: opt, positionals } = parseArgs({ allowPositionals: true, options: { dry: { type: "boolean" } } });
if (positionals.length !== 1) {
  console.error("usage: pnpm kits:sign <id> [--dry]");
  process.exit(1);
}
const [kit] = kitsNamed(positionals);
const dir = path.join(SHOTS, kit.id);
const stop = (msg) => {
  console.error(`kits-sign: ${kit.id}: ${msg}`);
  process.exit(1);
};

/* ── The pictures ── */
const taken = readJson(path.join(dir, "shots.json"));
if (!taken) stop(`no pictures; run pnpm kits:shoot ${kit.id}`);
const changed = changedSince(taken, hashesOf(kit, readRegistry()));
if (changed.length) stop(`changed since its pictures were taken: ${changed.join(", ")}. Build the export and run pnpm kits:shoot ${kit.id}`);
const list = shotsOf(kit);
const png = (key) => path.join(dir, "shots", `${key}.png`);
const stale = list.filter((s) => !taken.shots[s.key] || !fs.existsSync(png(s.key)) || sha256(png(s.key)) !== taken.shots[s.key]);
if (stale.length) stop(`missing or altered pictures: ${stale.map((s) => s.key).join(", ")}. Run pnpm kits:shoot ${kit.id}`);
if (taken.fontBytes > FONT_BUDGET) stop(`its pages load ${(taken.fontBytes / 1024).toFixed(0)} KB of fonts, over the budget of ${FONT_BUDGET / 1024} KB`);

/* ── The review ── */
/** What keeps a review from counting, or nothing. */
function reviewProblems(text) {
  if (!text.includes(`<!-- pictures: ${taken.digest} -->`)) return [`it is about other pictures; run pnpm kits:shoot ${kit.id}`];
  const problems = [];
  const names = [];
  for (const title of ["First reviewer", "Second reviewer"]) {
    const part = text.split(`## ${title}\n`)[1]?.split("\n## ")[0] ?? "";
    const name = part.match(/^Name:[ \t]*(.*)$/m)?.[1].trim();
    if (name) names.push(name.toLowerCase());
    else problems.push(`${title}: no name`);
    const [head, ...rows] = part.split("\n").filter((l) => l.startsWith("|") && !l.startsWith("| ---")).map((l) => l.split("|").slice(1, -1).map((c) => c.trim()));
    for (let n = 1; n <= RUBRIC.criteria.length; n++) {
      const row = rows.find((r) => r[0] === String(n));
      for (const s of list) {
        if (s.screen === SPECIMEN && n !== RUBRIC.specimen) continue;
        const mark = row?.[head.indexOf(s.key)]?.toLowerCase();
        if (mark !== "pass") problems.push(`${title}: ${n}. ${RUBRIC.criteria[n - 1][0]}, ${s.key}: ${mark || "no mark"}`);
      }
    }
  }
  if (names.length === 2 && names[0] === names[1]) problems.push("both reviews are by the same reviewer");
  if (!/^- \[x\] I looked at/im.test(text)) problems.push("the signature box is not ticked");
  return problems;
}
let email = "";
try {
  email = execFileSync("git", ["config", "user.email"], { cwd: ROOT, encoding: "utf8" }).trim();
} catch {
  // No address set: not a signer.
}
const signer = opt.dry ? "rehearsal" : SIGNERS[email];
if (!signer) stop(`only the maintainer signs, and git's user.email is "${email}". To rehearse: --dry`);
const review = path.join(dir, "review.md");
const problems = fs.existsSync(review) ? reviewProblems(fs.readFileSync(review, "utf8")) : ["not written yet"];
const listed = `${problems.slice(0, 20).map((p) => `  ${p}`).join("\n")}${problems.length > 20 ? `\n  and ${problems.length - 20} more` : ""}`;
if (problems.length && !opt.dry) stop(`${path.relative(ROOT, review)} does not pass:\n${listed}`);

/* ── Publish and sign ── */
const publicDir = opt.dry ? path.join(dir, "public") : path.join(ROOT, "public/kits", kit.id);
// Made aside and moved in whole: a run that stops halfway leaves the published pictures as they were.
const madeDir = path.join(dir, "making");
fs.rmSync(madeDir, { recursive: true, force: true });
fs.mkdirSync(madeDir, { recursive: true });
const browser = await launch();
const page = await browser.newPage();
/** A PNG drawn onto a canvas and saved again: all of it, or its top at `size`. */
async function convert(from, to, type, size) {
  const data = await page.evaluate(
    async ({ src, type, size }) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const c = document.createElement("canvas");
      [c.width, c.height] = size ?? [img.width, img.height];
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(img, 0, 0, c.width, (img.height * c.width) / img.width);
      return c.toDataURL(type, 0.9);
    },
    { src: `data:image/png;base64,${fs.readFileSync(from).toString("base64")}`, type, size },
  );
  // A canvas answers with a PNG when it cannot encode what was asked for: WebP ends at 16,383px a side.
  if (!data.startsWith(`data:${type};`)) stop(`${path.relative(ROOT, from)} is too tall for ${type}`);
  fs.writeFileSync(path.join(madeDir, to), Buffer.from(data.split(",")[1], "base64"));
}
for (const s of list) if (s.screen !== SPECIMEN) await convert(png(s.key), publicName(s.key), "image/webp");
const cover = list.find((s) => s.width === 1280 && s.theme === "light") ?? list[0];
await convert(png(cover.key), "og.png", "image/png", [1200, 630]);
await browser.close();
fs.rmSync(publicDir, { recursive: true, force: true });
fs.mkdirSync(path.dirname(publicDir), { recursive: true });
fs.renameSync(madeDir, publicDir);

// The signed pictures, to compare the next ones with. A rehearsal leaves those of a real signature alone.
if (!opt.dry || !readJson(LOCK_FILE, {})[kit.id]) {
  fs.rmSync(path.join(dir, "signed"), { recursive: true, force: true });
  fs.cpSync(path.join(dir, "shots"), path.join(dir, "signed"), { recursive: true });
}
const lockFile = opt.dry ? DRY_LOCK_FILE : LOCK_FILE;
const { shots, items, theme, page: pageHash, browser: engine, fontBytes } = taken;
const today = new Date();
const signedAt = [today.getFullYear(), today.getMonth() + 1, today.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
writeJson(lockFile, { ...readJson(lockFile, {}), [kit.id]: { rubric: RUBRIC.version, signedBy: signer, signedAt, shots, items, theme, page: pageHash, browser: engine, fontBytes } });
console.log(`kits-sign: ${kit.id}: ${opt.dry ? "rehearsed" : `signed by ${signer}`}, ${list.length} pictures, in ${path.relative(ROOT, lockFile)}; pictures for the site in ${path.relative(ROOT, publicDir)}/`);
if (opt.dry) console.log(problems.length || !SIGNERS[email] ? `kits-sign: ${kit.id}: to sign it for real:\n${[...(SIGNERS[email] ? [] : [`  git's user.email has to be the maintainer's, not "${email}"`]), ...(problems.length ? [listed] : [])].join("\n")}` : `kits-sign: ${kit.id}: nothing stands in the way of a signature`);
if (!opt.dry && kit.status === "draft") console.log(`kits-sign: now set its status to "release" (or "beta") in content/kits.ts and run pnpm gen`);
