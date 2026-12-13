import { notFound } from "next/navigation";
import { Example } from "@/content/examples.generated";
import { EXAMPLES } from "@/content/index.generated";
import { getPage, visiblePages } from "@/lib/docs";
import { PreviewFrame } from "./frame";

export const dynamicParams = false;

export const generateStaticParams = () => visiblePages().flatMap((p) => (EXAMPLES[p.slug] ?? []).map((e) => ({ slug: p.slug, n: String(e.n) })));

export default async function Preview({ params }: PageProps<"/preview/[slug]/[n]">) {
  const { slug, n } = await params;
  const entry = getPage(slug) && EXAMPLES[slug]?.find((e) => e.n === Number(n));
  if (!entry) notFound();
  return (
    <PreviewFrame flush={entry.flush}>
      <Example id={`${slug}/${entry.file}`} />
    </PreviewFrame>
  );
}
