import { getPage } from "@/lib/docs";
import { agentPrompt, pageMarkdown } from "@/lib/page-markdown";
import { CopyPageMenu } from "./copy-page-menu";

/**
 * "Copy page" on a docs page: the page as Markdown and, for an item, a prompt for a coding agent, both built here on
 * the server (src/lib/page-markdown.ts), plus links that hand the page to an agent and its source.
 */
export async function CopyPage({ slug, sourceUrl }: { slug: string; sourceUrl?: string }) {
  const page = getPage(slug);
  const [markdown, prompt] = await Promise.all([pageMarkdown(slug), agentPrompt(slug)]);
  if (!page || !markdown) return null;
  return <CopyPageMenu slug={slug} title={page.title} markdown={markdown} prompt={prompt} sourceUrl={sourceUrl} />;
}
