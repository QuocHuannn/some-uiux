import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ItemPage } from "@/components/docs/item-page";
import { ProsePage } from "@/components/docs/prose-page";
import { loadProse } from "@/content/loaders.generated";
import { getPage, visiblePages } from "@/lib/docs";

export const dynamicParams = false;

export const generateStaticParams = () => visiblePages().map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: PageProps<"/docs/[slug]">): Promise<Metadata> {
  const page = getPage((await params).slug);
  return page ? { title: page.title, description: page.description } : {};
}

export default async function DocsPage({ params }: PageProps<"/docs/[slug]">) {
  const { slug } = await params;
  const page = getPage(slug);
  if (!page) notFound();
  const prose = loadProse[slug];
  if (prose) return <ProsePage page={page} Content={(await prose()).default} />;
  return <ItemPage slug={slug} />;
}
