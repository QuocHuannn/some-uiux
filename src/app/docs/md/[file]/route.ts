import { agentPrompt, markdownFiles, pageMarkdown } from "@/lib/page-markdown";

// Every listed page as /docs/md/<slug>.md and, for pages that install an item, its agent prompt as
// /docs/md/<slug>.prompt.md: static files in the export, nothing else is served.
export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = async () => (await markdownFiles()).map((file) => ({ file }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const prompt = file.endsWith(".prompt.md");
  const slug = file.slice(0, -(prompt ? ".prompt.md" : ".md").length);
  const text = prompt ? await agentPrompt(slug) : file.endsWith(".md") ? await pageMarkdown(slug) : undefined;
  if (text === undefined) return new Response("Not found", { status: 404 });
  return new Response(text, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
