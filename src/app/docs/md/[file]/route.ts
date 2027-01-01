import { agentPrompt, markdownFiles, pageMarkdown } from "@/lib/page-markdown";

// Every listed page as /docs/md/<slug>.md and, for pages that install an item, its agent prompt as
// /docs/md/<slug>.prompt.md (<slug>.<n>.prompt.md for an example that needs another item of the page): static files in the
// export, nothing else is served.
export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = async () => (await markdownFiles()).map((file) => ({ file }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const [, slug, n, prompt] = file.match(/^([^.]+)(?:\.(\d+))?(\.prompt)?\.md$/) ?? [];
  const text = prompt ? await agentPrompt(slug, n === undefined ? undefined : Number(n)) : slug && n === undefined ? await pageMarkdown(slug) : undefined;
  if (text === undefined) return new Response("Not found", { status: 404 });
  return new Response(text, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
