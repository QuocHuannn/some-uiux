import { kitsJson } from "@/lib/kit-markdown";

// Written once at build time (a static file in the export).
export const dynamic = "force-static";

export const GET = () => Response.json(kitsJson());
