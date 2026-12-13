import { llmsTxt } from "@/lib/page-markdown";

// Written once at build time (a static file in the export): every page this build lists, for AI agents.
export const dynamic = "force-static";

export function GET() {
  return new Response(llmsTxt(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
