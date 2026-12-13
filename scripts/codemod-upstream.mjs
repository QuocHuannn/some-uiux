#!/usr/bin/env node
/**
 * One-off importer: copies the upstream MIT registry (Knowns UI, by Knowns Lab) into this repo and applies the
 * some-uiux branding rename. Kept for provenance; the result is committed, so day-to-day work never runs it.
 *
 *   node scripts/codemod-upstream.mjs /path/to/knowns-ui
 *   node scripts/codemod-upstream.mjs --in-place registry content src   (rebrand rules only, on existing files)
 *
 * Renames: registry/knowns -> registry/some-uiux, lib/knowns -> lib/some-uiux, ui/knowns -> ui/some-uiux,
 * item names knowns-* -> some-uiux-*, CSS prefix kn-/--kn-/data-kn- -> su-/--su-/data-su-, display text.
 * Short upstream prefixes kn<abbr>- (knal-, knbg-, knc-, ...) -> su<abbr>- (class names, keyframes, custom properties).
 * Replaces third-party model/tool logos with neutral monogram glyphs (keeps the sign-in provider marks, CC0).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const IN_PLACE = process.argv[2] === "--in-place";
const SRC = path.resolve(IN_PLACE ? "" : (process.argv[2] ?? ""));
if (!IN_PLACE && (!process.argv[2] || !fs.existsSync(path.join(SRC, "registry.json")))) {
  console.error("usage: node scripts/codemod-upstream.mjs <path to upstream knowns-ui checkout>\n       node scripts/codemod-upstream.mjs --in-place <dir...>");
  process.exit(2);
}

/** Public origin of the docs site that serves /r/<item>.json. */
const SITE = "https://someuiux.ventrarocket.vn";

const BRAND = "some-uiux";
const TEXT_EXT = new Set([".ts", ".tsx", ".json", ".md", ".mjs", ".css"]);

/** Upstream's short kn<abbr>- prefixes (the English word "knock-on" is not one of them). */
const KN_ABBR = "al|bg|c|cc|ch|cm|cn|cw|es|ght|in|la|mo|mq|mr|p|pl|pt|rp|sb|sk|t|tb|ti|tx";
const rebrandPrefixes = (text) => text.replace(new RegExp(`(?<![A-Za-z0-9])kn(${KN_ABBR})-`, "g"), "su$1-");

function transform(text) {
  return rebrandPrefixes(
    text
      // Registry/site URLs first.
      .replaceAll("https://ui.knowns.dev", SITE)
      .replaceAll("https://knowns-ui.com", SITE)
      .replaceAll("support@knowns.dev", "https://github.com/QuocHuannn/some-uiux/issues")
      .replaceAll("https://github.com/knowns-dev/knowns-ui", "https://github.com/QuocHuannn/some-uiux")
      // Paths.
      .replaceAll("registry/knowns/lib/knowns", "registry/some-uiux/lib/some-uiux")
      .replaceAll("registry/knowns/ui/knowns", "registry/some-uiux/ui/some-uiux")
      .replaceAll("registry/knowns", "registry/some-uiux")
      .replaceAll("components/ui/knowns", "components/ui/some-uiux")
      .replaceAll("lib/knowns", "lib/some-uiux")
      // Sources import through the install aliases, so registry source == installed source.
      .replaceAll("@/registry/some-uiux/ui/some-uiux/", "@/components/ui/some-uiux/")
      .replaceAll("@/registry/some-uiux/lib/some-uiux/", "@/lib/some-uiux/")
      // CLI that does not exist here: the shadcn CLI installs from the registry URL.
      .replaceAll("npx knowns-ui@latest", "npx shadcn@latest")
      .replaceAll("knowns-ui@latest", "shadcn@latest")
      // Item names and display text.
      .replace(/\bknowns-ui\b/g, BRAND)
      .replace(/\bknowns-(?=[a-z])/g, `${BRAND}-`)
      .replace(/\bKnowns UI\b/g, BRAND)
      .replace(/\bKnowns\b/g, BRAND)
      .replace(/\bknowns\.css\b/g, `${BRAND}.css`)
      .replace(/\bknowns\b/g, BRAND)
      // CSS prefix and the few camelCase / snake_case identifiers built on it.
      .replace(/(?<![A-Za-z])kn(?=[-_A-Z])/g, "su")
      // Upstream constant names (KN_EASE) follow the prefix too.
      .replace(/\bKN_(?=[A-Z])/g, "SU_")
      // Event names: kn:cookie-preferences -> su:cookie-preferences.
      .replace(/\bkn:(?=[a-z])/g, "su:")
  );
}

/* ── --in-place: apply only the prefix rebrand to files that already exist (never re-imports upstream) ── */
if (IN_PLACE) {
  const dirs = process.argv.slice(3);
  if (!dirs.length) {
    console.error("usage: node scripts/codemod-upstream.mjs --in-place <dir...>");
    process.exit(2);
  }
  const exts = new Set([...TEXT_EXT, ".mdx"]);
  let changed = 0;
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const f = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(f);
      else if (exts.has(path.extname(ent.name))) {
        const before = fs.readFileSync(f, "utf8");
        const after = rebrandPrefixes(before);
        if (after !== before) {
          fs.writeFileSync(f, after);
          changed++;
        }
      }
    }
  };
  for (const d of dirs) walk(path.resolve(ROOT, d));
  console.log(`rebranded prefixes in ${changed} files`);
  process.exit(0);
}

function copyTree(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const ent of fs.readdirSync(from, { withFileTypes: true })) {
    const f = path.join(from, ent.name);
    const t = path.join(to, ent.name);
    if (ent.isDirectory()) copyTree(f, t);
    else if (TEXT_EXT.has(path.extname(ent.name))) fs.writeFileSync(t, transform(fs.readFileSync(f, "utf8")));
    else fs.copyFileSync(f, t);
  }
}

/* ── 1. Registry sources: registry/knowns/{lib,ui}/knowns -> registry/some-uiux/{lib,ui}/some-uiux ── */
const regOut = path.join(ROOT, "registry", BRAND);
fs.rmSync(regOut, { recursive: true, force: true });
for (const kind of ["lib", "ui"]) copyTree(path.join(SRC, "registry/knowns", kind, "knowns"), path.join(regOut, kind, BRAND));

/* ── 2. registry.json, check script, changelog ── */
fs.writeFileSync(path.join(ROOT, "registry.json"), transform(fs.readFileSync(path.join(SRC, "registry.json"), "utf8")));
// scripts/check-registry.mjs is adapted by hand (pnpm, local registry URLs); written once from upstream if missing.
if (!fs.existsSync(path.join(ROOT, "scripts/check-registry.mjs"))) fs.writeFileSync(path.join(ROOT, "scripts/check-registry.mjs"), transform(fs.readFileSync(path.join(SRC, "scripts/check-registry.mjs"), "utf8")));
fs.writeFileSync(path.join(ROOT, "CHANGELOG.md"), transform(fs.readFileSync(path.join(SRC, "CHANGELOG.md"), "utf8")));

/* ── 3. Neutral monogram glyphs instead of third-party model/tool logos ── */
const icons = path.join(regOut, "lib", BRAND, "icons");
const keysOf = (file, exportName) => {
  const src = fs.readFileSync(path.join(SRC, "registry/knowns/lib/knowns/icons", file), "utf8");
  const block = src.split(`export const ${exportName}`)[1].split("\n};")[0];
  return [...block.matchAll(/^ {2}"([^"]+)": /gm)].map((m) => m[1]);
};
const NAMES = {
  claude: "Cl", openai: "Op", gemini: "Ge", meta: "Me", mistral: "Mi", deepseek: "De", qwen: "Qw", grok: "Gr", kimi: "Ki", cohere: "Co",
  perplexity: "Pe", zhipu: "Zh", minimax: "Mm", "slack-icon": "Sl", "notion-icon": "No", "github-icon": "Gh", postgresql: "Pg",
  "linear-icon": "Li", figma: "Fi", "sentry-icon": "Se", stripe: "St", "google-gmail": "Gm", "google-calendar": "Ca", "google-drive": "Dr",
  jira: "Ji", "aws-s3": "S3", "vercel-icon": "Ve", "datadog-icon": "Dd", "google-cloud": "Gc", "zendesk-icon": "Zd", hubspot: "Hs",
  airtable: "At", "discord-icon": "Di", python: "Py", redis: "Re", "google-maps": "Ma", "npm-icon": "Np", "docker-icon": "Do",
  "grammarly-icon": "Gr", chrome: "Br", "mongodb-icon": "Mo", "mysql-icon": "My", aws: "Aw", jupyter: "Ju", elasticsearch: "El",
  react: "Rc", nextdotjs: "Nx", vite: "Vi", tailwindcss: "Tw", shadcnui: "Sh",
};
const monogram = (key) => {
  const label = NAMES[key] ?? key.slice(0, 2);
  const fs = label.length > 1 ? 9.5 : 12;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><title>${label}</title>` +
    `<rect x="2.5" y="2.5" width="19" height="19" rx="6" fill="none" stroke="currentColor" stroke-width="1.5"/>` +
    `<text x="12" y="${label.length > 1 ? 15.4 : 16.4}" text-anchor="middle" font-family="ui-sans-serif,system-ui,sans-serif" font-size="${fs}" font-weight="700" fill="currentColor">${label}</text></svg>`
  );
};
const dataFile = (header, exportName, keys) =>
  `/** @registry part-of="some-uiux-icons" */\n// ${header}\nexport const ${exportName}: Record<string, string> = {\n` +
  keys.map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(monogram(k))},`).join("\n") +
  "\n};\n";
const mono = "Neutral monogram glyphs (no third-party logos), same keys as a logo set so the matchers keep working. Edit freely.";
fs.writeFileSync(path.join(icons, "model-icons.data.ts"), dataFile(mono, "MODEL_SVGS", keysOf("model-icons.data.ts", "MODEL_SVGS")));
const toolKeys = keysOf("tool-icons.data.ts", "TOOL_SVGS");
const markKeys = keysOf("tool-icons.data.ts", "BRAND_MARK_SVGS");
const toolFile = dataFile(mono, "TOOL_SVGS", toolKeys).trimEnd();
const markBlock = `\n\n/** Single-colour product marks that follow the text colour. */\nexport const BRAND_MARK_SVGS: Record<string, string> = {\n` + markKeys.map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(monogram(k))},`).join("\n") + "\n};\n";
fs.writeFileSync(path.join(icons, "tool-icons.data.ts"), toolFile + markBlock);

const patch = (file, pairs) => {
  let t = fs.readFileSync(file, "utf8");
  for (const [a, b] of pairs) {
    if (!t.includes(a)) throw new Error(`patch miss in ${file}: ${a.slice(0, 60)}`);
    t = t.replace(a, b);
  }
  fs.writeFileSync(file, t);
};
patch(path.join(icons, "model-icons.tsx"), [
  ["/** Model name pattern → provider logo (SVGs generated from @lobehub/icons-static-svg, MIT). */", "/** Model name pattern → provider monogram glyph. */"],
]);
patch(path.join(icons, "tool-icons.tsx"), [
  ["/** Tool name pattern → brand logo key (logos from @iconify-json/logos, CC0). */", "/** Tool name pattern → monogram glyph key. */"],
  ["/** Product name pattern → single-colour mark key (simple-icons, CC0). */", "/** Product name pattern → single-colour monogram key. */"],
  [
    "/**\n * A single-colour brand mark that follows the text colour, for a product named next to it (e.g. a\n * \"Works with\" row), or null if there is none. Marks identify the product only; see LICENSES.md.\n */",
    "/** A single-colour monogram that follows the text colour, for a product named next to it (e.g. a \"Works with\" row), or null if there is none. */",
  ],
]);
fs.writeFileSync(
  path.join(icons, "LICENSES.md"),
  `# Third-party assets in some-uiux icons

Model providers and tools are shown as neutral monogram glyphs drawn for this project (MIT, same as the rest of the
registry). No third-party logo for a model or a tool ships here.

## Sign-in provider marks - \`social-icons.data.ts\`

Google, Apple, GitHub, GitLab, Microsoft, X, Facebook, LinkedIn, Discord, Slack, Figma, Notion, Dropbox, Spotify,
Twitch, Reddit, TikTok, Instagram, Telegram, WhatsApp, Amazon, Bitbucket, Auth0 and Okta. The SVG paths were extracted
from [\`@iconify-json/simple-icons\`](https://github.com/simple-icons/simple-icons) (Simple Icons Collaborators),
[CC0-1.0](https://github.com/simple-icons/simple-icons/blob/develop/LICENSE.md) (public domain dedication). Each file
holds one path and the brand's own colour. The Google and Microsoft marks in \`social-button.tsx\` are drawn by hand in
their published four colours.

The marks are trademarks of their owners, and the CC0 dedication covers the drawing, not the trademark. They may be
used in commercial apps, but only to identify the provider, for example on a sign-in button, and only by following that
provider's brand guidelines:

- Google: [Sign in with Google branding guidelines](https://developers.google.com/identity/branding-guidelines)
- Apple: [Human Interface Guidelines, Sign in with Apple](https://developer.apple.com/design/human-interface-guidelines/sign-in-with-apple)
- Microsoft: [Branding guidelines for applications](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-branding-in-apps)

Follow the current guidelines of every provider you show. Do not recolour or distort a mark, and do not use it to
suggest that its owner endorses you or your product.
`,
);
// social data header mentions the generator script that is not shipped
patch(path.join(icons, "social-icons.data.ts"), [["// Generated by scripts/gen-social-icons.mjs from @iconify-json/simple-icons (CC0). Do not edit.", "// Extracted from @iconify-json/simple-icons (CC0). Do not edit."]]);

// Upstream fix: frame.tsx creates and reads a React context but has no "use client" (registry:check flags it).
const frame = path.join(regOut, "ui", BRAND, "blocks/marketing/frame.tsx");
const frameSrc = fs.readFileSync(frame, "utf8");
if (!frameSrc.startsWith('"use client"')) fs.writeFileSync(frame, '"use client";\n' + frameSrc);

// Upstream fix: sidebar-docs read localStorage while rendering, which does not match the server HTML (hydration warning).
const sbDocs = path.join(regOut, "ui", BRAND, "blocks/sidebar/sidebar-docs.tsx");
const sbSrc = fs.readFileSync(sbDocs, "utf8");
const OLD = "  const [open, setOpen] = useState<Set<string>>(() => new Set(loadJSON<string[] | null>(storageKey, null) ?? docsOpenKeys(sections, current)));\n";
if (!sbSrc.includes(OLD)) throw new Error("sidebar-docs.tsx: upstream changed, update the patch");
fs.writeFileSync(
  sbDocs,
  sbSrc.replace(
    OLD,
    [
      "  // The remembered folds are read after mount: reading them while rendering would not match the server HTML.",
      "  const [open, setOpen] = useState<Set<string>>(() => new Set(docsOpenKeys(sections, current)));",
      "  useEffect(() => {",
      "    const saved = loadJSON<string[] | null>(storageKey, null);",
      "    // eslint-disable-next-line react-hooks/set-state-in-effect",
      "    if (saved) setOpen((o) => new Set([...saved, ...o]));",
      "    // eslint-disable-next-line react-hooks/exhaustive-deps",
      "  }, []);",
      "",
    ].join("\n"),
  ),
);

console.log("imported", SRC, "->", ROOT);
