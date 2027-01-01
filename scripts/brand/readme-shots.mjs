#!/usr/bin/env node
/**
 * Takes the README's pictures of the site again, at the sizes the README has always had.
 *
 *   node scripts/brand/readme-shots.mjs [baseUrl] [--only home,library]
 *
 *   homepage.webp   2400x1250  the first screen, light
 *   gallery.webp    2400x1500  the library at Analytics & maps, light (the file keeps its old name, so links to it live on)
 *   flow.webp        900x845   the flow "Approve a tool call" at the approval, dark
 *   agent-cli.webp   900x845   Agent CLI on its stage once its session has played, dark
 *
 * `baseUrl`: any running site, the dev server included (default http://localhost:3000). Writes to .github/assets/. Each
 * picture waits for the live demo in it and for its images; one that does not come stops the script with its name.
 * Needs a Playwright Chromium (`pnpm exec playwright install chromium` once) and ImageMagick 7 (`magick`).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const args = process.argv.slice(2);
const at = args.indexOf("--only");
const only = at >= 0 ? args.splice(at, 2)[1]?.split(",") : undefined;
const base = (args[0] ?? "http://localhost:3000").replace(/\/$/, "");

/** The demo on the page runs: it has taken its picture's place, or its frame has drawn something. */
const live = async (page) => {
  await page.waitForFunction(
    () => document.querySelector("main [data-live]") || [...document.querySelectorAll("main iframe")].some((f) => f.contentDocument?.readyState === "complete" && f.contentDocument.body?.innerText.trim()),
    undefined,
    { timeout: 60_000 },
  );
  await page.waitForTimeout(800);
};

/** `width` x `height` is the window; `scale` makes the file's size of it. `still`: no clips, which would be caught halfway. */
const SHOTS = [
  { id: "home", file: "homepage.webp", url: "/", theme: "light", width: 1440, height: 750, scale: 2400 / 1440, ready: live },
  { id: "library", file: "gallery.webp", url: "/docs/group/analytics-maps", theme: "light", width: 1440, height: 900, scale: 2400 / 1440, still: true, ready: (page) => page.waitForSelector("main .site-tile") },
  {
    id: "flow",
    file: "flow.webp",
    url: "/flows/approve-a-tool-call",
    theme: "dark",
    width: 900,
    height: 845,
    scale: 1,
    ready: async (page) => {
      await live(page);
      await page.getByRole("button", { name: /^\d?\s*Approval/ }).first().click();
      await page.waitForTimeout(1500);
      await live(page);
      // The pressed step has taken its colours.
      await page.mouse.move(0, 0);
      await page.waitForTimeout(900);
    },
  },
  {
    id: "cli",
    file: "agent-cli.webp",
    url: "/docs/agent-cli",
    theme: "dark",
    width: 900,
    height: 845,
    scale: 1,
    ready: async (page) => {
      await live(page);
      // The session plays by itself; its last line says so.
      await page.frameLocator("main iframe").first().getByText("Replay ended").waitFor({ timeout: 90_000 });
    },
  },
];

const browser = await chromium.launch();
try {
  for (const shot of SHOTS.filter((s) => !only || only.includes(s.id))) {
    const context = await browser.newContext({ viewport: { width: shot.width, height: shot.height }, deviceScaleFactor: shot.scale, colorScheme: shot.theme, reducedMotion: shot.still ? "reduce" : "no-preference" });
    await context.addInitScript((theme) => {
      if (window.top === window) localStorage.setItem("theme", theme);
      // The dev server's own badge, in the page and in every frame.
      addEventListener("DOMContentLoaded", () => document.head.insertAdjacentHTML("beforeend", "<style>nextjs-portal{display:none!important}</style>"));
    }, shot.theme);
    const page = await context.newPage();
    try {
      await page.goto(base + shot.url, { waitUntil: "load", timeout: 120_000 });
      await shot.ready(page);
      // What is in the window has its pictures, and the demo has faded in.
      await page.waitForFunction(
        () => [...document.images].every((i) => i.complete || !i.getClientRects().length || i.getBoundingClientRect().top > innerHeight),
        undefined,
        { timeout: 60_000 },
      );
      await page.waitForTimeout(900);
      const out = path.join(REPO, ".github/assets", shot.file);
      execFileSync("magick", ["png:-", "-strip", "-quality", "84", "-define", "webp:method=6", out], { input: await page.screenshot(), maxBuffer: 1 << 28 });
      console.log(`wrote ${path.relative(REPO, out)} (${Math.round(fs.statSync(out).size / 1024)} KB)`);
    } catch (error) {
      throw new Error(`${shot.file}: ${error instanceof Error ? error.message : error}`, { cause: error });
    }
    await context.close();
  }
} finally {
  await browser.close();
}
