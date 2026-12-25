#!/usr/bin/env node
/**
 * Agent skills as shadcn registry items.
 *
 *   node scripts/gen-skills.mjs           # validate skills/<name>/SKILL.md and write the registry entries
 *   node scripts/gen-skills.mjs --check   # also type-check every ```tsx block against the kit
 *
 * Each skills/<name>/SKILL.md becomes a `registry:item` named skill-<name> whose one source file installs twice:
 * .claude/skills/some-uiux-<name>/SKILL.md (Claude Code) and .agents/skills/some-uiux-<name>/SKILL.md (Codex and
 * other agents that read the agent-skills folder). `some-uiux-skills` installs every skill. `npx shadcn add
 * <site>/r/skill-<name>.json` needs no components.json.
 *
 * Writes the entries into registry.json: each skill item is replaced in place (or appended after the last skill),
 * so the registry always matches skills/.
 *
 * Checks: frontmatter `name: some-uiux-<folder>` and a `description` (1–1024 characters); every `@some-uiux/<name>`
 * and `/r/<name>.json` it mentions is a registry item; every kit import in a code block resolves.
 * With --check, every ```tsx block (not ```tsx fragment) compiles with the repo's tsconfig.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SKILLS = path.join(ROOT, "skills");
const REGISTRY = path.join(ROOT, "registry.json");
const ITEM_URL = (name) => `https://someuiux.ventrarocket.vn/r/${name}.json`;
const BUNDLE = "some-uiux-skills";
// Printed after an install. Only on the bundle: shadcn prints the `docs` of every item in the tree, so one line per
// skill would repeat once per skill.
const DOCS = "Restart your coding agent or open a new chat so it loads the skills. Claude Code reads .claude/skills; Codex and other agents read .agents/skills.";

const registry = JSON.parse(fs.readFileSync(REGISTRY, "utf8"));
const names = new Set(registry.items.map((i) => i.name));

const errors = [];
const fail = (file, msg) => errors.push(`${path.relative(ROOT, file)}: ${msg}`);

/** Frontmatter as flat `key: value` pairs (the only shape a SKILL.md needs). */
function frontmatter(src) {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(src);
  if (!m) return null;
  return Object.fromEntries(
    m[1].split("\n").map((line) => {
      const i = line.indexOf(":");
      return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
    }),
  );
}

const dirs = fs
  .readdirSync(SKILLS, { withFileTypes: true })
  .filter((d) => d.isDirectory() && fs.existsSync(path.join(SKILLS, d.name, "SKILL.md")))
  .map((d) => d.name)
  .sort();

const skills = dirs.map((dir) => {
  const file = path.join(SKILLS, dir, "SKILL.md");
  const src = fs.readFileSync(file, "utf8");
  const fm = frontmatter(src);
  const name = `some-uiux-${dir}`;
  if (!fm) fail(file, "no frontmatter");
  else {
    if (fm.name !== name) fail(file, `frontmatter name must be ${name}`);
    if (!fm.description || fm.description.length > 1024) fail(file, "description must be 1–1024 characters");
  }
  if (!/^[a-z0-9-]{1,64}$/.test(name)) fail(file, `${name}: lowercase letters, digits and hyphens, 64 at most`);
  const title = /^# (.+)$/m.exec(src)?.[1] ?? dir;

  for (const [, n] of src.matchAll(/@some-uiux\/([a-z0-9-]+)/g)) if (!names.has(n) && !n.startsWith("skill-") && n !== BUNDLE) fail(file, `@some-uiux/${n} is not a registry item`);
  for (const [, n] of src.matchAll(/\/r\/([a-z0-9-]+)\.json/g)) if (!names.has(n) && !n.startsWith("skill-") && n !== BUNDLE) fail(file, `/r/${n}.json is not a registry item`);

  const blocks = [...src.matchAll(/^```(tsx|ts)([^\n]*)\n([\s\S]*?)^```$/gm)].map((m) => ({ lang: m[1], fragment: /\bfragment\b/.test(m[2]), code: m[3] }));
  for (const b of blocks) {
    for (const line of b.code.split("\n")) {
      const spec = /from "@\/(components\/ui|lib)\/some-uiux\/([^"]+)"/.exec(line);
      if (!spec) continue;
      const rel = `${spec[1] === "lib" ? "lib" : "ui"}/some-uiux/${spec[2]}`;
      const exists = ["", ".ts", ".tsx"].some((x) => fs.existsSync(path.join(ROOT, "registry", "some-uiux", rel + x)));
      if (!exists) fail(file, `import does not resolve: ${line.trim()}`);
    }
  }
  return { dir, name, title, description: fm?.description ?? "", blocks };
});

const entries = skills.map((s) => ({
  name: `skill-${s.dir}`,
  type: "registry:item",
  title: `Skill: ${s.title}`,
  description: s.description,
  categories: ["skill"],
  files: [".claude/skills", ".agents/skills"].map((root) => ({
    path: `skills/${s.dir}/SKILL.md`,
    type: "registry:file",
    // `~/` is the project's root: without it the CLI puts dot folders under src/ in a project that has one (Vite).
    target: `~/${root}/${s.name}/SKILL.md`,
  })),
}));
entries.push({
  name: BUNDLE,
  type: "registry:item",
  title: "some-uiux agent skills",
  description: `Every some-uiux agent skill (${skills.length}): playbooks that teach a coding agent to build with the kit.`,
  categories: ["skill"],
  docs: DOCS,
  registryDependencies: skills.map((s) => ITEM_URL(`skill-${s.dir}`)),
  files: [],
});

/* ── Type-check the snippets ── */
if (process.argv.includes("--check")) {
  // Inside the repo, so `react` and the kit's npm packages resolve from its node_modules.
  const dir = path.join(ROOT, "node_modules/.cache/some-uiux-skills");
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const files = [];
  for (const s of skills)
    s.blocks.forEach((b, i) => {
      if (b.fragment) return;
      const f = `${s.dir}-${i}.${b.lang}`;
      // Each block is its own module.
      fs.writeFileSync(path.join(dir, f), /\b(import|export)\b/.test(b.code) ? b.code : `${b.code}\nexport {};\n`);
      files.push(f);
    });
  fs.writeFileSync(
    path.join(dir, "tsconfig.json"),
    // `files`, not `include`: the repo tsconfig excludes node_modules, which would drop every block silently.
    JSON.stringify({ extends: "../../../tsconfig.json", compilerOptions: { incremental: false, noEmit: true, plugins: [] }, files: ["../../../next-env.d.ts", ...files], include: [] }, null, 2),
  );
  const r = spawnSync(path.join(ROOT, "node_modules/.bin/tsc"), ["-p", path.join(dir, "tsconfig.json")], { encoding: "utf8" });
  const out = (r.stdout + r.stderr).split("\n").filter((l) => l.includes(".cache/some-uiux-skills/") || /^\S+\.tsx?\(/.test(l));
  if (r.status !== 0) errors.push(...(out.length ? out : [r.stdout + r.stderr]));
  else console.log(`gen-skills: ${files.length} code blocks type-check`);
  if (r.status === 0) fs.rmSync(dir, { recursive: true, force: true });
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

const fresh = new Map(entries.map((e) => [e.name, e]));
const isSkill = (name) => name.startsWith("skill-") || name === BUNDLE;
const kept = registry.items.filter((i) => !isSkill(i.name) || fresh.has(i.name)).map((i) => fresh.get(i.name) ?? i);
const added = entries.filter((e) => !names.has(e.name));
const after = kept.findLastIndex((i) => isSkill(i.name));
const at = after < 0 ? kept.length : after + 1;
kept.splice(at, 0, ...added);
fs.writeFileSync(REGISTRY, `${JSON.stringify({ ...registry, items: kept }, null, 2)}\n`);
console.log(`gen-skills: ${skills.length} skills written to registry.json (${added.length} new)`);
