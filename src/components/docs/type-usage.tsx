import fs from "node:fs";
import path from "node:path";
import { ProseTable } from "./prose-blocks";

/*
 * The Typography page's tables, counted from the component sources (registry/some-uiux) when the page renders,
 * so the numbers always match the code. Server only.
 */
const ROOT = path.join(process.cwd(), "registry", "some-uiux");

let cache: string | null = null;
function source(): string {
  if (cache !== null) return cache;
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.tsx?$/.test(e.name)) out.push(fs.readFileSync(p, "utf8"));
    }
  };
  walk(ROOT);
  return (cache = out.join("\n"));
}

/** Uses of each class matching `re` (one capture group: the class), as whole class tokens, most used first. */
function usage(re: RegExp): [string, number][] {
  const counts = new Map<string, number>();
  for (const m of source().matchAll(new RegExp(`(?<![\\w:/\\[-])(${re.source})(?![\\w\\[/-])`, "g"))) counts.set(m[1], (counts.get(m[1]) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
}

const SPECIMEN = "Agent finished in 4.2s";
const px = (cls: string) => Number(cls.match(/[\d.]+/)?.[0]);

/** Arbitrary pixel sizes (`text-[13px]`) used at least `min` and below `max` times, smallest first. */
export function TypeSizes({ min = 0, max = Infinity }: { min?: number; max?: number }) {
  const rows = usage(/text-\[[\d.]+px\]/)
    .filter(([, n]) => n >= min && n < max)
    .sort((a, b) => px(a[0]) - px(b[0]));
  return (
    <ProseTable label={min > 0 ? "Common text sizes" : "Rare text sizes"}>
      <thead>
        <tr><th>Class</th><th>Uses</th><th>Specimen</th></tr>
      </thead>
      <tbody>
        {rows.map(([cls, n]) => (
          <tr key={cls}>
            <td><code className="font-mono text-[12.5px]">{cls}</code></td>
            <td className="tabular-nums">{n}</td>
            <td className="max-w-[28rem] truncate leading-tight" style={{ fontSize: Math.min(px(cls), 40) }}>{SPECIMEN}</td>
          </tr>
        ))}
      </tbody>
    </ProseTable>
  );
}

const NAMED: Record<string, string> = { "text-xs": "12px / 16px", "text-sm": "14px / 20px", "text-base": "16px / 24px", "text-lg": "18px / 28px", "text-xl": "20px / 28px", "text-2xl": "24px / 32px", "text-3xl": "30px / 36px", "text-4xl": "36px / 40px", "text-5xl": "48px / 1" };

/** Tailwind's named sizes in use. */
export function TypeNamedSizes() {
  const rows = usage(/text-(?:xs|sm|base|lg|xl|[2-5]xl)/).sort((a, b) => Object.keys(NAMED).indexOf(a[0]) - Object.keys(NAMED).indexOf(b[0]));
  return (
    <ProseTable label="Named text sizes">
      <thead>
        <tr><th>Class</th><th>Size / line height</th><th>Uses</th></tr>
      </thead>
      <tbody>
        {rows.map(([cls, n]) => (
          <tr key={cls}><td><code className="font-mono text-[12.5px]">{cls}</code></td><td>{NAMED[cls]}</td><td className="tabular-nums">{n}</td></tr>
        ))}
      </tbody>
    </ProseTable>
  );
}

const WEIGHT: Record<string, number> = { "font-light": 300, "font-normal": 400, "font-medium": 500, "font-semibold": 600, "font-bold": 700 };

/** Font weights in use, with a specimen. */
export function TypeWeights() {
  const rows = usage(/font-(?:light|normal|medium|semibold|bold)/).sort((a, b) => WEIGHT[a[0]] - WEIGHT[b[0]]);
  return (
    <ProseTable label="Font weights">
      <thead>
        <tr><th>Class</th><th>Weight</th><th>Uses</th><th>Specimen</th></tr>
      </thead>
      <tbody>
        {rows.map(([cls, n]) => (
          <tr key={cls}>
            <td><code className="font-mono text-[12.5px]">{cls}</code></td>
            <td className="tabular-nums">{WEIGHT[cls]}</td>
            <td className="tabular-nums">{n}</td>
            <td className="text-[15px]" style={{ fontWeight: WEIGHT[cls] }}>{SPECIMEN}</td>
          </tr>
        ))}
      </tbody>
    </ProseTable>
  );
}

/** The `top` most used line-height or tracking classes. */
export function TypeSpacing({ kind, top = 8 }: { kind: "leading" | "tracking"; top?: number }) {
  const rows = usage(kind === "leading" ? /leading-(?:\[[^\]\s]+\]|[a-z0-9.]+)/ : /tracking-(?:\[[^\]\s]+\]|[a-z]+)/).slice(0, top);
  return (
    <ProseTable label={kind === "leading" ? "Line height classes" : "Tracking classes"}>
      <thead>
        <tr><th>Class</th><th>Uses</th></tr>
      </thead>
      <tbody>
        {rows.map(([cls, n]) => (
          <tr key={cls}><td><code className="font-mono text-[12.5px]">{cls}</code></td><td className="tabular-nums">{n}</td></tr>
        ))}
      </tbody>
    </ProseTable>
  );
}
