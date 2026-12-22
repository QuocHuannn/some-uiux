/** What an install command brings in, read from registry.json at build time (server components only). */
import registry from "../../../registry.json";

interface RegistryItem {
  name: string;
  registryDependencies?: string[];
  files?: { path: string; target?: string }[];
}

let byName: Map<string, RegistryItem> | undefined;

/** The item with every kit item it depends on, and where all their files land in a project, as the CLI writes them. */
export function installedWith(name: string): { items: number; files: string[] } {
  byName ??= new Map((registry.items as RegistryItem[]).map((i) => [i.name, i]));
  const seen = new Set<string>();
  // Two items can bring the same file: it lands once.
  const files = new Set<string>();
  const walk = (n: string) => {
    const item = byName?.get(n);
    if (!item || seen.has(n)) return;
    seen.add(n);
    for (const dep of item.registryDependencies ?? []) walk(dep.replace(/^.*\//, "").replace(/\.json$/, ""));
    for (const f of item.files ?? []) if (f.target) files.add(f.target);
  };
  walk(name);
  return { items: seen.size, files: [...files] };
}
