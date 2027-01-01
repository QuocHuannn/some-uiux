import { libraryData } from "@/components/docs/library/library-data";

// Written once at build time (a static file in the export): the library fetches it when somebody filters, searches, reads
// the list of names or tries a theme. Nobody else downloads it.
export const dynamic = "force-static";

export const GET = () => Response.json(libraryData());
