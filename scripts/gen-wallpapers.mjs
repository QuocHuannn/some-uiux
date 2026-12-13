#!/usr/bin/env node
/**
 * The /wallpapers set's preview pictures: `public/wallpapers/<id>-desktop.webp` and `<id>-phone.webp` for every preset in
 * src/components/wallpapers/wallpaper-data.ts, at the THUMB sizes there.
 *
 *   node scripts/gen-wallpapers.mjs [baseUrl=http://localhost:3200] [--only id,id] [--quality 0.86]
 *
 * Drives the page itself, so the previews come from the same code as the downloads: it opens /wallpapers with the
 * preset in the maker's hash at the preview size, presses Download PNG, checks the file is exactly that size and turns
 * it into a WebP in the browser. Needs a running site (`pnpm dev` or a served static export) and playwright's Chromium.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(REPO, "public/wallpapers");
const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args.splice(i, 2)[1] : undefined;
};
const only = flag("--only")?.split(",");
const quality = Number(flag("--quality") ?? 0.86);
const base = (args[0] ?? "http://localhost:3200").replace(/\/$/, "");

const { PRESETS, THUMB, encodeState, stateOf } = await import(pathToFileURL(path.join(REPO, "src/components/wallpapers/wallpaper-data.ts")).href);

/** The PNG's width and height, from its IHDR chunk. */
const pngSize = (buf) => [buf.readUInt32BE(16), buf.readUInt32BE(20)];

fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, reducedMotion: "reduce" });
await page.goto(`${base}/wallpapers`, { waitUntil: "networkidle", timeout: 120_000 });
let total = 0;
for (const preset of PRESETS) {
  if (only && !only.includes(preset.id)) continue;
  for (const [variant, { w, h }] of Object.entries(THUMB)) {
    await page.evaluate((hash) => (window.location.hash = hash), encodeState(stateOf(preset, w, h)));
    await page.getByText(`${w} × ${h} px ·`).waitFor();
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download PNG" }).click()]);
    const png = fs.readFileSync(await download.path());
    const [pw, ph] = pngSize(png);
    if (pw !== w || ph !== h) throw new Error(`${preset.id} ${variant}: the PNG is ${pw} x ${ph}, not ${w} x ${h}`);
    const webp = await page.evaluate(
      async ({ b64, q }) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        c.getContext("2d").drawImage(img, 0, 0);
        return c.toDataURL("image/webp", q).split(",")[1];
      },
      { b64: png.toString("base64"), q: quality },
    );
    const buf = Buffer.from(webp, "base64");
    fs.writeFileSync(path.join(OUT, `${preset.id}-${variant}.webp`), buf);
    total += buf.length;
    console.log(`${preset.id}-${variant}.webp ${w}x${h} ${(buf.length / 1024).toFixed(0)} KB`);
  }
}
await browser.close();
console.log(`wrote ${(total / 1024).toFixed(0)} KB`);
