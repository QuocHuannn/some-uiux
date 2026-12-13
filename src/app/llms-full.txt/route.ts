import { llmsFullTxt } from "@/lib/page-markdown";

// Written once at build time (a static file in the export): the docs pages whole and every item in short form.
export const dynamic = "force-static";

export async function GET() {
  return new Response(await llmsFullTxt(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
