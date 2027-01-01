/** What an item brings into a project, from the registry: its files, the items it builds on, its packages. Server code only. */
import fs from "node:fs";
import path from "node:path";
import { PAGES } from "@/content/index.generated";
import registry from "../../registry.json";

interface RegistryItem {
  name: string;
  title?: string;
  files?: { path: string; target?: string }[];
  dependencies?: string[];
  registryDependencies?: string[];
}

export interface Brings {
  name: string;
  /** Where each file lands, and how long it is. */
  files: { dir: string; base: string; lines: number }[];
  /** The kit's items that come along; `slug` when one has a page. */
  items: { title: string; slug?: string }[];
  /** npm packages, without their version. */
  packages: string[];
}

const byName = new Map((registry.items as RegistryItem[]).map((i) => [i.name, i]));

const landing = (f: { path: string; target?: string }) => f.target ?? f.path.replace(/^registry\/[^/]+\/ui\//, "components/ui/").replace(/^registry\/[^/]+\//, "");

const sourceOf = (f: { path: string }) => fs.readFileSync(path.join(process.cwd(), f.path), "utf8");

/** Whether an item is a background other things can stand on: it draws in the kit's BackgroundFrame. */
export const isBackground = (name: string) => (byName.get(name)?.files ?? []).some((f) => /BackgroundFrame|data-su-bg/.test(sourceOf(f)));

export function brings(name: string): Brings | undefined {
  const item = byName.get(name);
  if (!item) return undefined;
  return {
    name,
    files: (item.files ?? []).map((f) => {
      const to = landing(f);
      return { dir: path.dirname(to), base: path.basename(to), lines: sourceOf(f).trimEnd().split("\n").length };
    }),
    items: (item.registryDependencies ?? []).map((dep) => {
      const of = dep.match(/\/r\/([^/]+)\.json$/)?.[1] ?? dep.replace(/^@some-uiux\//, "");
      return { title: PAGES[of]?.title ?? byName.get(of)?.title ?? of, ...(PAGES[of] ? { slug: of } : {}) };
    }),
    // "@scope/name@^1.2" without its range.
    packages: (item.dependencies ?? []).map((d) => d.replace(/(?<=.)@[^@/]*$/, "")),
  };
}
