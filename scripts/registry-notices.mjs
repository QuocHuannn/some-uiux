#!/usr/bin/env node
/**
 * Keeps the notices of third-party code in what people install. The shadcn CLI drops every comment above a file's first
 * statement (a "use client" line counts as one), so a notice in the header of any other file would not reach them.
 * In a JavaScript project it also takes out a comment that stands above a type.
 *
 *   node scripts/registry-notices.mjs <dir>           after `shadcn build … -o <dir>`: moves those notices further down
 *   node scripts/registry-notices.mjs <dir> --check   installs every file that has a notice, with the CLI itself, in a bare
 *                                                     TypeScript project and a bare JavaScript one, and fails when a notice
 *                                                     is missing from an installed file
 *
 * The sources keep their notice at the top, where readers look for it.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [dir, mode] = process.argv.slice(2);
if (!dir || (mode && mode !== "--check")) {
  console.error("registry-notices: <dir> [--check] (see the top of this script)");
  process.exit(2);
}

const NOTICE = /©|\bCopyright\b|\bMIT\b|\bApache-2|\bBSD\b|\bISC\b|\bCC0\b|\bCC[- ]BY\b/;
const isCode = (file) => /\.tsx?$/.test(file);

const FROM = /\b(adapted|ported|extracted|vendored( verbatim)?|copied) from\b/i;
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
 * The notices above each statement, as [index of the statement, notices]. In the header any comment that names a licence
 * is one, but for the registry's own marker, which describes the item; further down, one that also says where code is from.
 */
function noticesOf(text, statements) {
  const header = statements[0] && isDirective(statements[0]) ? 1 : 0;
  return statements
    .map((s, i) => [i, commentsAt(text, s.pos).filter((c) => NOTICE.test(c.text) && (FROM.test(c.text) || (i <= header && !c.text.startsWith("/** @registry "))))])
    .filter(([, notices]) => notices.length);
}

const parse = (file, text) => ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
const isDirective = (s) => ts.isExpressionStatement(s) && ts.isStringLiteral(s.expression);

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
    if (i > 0 && staysInJs(statements[i])) continue;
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

const items = fs.readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "registry.json");

if (!mode) {
  let moved = 0;
  for (const name of items) {
    const file = path.join(dir, name);
    const item = JSON.parse(fs.readFileSync(file, "utf8"));
    let changed = false;
    for (const f of item.files ?? []) {
      if (!f.content || !isCode(f.path)) continue;
      const content = moveNotices(f.path, f.content);
      if (content === f.content) continue;
      f.content = content;
      changed = true;
      moved++;
    }
    if (changed) fs.writeFileSync(file, JSON.stringify(item, null, 2));
  }
  console.log(`registry-notices: ${moved} files keep their notice`);
} else {
  // What each file owes comes from its source, so a notice this script loses is found too.
  const owed = new Map();
  for (const name of items) {
    for (const f of JSON.parse(fs.readFileSync(path.join(dir, name), "utf8")).files ?? []) {
      if (owed.has(f.path) || !f.content || !isCode(f.path)) continue;
      const source = fs.readFileSync(path.join(ROOT, f.path), "utf8");
      const { statements } = parse(f.path, source);
      const found = noticesOf(source, statements).flatMap(([, notices]) => notices);
      if (found.length) owed.set(f.path, { content: f.content, notices: found.map((n) => n.text.replace(/^\/\*+/, "")), typesOnly: !statements.some(staysInJs) });
    }
  }
  // The CLI writes TypeScript as it is for one kind of project and takes the types out for the other, and a comment beside
  // a type can go with it.
  let failed = owed.size === 0;
  if (failed) console.error("registry-notices: found no file that owes a notice");
  for (const tsx of [true, false]) {
    const { output, missing } = install(owed, tsx);
    const kind = tsx ? "TypeScript" : "JavaScript";
    if (!missing.length) console.log(`registry-notices: ${kind} project: all ${owed.size} files that owe a notice have it after an install`);
    else {
      failed = true;
      console.error(`${output}registry-notices: ${kind} project: ${missing.length} of ${owed.size} installed files lost a notice\n${missing.map((p) => `  ${p}`).join("\n")}`);
    }
  }
  if (failed) process.exit(1);
}

/** Installs the files with the CLI in a bare project; the ones whose notice is not there afterwards. */
function install(owed, tsx) {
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
