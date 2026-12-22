import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ItemPage } from "@/components/docs/item-page";
import { ProsePage } from "@/components/docs/prose-page";
import { loadProse } from "@/content/loaders.generated";
import { getPage, visiblePages } from "@/lib/docs";
import { SITE_NAME, SOCIAL_IMAGE } from "@/lib/site";

export const dynamicParams = false;

export const generateStaticParams = () => visiblePages().map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: PageProps<"/docs/[slug]">): Promise<Metadata> {
  const page = getPage((await params).slug);
  if (!page) return {};
  const { title, description } = page;
  // openGraph replaces the layout's whole object, so it carries the site name and picture again.
  return { title, description, alternates: { canonical: `/docs/${page.slug}` }, openGraph: { type: "article", siteName: SITE_NAME, url: `/docs/${page.slug}`, title, description, images: [SOCIAL_IMAGE] } };
}

export default async function DocsPage({ params }: PageProps<"/docs/[slug]">) {
  const { slug } = await params;
  const page = getPage(slug);
  if (!page) notFound();
  const prose = loadProse[slug];
  if (prose) return <ProsePage page={page} Content={(await prose()).default} />;
  return <ItemPage slug={slug} />;
}
