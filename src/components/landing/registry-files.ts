/** What an install command brings in, read from registry.json at build time (server components only). */
import registry from "../../../registry.json";

interface RegistryItem {
  name: string;
  registryDependencies?: string[];
  files?: { path: string; target?: string }[];
}

let index: Map<string, RegistryItem> | undefined;
const byName = () => (index ??= new Map((registry.items as RegistryItem[]).map((i) => [i.name, i])));
/** "@some-uiux/button" or the address of its JSON, as its name. */
const nameOf = (dep: string) => dep.replace(/^.*\//, "").replace(/\.json$/, "");

/** The names of the items it is built with. */
export const dependenciesOf = (name: string): string[] => (byName().get(name)?.registryDependencies ?? []).map(nameOf);

/** The item with every kit item it depends on, and where all their files land in a project, as the CLI writes them. */
export function installedWith(name: string): { items: number; files: string[] } {
  const seen = new Set<string>();
  // Two items can bring the same file: it lands once.
  const files = new Set<string>();
  const walk = (n: string) => {
    const item = byName().get(n);
    if (!item || seen.has(n)) return;
    seen.add(n);
    for (const dep of item.registryDependencies ?? []) walk(nameOf(dep));
    for (const f of item.files ?? []) if (f.target) files.add(f.target);
  };
  walk(name);
  return { items: seen.size, files: [...files] };
}
