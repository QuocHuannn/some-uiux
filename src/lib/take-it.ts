/** What the "take it" card of an item says, from the registry. Server code only. */
import fs from "node:fs";
import path from "node:path";
import { EXAMPLES, PAGES } from "@/content/index.generated";
import { loadMeta } from "@/content/loaders.generated";
import { exampleItem } from "@/lib/example-item";
import { agentPrompt } from "@/lib/page-markdown";
import registry from "../../registry.json";

/** One registry item to take. */
export interface TakeItPart {
  /** The registry item. */
  name: string;
  title: string;
  /** How the prompt begins; the whole of it is a file of its own, fetched when it is copied. */
  prompt: string;
  /** The files that land in the repo: name and size in KB. */
  files: [name: string, kb: string][];
}

/** The page's main item, and by example number the other ones its examples need. */
export interface TakeItData extends TakeItPart {
  slug: string;
  examples: Record<number, TakeItPart>;
}

interface RegistryItem {
  name: string;
  title?: string;
  files?: { path: string }[];
}
let byName: Map<string, RegistryItem> | undefined;

/** Undefined for a page that installs nothing. */
export async function takeIt(slug: string): Promise<TakeItData | undefined> {
  const meta = (await loadMeta[slug]?.())?.default;
  const name = meta?.registry[0];
  const prompt = name && (await agentPrompt(slug));
  if (!name || !prompt) return undefined;
  byName ??= new Map((registry.items as RegistryItem[]).map((i) => [i.name, i]));
  const part = (of: string, title: string, text: string): TakeItPart => ({
    name: of,
    title,
    prompt: text.replace(/\s+/g, " ").slice(0, 300),
    files: (byName!.get(of)?.files ?? []).map((f) => [path.basename(f.path), (fs.statSync(path.join(process.cwd(), f.path)).size / 1024).toFixed(1)]),
  });
  const examples: Record<number, TakeItPart> = {};
  for (const { n } of EXAMPLES[slug] ?? []) {
    const other = exampleItem(meta, n);
    const text = other && (await agentPrompt(slug, n));
    if (text) examples[n] = part(other, byName.get(other)?.title ?? other, text);
  }
  return { slug, examples, ...part(name, PAGES[slug].title, prompt) };
}
