import { buildSearchIndex } from "@/components/site/site-data";

// Written once at build time (a static file in the export): the search fetches it when it first opens.
export const dynamic = "force-static";

export async function GET() {
  return Response.json(await buildSearchIndex());
}
