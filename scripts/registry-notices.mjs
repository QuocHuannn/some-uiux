#!/usr/bin/env node
/**
 * Keeps the notices of third-party code in what people install. The shadcn CLI drops every comment above a file's first
 * statement (a "use client" line counts as one), and in a JavaScript project also one that stands above a type. So a
 * notice belongs above the first import, function or constant that is not the first statement of its file.
 *
 *   pnpm registry:notices         fails when a notice is elsewhere, then installs every file that has one with the CLI
 *                                 itself, in a bare TypeScript project and a bare JavaScript one, and looks for it there
 *   pnpm registry:notices --fix   moves the notices that are elsewhere
 *
 * The rule is for the sources, not for a build of them: the CLI also installs straight from the repository on GitHub.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NOTICE = /©|\bCopyright (\(c\)|\d{4})|\bMIT\b|\bApache-2|\bBSD\b|\bISC\b|\bCC0\b|\bCC[- ]BY\b/i;
/** The comments at `pos`, up to the next statement. Lines of `//` that follow each other are one. */
function commentsAt(text, pos) {
  const units = [];
  for (const c of ts.getLeadingCommentRanges(text, pos) ?? []) {
    const last = units.at(-1);
    const line = c.kind === ts.SyntaxKind.SingleLineCommentTrivia;
    if (line && last?.line && /^\r?\n[ \t]*$/.test(text.slice(last.end, c.pos))) last.end = c.end;
    else units.push({ pos: c.pos, end: c.end, line });
  }
  return units.map((u) => ({ ...u, text: text.slice(u.pos, u.end) }));
}
/**
 * The comments that name a licence, as [index of the statement below them, comments]; the index after the last one for
 * those at the end of the file. The registry's own marker describes the item and stays with it.
 */
function noticesOf(text, statements) {
  const ends = [...statements.map((s) => s.pos), ...statements.slice(-1).map((s) => s.end)];
  return ends.map((pos, i) => [i, commentsAt(text, pos).filter((c) => NOTICE.test(c.text) && !c.text.startsWith("/** @registry "))]).filter(([, notices]) => notices.length);
}

const parse = (file, text) => ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

/** Whether a statement is still there without types: what is written for a JavaScript project. */
function staysInJs(s) {
  if (ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s) || s.modifiers?.some((m) => m.kind === ts.SyntaxKind.DeclareKeyword)) return false;
  if (ts.isExportDeclaration(s)) return !s.isTypeOnly;
  if (!ts.isImportDeclaration(s) || !s.importClause) return true;
  const { isTypeOnly, name, namedBindings } = s.importClause;
  return !isTypeOnly && Boolean(name || !namedBindings || ts.isNamespaceImport(namedBindings) || namedBindings.elements.some((e) => !e.isTypeOnly));
}

/**
 * The file with every notice above a statement that keeps it on an install: not the first of the file, and no type. One
 * that is elsewhere moves down to the next such statement, or to the end of the file when there is none.
 */
function moveNotices(file, text) {
  const { statements } = parse(file, text);
  const edits = [];
  for (const [i, notices] of noticesOf(text, statements)) {
    if (i === statements.length || (i > 0 && staysInJs(statements[i]))) continue;
    const target = statements.find((s, j) => j > i && staysInJs(s));
    // Above the comments that describe the statement, which stay with it.
    const at = target ? (commentsAt(text, target.pos)[0]?.pos ?? target.getStart()) : text.length;
    // As plain comments: a `/**` one would describe whatever comes after it.
    const moved = notices.map((n) => n.text.replace(/^\/\*\*(?!\/)/, "/*")).join("\n");
    edits.push({ pos: at, end: at, text: target ? `${moved}\n\n` : `\n${moved}\n` });
    for (const n of notices) edits.push({ pos: n.pos, end: n.end + (/^[ \t]*(\r?\n)+/.exec(text.slice(n.end))?.[0].length ?? 0), text: "" });
  }
  return edits.sort((a, b) => b.pos - a.pos).reduce((t, e) => t.slice(0, e.pos) + e.text + t.slice(e.end), text);
}

const { items } = JSON.parse(fs.readFileSync(path.join(ROOT, "registry.json"), "utf8"));
const files = [...new Set(items.flatMap((item) => (item.files ?? []).map((f) => f.path)))].filter((p) => /\.tsx?$/.test(p)).sort();
const owed = new Map();
const misplaced = [];
for (const p of files) {
  const content = fs.readFileSync(path.join(ROOT, p), "utf8");
  const { statements } = parse(p, content);
  const notices = noticesOf(content, statements).flatMap(([, n]) => n.map((c) => c.text));
  if (!notices.length) continue;
  owed.set(p, { content, notices, typesOnly: !statements.some(staysInJs) });
  const moved = moveNotices(p, content);
  if (moved === content) continue;
  misplaced.push(p);
  if (process.argv.includes("--fix")) fs.writeFileSync(path.join(ROOT, p), moved);
}
const list = (paths) => paths.map((p) => `  ${p}`).join("\n");

if (process.argv.includes("--fix")) {
  console.log(`registry-notices: moved the notice of ${misplaced.length} files\n${list(misplaced)}`);
} else if (misplaced.length) {
  console.error(`registry-notices: an install would drop the notice of ${misplaced.length} files. Move it with \`pnpm registry:notices --fix\`.\n${list(misplaced)}`);
  process.exit(1);
} else {
  for (const tsx of [true, false]) {
    const { output, missing } = install(tsx);
    const kind = tsx ? "TypeScript" : "JavaScript";
    if (missing.length) {
      console.error(`${output}registry-notices: ${kind} project: ${missing.length} of ${owed.size} installed files lost their notice\n${list(missing)}`);
      process.exitCode = 1;
    } else console.log(`registry-notices: ${kind} project: all ${owed.size} files keep their notice on an install`);
  }
}

/** Installs the files with the CLI in a bare project; the ones whose notice is not there afterwards. */
function install(tsx) {
  const app = fs.mkdtempSync(path.join(os.tmpdir(), "some-uiux-notices-"));
  const write = (file, content) => {
    fs.mkdirSync(path.dirname(path.join(app, file)), { recursive: true });
    fs.writeFileSync(path.join(app, file), typeof content === "string" ? content : JSON.stringify(content));
  };
  write("package.json", { name: "notices", private: true, dependencies: { next: "16", react: "19", tailwindcss: "4" } });
  write(tsx ? "tsconfig.json" : "jsconfig.json", { compilerOptions: { jsx: "preserve", paths: { "@/*": ["./*"] } } });
  write("app/globals.css", '@import "tailwindcss";\n');
  write("components.json", { $schema: "https://ui.shadcn.com/schema.json", style: "new-york", rsc: true, tsx, tailwind: { config: "", css: "app/globals.css", baseColor: "neutral", cssVariables: true }, iconLibrary: "lucide", aliases: { components: "@/components", utils: "@/lib/utils", ui: "@/components/ui", lib: "@/lib", hooks: "@/hooks" } });
  // As components: the CLI copies a `registry:file` as it is, and rewrites (and strips) the code of the other types.
  write("item.json", { $schema: "https://ui.shadcn.com/schema/registry-item.json", name: "notices", type: "registry:block", files: [...owed].map(([p, { content }]) => ({ path: p, type: "registry:component", target: p, content })) });
  const run = spawnSync(path.join(ROOT, "node_modules/.bin/shadcn"), ["add", "./item.json", "--yes", "--overwrite", "--silent"], { cwd: app, encoding: "utf8" });
  const missing = [...owed].filter(([p, { notices, typesOnly }]) => {
    const installed = path.join(app, tsx ? p : p.replace(/\.ts(x?)$/, ".js$1"));
    const text = fs.existsSync(installed) ? fs.readFileSync(installed, "utf8") : "";
    // A file of types comes to nothing in a JavaScript project: no one's code is left to give notice of.
    if (!tsx && typesOnly && text.trim() === "export {};") return false;
    return !notices.every((n) => text.includes(n));
  });
  fs.rmSync(app, { recursive: true, force: true });
  return { output: `${run.stdout}${run.stderr}`, missing: missing.map(([p]) => p) };
}
