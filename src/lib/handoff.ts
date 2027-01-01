/**
 * Handing a page to an AI agent: the addresses and short texts that the Copy page menu, the ⌘K search and the
 * Markdown routes share. Client-safe (no content index here); the page Markdown itself is built on the server in
 * page-markdown.ts.
 */
import { SITE_URL } from "./site";

/** The page as Markdown, a static file in the export (src/app/docs/md/[file]/route.ts). */
export const markdownPath = (slug: string) => `/docs/md/${slug}.md`;
/** The agent prompt for an item page, a static file beside its Markdown. `n`: for an example that needs another item (example-item.ts). */
export const promptPath = (slug: string, n?: number) => `/docs/md/${slug}${n === undefined ? "" : `.${n}`}.prompt.md`;

/** The shadcn command that installs a registry item from its public JSON. */
export const installCommand = (name: string) => `npx shadcn@latest add ${SITE_URL}/r/${name}.json`;

/** What "Open in Claude / ChatGPT" prefills: read the page's Markdown, then help with it. */
export function chatMessage(title: string, slug: string, item: boolean): string {
  const url = `${SITE_URL}${markdownPath(slug)}`;
  return item
    ? `Read ${url} and help me add the ${title} component from some-uiux (a React, Tailwind and shadcn/ui kit) to my project.`
    : `Read ${url} (the "${title}" page of the some-uiux docs, a React, Tailwind and shadcn/ui kit) and answer my questions about it.`;
}

/** Chat apps that open with a message already typed in. */
export const chatLinks = (message: string) => ({
  claude: `https://claude.ai/new?q=${encodeURIComponent(message)}`,
  chatgpt: `https://chatgpt.com/?q=${encodeURIComponent(message)}`,
});

/**
 * Connect a coding agent to the registry through the shadcn MCP server, as /docs/ai-and-mcp explains: the registry
 * in components.json, then the server for the client.
 */
export const MCP_SETUP = `Add the some-uiux registry to components.json:

{
  "registries": {
    "@some-uiux": "${SITE_URL}/r/{name}.json"
  }
}

Then set up the shadcn MCP server for your client (--client also takes cursor, vscode, codex and opencode):

npx shadcn@latest mcp init --client claude

Docs: ${SITE_URL}/docs/ai-and-mcp`;

/**
 * Copy text that may still be loading (a fetched prompt). Safari only lets a page write to the clipboard inside the
 * key press or click that asked for it, so the write starts now with the text as a pending ClipboardItem; browsers
 * without that wait for the text and write it plainly.
 */
export async function copyPending(text: Promise<string>, write: (text: string) => Promise<void>): Promise<void> {
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": text.then((t) => new Blob([t], { type: "text/plain" })) })]);
      return;
    } catch {
      /* not allowed with a pending item (or not focused): fall back to a plain write once the text is here */
    }
  }
  await write(await text);
}

/** What several picked items need to be handed over together. */
export interface PickedItem {
  slug: string;
  title: string;
  /** The registry item its page installs. */
  install: string;
  /** "component", "block", "template" or "flow". */
  kind: string;
}

/** One shadcn command for several items. */
export const installAllCommand = (names: string[]) => `npx shadcn@latest add ${names.map((n) => `${SITE_URL}/r/${n}.json`).join(" ")}`;

/** One prompt for several items: install them together, then read how each is used. */
export function picksPrompt(items: PickedItem[]): string {
  const names = items.map((i) => i.title);
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
  return `Add ${list} from some-uiux (a React, Tailwind and shadcn/ui kit) to this project.

1. Install ${items.length > 1 ? "them" : "it"} with the shadcn CLI from the project root. It needs shadcn/ui set up (a components.json); set that up first if it is missing:

\`\`\`bash
${installAllCommand(items.map((i) => i.install))}
\`\`\`

2. Read how each one is used, with an example, its props and its accessibility notes:

${items.map((i) => `- ${i.title} (${i.kind}): ${SITE_URL}${markdownPath(i.slug)}`).join("\n")}

3. Use ${items.length > 1 ? "them" : "it"} in my pages and replace the demo data with mine. Ask me when it is not clear where something goes.

Keep the installed source as it is unless I ask; style it through my shadcn/ui theme tokens.`;
}
