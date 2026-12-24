import { kitFile, kitFiles } from "@/lib/kit-markdown";

// The signed kits as Markdown (<id>.md) and as agent prompts (<id>.prompt.md), and all of them in kits.md: static
// files in the export, nothing else is served.
export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = () => kitFiles().map((file) => ({ file }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const text = kitFile((await params).file);
  if (text === undefined) return new Response("Not found", { status: 404 });
  return new Response(text, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
