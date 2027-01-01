/** What the "take it" card of an item says, from the registry. Server code only. */
import fs from "node:fs";
import path from "node:path";
import { PAGES } from "@/content/index.generated";
import { loadMeta } from "@/content/loaders.generated";
import { agentPrompt } from "@/lib/page-markdown";
import registry from "../../registry.json";

export interface TakeItData {
  slug: string;
  title: string;
  /** The registry item the page installs. */
  name: string;
  /** How the prompt begins; the whole of it is a file of its own, fetched when it is copied. */
  prompt: string;
  /** The files that land in the repo: name and size in KB. */
  files: [name: string, kb: string][];
}

interface RegistryItem {
  name: string;
  files?: { path: string }[];
}
let byName: Map<string, RegistryItem> | undefined;

/** Undefined for a page that installs nothing. */
export async function takeIt(slug: string): Promise<TakeItData | undefined> {
  const name = (await loadMeta[slug]?.())?.default.registry[0];
  const prompt = name && (await agentPrompt(slug));
  if (!name || !prompt) return undefined;
  byName ??= new Map((registry.items as RegistryItem[]).map((i) => [i.name, i]));
  return {
    slug,
    title: PAGES[slug].title,
    name,
    prompt: prompt.replace(/\s+/g, " ").slice(0, 300),
    files: (byName.get(name)?.files ?? []).map((f) => [path.basename(f.path), (fs.statSync(path.join(process.cwd(), f.path)).size / 1024).toFixed(1)]),
  };
}
