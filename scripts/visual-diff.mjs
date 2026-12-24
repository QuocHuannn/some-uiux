#!/usr/bin/env node
/**
 * What a change does to the look of the kit: every page's example before and after, compared pixel by pixel.
 *
 *   node scripts/visual-diff.mjs --before <export|shots> --after <export|shots> --out <dir>
 *        [--only slug,slug] [--examples first|all] [--widths 720,390] [--themes light,dark] [--preset neutral]
 *        [--noise scripts/visual-noise.json] [--jobs 4]
 *
 * --before and --after are static exports (`STATIC_EXPORT=1 pnpm exec next build`, then move .next-export aside), or
 * the `before`/`after` folder of an earlier run with the same options, so a baseline is taken once. The same export on
 * both sides measures the noise.
 *
 * --preset opens the pages under one of the theme customizer's presets (THEME_PRESETS, read from this checkout for
 * both sides). `neutral` is the site's own theme, so it adds nothing.
 *
 * Any differing pixel is a difference. A page that differs from itself (none so far) goes into the noise file as
 * `{ "<slug>": { "maxPx": <measured>, "why": "…" } }`: up to maxPx it does not fail the run, and it is always listed.
 *
 * Writes <out>/report.md, report.json, before/, after/ and one before|after|difference picture per difference in
 * diff/. Exits 1 when a page differs, is on one side only, or could not be pictured.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { diffPng, launch, serveDir, shoot } from "./shots-lib.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { values: opt } = parseArgs({
  options: {
    before: { type: "string" },
    after: { type: "string" },
    out: { type: "string" },
    only: { type: "string" },
    examples: { type: "string", default: "first" },
    widths: { type: "string", default: "720,390" },
    themes: { type: "string", default: "light,dark" },
    preset: { type: "string", default: "neutral" },
    noise: { type: "string", default: path.join(REPO, "scripts/visual-noise.json") },
    jobs: { type: "string", default: "4" },
  },
});
if (!opt.before || !opt.after || !opt.out) {
  console.error("visual-diff: --before, --after and --out are required (see the top of this script)");
  process.exit(2);
}
const only = opt.only?.split(",");
const widths = opt.widths.split(",").map(Number);
const themes = opt.themes.split(",");
const noise = JSON.parse(fs.readFileSync(opt.noise, "utf8"));
const OUT = path.resolve(opt.out);

/** The preset as a <style> that wins over the site's own :root and .dark wherever it lands in the head. */
async function presetStyle(id) {
  if (id === "neutral") return undefined;
  const { THEME_PRESETS, themeCss } = await import(pathToFileURL(path.join(REPO, "registry/some-uiux/ui/some-uiux/theme-customizer/theme-presets.ts")).href);
  const preset = THEME_PRESETS.find((p) => p.id === id);
  if (!preset) throw new Error(`no preset "${id}" (${THEME_PRESETS.map((p) => p.id).join(", ")})`);
  return `<style>${themeCss(preset, { radius: preset.radius, scale: 1 }).replace(":root {", ":root:root {").replace(".dark {", ".dark.dark {")}</style>`;
}

/** A picture's name, "<slug>/<n>-<width>-<theme>.png", taken apart. */
function parseName(name) {
  const [, slug, n, width, theme] = name.match(/^(.+)\/(\d+)-(\d+)-(light|dark)\.png$/);
  return { slug, n, width: Number(width), theme };
}

/** The pictures an export gives. */
function namesOf(exportDir) {
  const preview = path.join(exportDir, "preview");
  return fs.readdirSync(preview).sort().flatMap((slug) => {
    if (only && !only.includes(slug)) return [];
    const ns = fs.readdirSync(path.join(preview, slug)).flatMap((f) => (/^\d+\.html$/.test(f) ? [Number(f.slice(0, -5))] : [])).sort((a, b) => a - b);
    return (opt.examples === "all" ? ns : ns.slice(0, 1)).flatMap((n) => widths.flatMap((w) => themes.map((t) => `${slug}/${n}-${w}-${t}.png`)));
  });
}

const headHtml = await presetStyle(opt.preset);
let chromiumVersion;
/** One side as a folder of pictures and the names in it, taken now from an export or read from an earlier run. */
async function side(which) {
  const from = path.resolve(opt[which]);
  if (!fs.existsSync(path.join(from, "preview"))) {
    const wanted = (name) => {
      const { slug, width, theme } = parseName(name);
      return (!only || only.includes(slug)) && widths.includes(width) && themes.includes(theme);
    };
    const names = fs.readdirSync(from).flatMap((slug) => fs.readdirSync(path.join(from, slug)).map((f) => `${slug}/${f}`));
    return { dir: from, names: names.filter(wanted), problems: [] };
  }
  const dir = path.join(OUT, which);
  fs.rmSync(dir, { recursive: true, force: true });
  const names = namesOf(from);
  const server = await serveDir(from, { headHtml });
  const browser = await launch();
  chromiumVersion = browser.version();
  const started = Date.now();
  const problems = await shoot(
    browser,
    names.map((name) => {
      const { slug, n, width, theme } = parseName(name);
      return { url: `${server.origin}/preview/${slug}/${n}?theme=${theme}`, file: path.join(dir, name), width, theme };
    }),
    { jobs: Number(opt.jobs) },
  );
  await browser.close();
  server.close();
  console.log(`${which}: ${names.length} pictures in ${((Date.now() - started) / 1000).toFixed(0)}s`);
  return { dir, names, problems: problems.map((p) => ({ side: which, name: path.relative(dir, p.file), error: p.error })) };
}

const before = await side("before");
const after = await side("after");
const names = [...new Set([...before.names, ...after.names])].sort();
fs.rmSync(path.join(OUT, "diff"), { recursive: true, force: true });
const browser = await launch();
const page = await browser.newPage();
const rows = [];
for (const name of names) {
  const [a, b] = [before, after].map((s) => path.join(s.dir, name));
  const { slug } = parseName(name);
  if (!fs.existsSync(a) || !fs.existsSync(b)) {
    rows.push({ name, slug, verdict: fs.existsSync(a) ? "missing after" : fs.existsSync(b) ? "missing before" : "no picture" });
    continue;
  }
  const d = await diffPng(page, a, b, path.join(OUT, "diff", name.replace("/", "--")));
  if (d) rows.push({ name, slug, ...d, verdict: d.px <= (noise[slug]?.maxPx ?? 0) ? "noise" : "differs" });
}
await browser.close();

const problems = [...before.problems, ...after.problems];
const failing = rows.filter((r) => r.verdict !== "noise");
const slugs = [...new Set(failing.map((r) => r.slug))];
const size = (r) => (r.sizeA && r.sizeA.join() !== r.sizeB.join() ? `${r.sizeA.join("×")} → ${r.sizeB.join("×")}` : "");
const md = [
  `# Visual diff: ${opt.preset}`,
  "",
  `Before \`${opt.before}\`, after \`${opt.after}\`. ${names.length} pictures of ${new Set(names.map((n) => parseName(n).slug)).size} pages (${opt.examples === "all" ? "every example" : "first example"}; ${themes.join(", ")}; ${widths.join(", ")}px).${chromiumVersion ? ` Chromium ${chromiumVersion}.` : ""}`,
  "",
  `**${failing.length} differ, on ${slugs.length} page(s)**${slugs.length ? `: ${slugs.join(", ")}` : ""}. ${rows.length - failing.length} within the noise file. ${names.length - rows.length} identical.`,
  "",
  ...(rows.length ? ["| Picture | Verdict | Pixels | % | Largest channel step | Size |", "| --- | --- | --- | --- | --- | --- |", ...rows.map((r) => `| ${r.name} | ${r.verdict} | ${r.px ?? ""} | ${r.pct?.toFixed(4) ?? ""} | ${r.maxDelta ?? ""} | ${size(r)} |`), ""] : []),
  ...(problems.length ? ["## Pages that threw or did not load", "", ...problems.map((p) => `- ${p.side} ${p.name}: ${p.error}`), ""] : []),
].join("\n");
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "report.md"), md);
fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify({ options: opt, chromium: chromiumVersion, pictures: names.length, rows, problems }, null, 1));
console.log(`visual-diff: ${failing.length} of ${names.length} pictures differ${slugs.length ? ` (${slugs.join(", ")})` : ""}; ${problems.length} page problem(s); ${path.join(OUT, "report.md")}`);
process.exitCode = failing.length ? 1 : 0;
