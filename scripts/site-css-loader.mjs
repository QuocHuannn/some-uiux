/**
 * The classes the site's own pages need, found by following imports.
 *
 * Turbopack runs this on src/app/tailwind-site.css, before Tailwind (next.config.ts). It starts at every file under src/, follows imports
 * into registry/ and content/ (static, dynamic, MDX) and tells Tailwind to read the files it reaches, one `@source` line each,
 * and not the other thousand items. Nothing is written to disk and nobody keeps a list: a page that starts
 * importing an item has its classes in the same build, and in `next dev` on the next save.
 *
 * Left out as starting points: a folder of src/app whose layout loads tailwind-full.css (the preview and kit frames).
 */
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const FULL = "tailwind-full.css";
const TAILWIND = '@import "tailwindcss";';
const CODE = /\.(tsx?|mts|mjs|jsx?|mdx)$/;
/** Lists written by `pnpm gen`: followed for their imports, never read for classes (Tailwind skips them in the full sheet too: not in git). */
const GENERATED = /\.generated\.tsx?$/;

/** What a file imports at run time; `open` is an import() whose address is not a plain string. */
function importsOf(file) {
  let text = fs.readFileSync(file, "utf8");
  // In MDX only the code outside fences is real. What is left is not TypeScript, so keep the import lines alone.
  if (file.endsWith(".mdx")) text = (text.replace(/^(```+|~~~+)[\s\S]*?^\1/gm, "").match(/^(import|export)\s[^;]*?from\s*["'][^"']+["']|^import\s*["'][^"']+["']/gm) ?? []).join(";\n");
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, /x$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const found = { specs: [], open: false };
  const allTypes = (named) => named?.elements?.length > 0 && named.elements.every((e) => e.isTypeOnly);
  const visit = (node) => {
    if (ts.isImportDeclaration(node)) {
      const clause = node.importClause;
      if (!(clause && (clause.isTypeOnly || (!clause.name && allTypes(clause.namedBindings))))) found.specs.push(node.moduleSpecifier.text);
    } else if (ts.isExportDeclaration(node)) {
      if (node.moduleSpecifier && !node.isTypeOnly && !allTypes(node.exportClause)) found.specs.push(node.moduleSpecifier.text);
    } else {
      if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || node.expression.text === "require")) {
        if (node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])) found.specs.push(node.arguments[0].text);
        else if (node.expression.kind === ts.SyntaxKind.ImportKeyword) found.open = true;
      }
      ts.forEachChild(node, visit);
    }
  };
  ts.forEachChild(source, visit);
  return found;
}

const cache = new Map();
function read(file) {
  const { mtimeMs } = fs.statSync(file);
  const hit = cache.get(file);
  if (hit?.mtimeMs === mtimeMs) return hit;
  const entry = { mtimeMs, ...(CODE.test(file) ? importsOf(file) : { specs: [], open: false }) };
  cache.set(file, entry);
  return entry;
}

const isFile = (file) => fs.statSync(file, { throwIfNoEntry: false })?.isFile();
const ENDS = ["", ".ts", ".tsx", ".mts", ".mjs", ".js", ".jsx", ".mdx", ".json", "/index.ts", "/index.tsx"];

/**
 * Every file of the repository the site's pages can run, with the files under src/ they start from. An import that leads
 * nowhere stops a build. `editing`: in `next dev` it is passed over, because a file is often written just after its import;
 * the page that imports it says so itself.
 */
export function siteFiles(root, { editing = false } = {}) {
  const { paths } = ts.parseConfigFileTextToJson("tsconfig.json", fs.readFileSync(path.join(root, "tsconfig.json"), "utf8")).config.compilerOptions;
  // The longest prefix first, as TypeScript picks them.
  const aliases = Object.entries(paths).map(([from, to]) => [from.replace(/\*$/, ""), to.map((t) => path.join(root, t.replace(/\*$/, "")))]).sort((a, b) => b[0].length - a[0].length);
  const resolve = (spec, from) => {
    const alias = aliases.find(([prefix]) => spec.startsWith(prefix));
    const bases = spec.startsWith(".") ? [path.resolve(path.dirname(from), spec)] : (alias?.[1].map((dir) => path.join(dir, spec.slice(alias[0].length))) ?? []);
    if (!bases.length) return; // a package
    for (const base of bases) for (const end of ENDS) if (isFile(base + end)) return base + end;
    if (!editing && !from.endsWith(".mdx")) throw new Error(`site css: ${path.relative(root, from)} imports "${spec}", which is not there. Run \`pnpm gen\`?`);
  };

  const src = path.join(root, "src");
  const all = fs.readdirSync(src, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name));
  const frames = all.filter((f) => path.basename(f) === "layout.tsx" && read(f).specs.some((s) => path.basename(s) === FULL)).map((f) => path.dirname(f) + path.sep);
  const files = new Set(all.filter((f) => CODE.test(f) && !frames.some((dir) => f.startsWith(dir))));
  for (const file of files) {
    const { specs, open } = read(file);
    if (open) throw new Error(`site css: ${path.relative(root, file)} has an import() with a computed address, so the classes behind it cannot be found. Write the addresses out (see content/loaders.generated.ts).`);
    for (const spec of specs) {
      const target = resolve(spec, file);
      if (target) files.add(target);
    }
  }
  return { src, files: [...files] };
}

export default function siteCssLoader(css) {
  if (!css.includes(TAILWIND)) throw new Error(`site css: ${this.resourcePath} no longer has the line ${TAILWIND}`);
  // Before anything can fail, so that the next save under src/ tries again.
  this.addContextDependency(path.join(process.cwd(), "src"));
  const { src, files } = siteFiles(process.cwd(), { editing: process.env.NODE_ENV === "development" });
  for (const file of files) this.addDependency(file);
  const here = path.dirname(this.resourcePath);
  const line = (file) => `@source "${path.relative(here, file).replaceAll(path.sep, "/")}";`;
  // src/ as a folder (route folders have [brackets], which a file path in @source reads as a pattern), the rest by name.
  return [css.replace(TAILWIND, '@import "tailwindcss" source(none);'), line(src), ...files.filter((f) => !f.startsWith(src + path.sep) && !GENERATED.test(f)).sort().map(line)].join("\n");
}
