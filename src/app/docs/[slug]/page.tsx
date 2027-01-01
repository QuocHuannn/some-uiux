import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ItemPage } from "@/components/docs/item-page";
import { ProsePage } from "@/components/docs/prose-page";
import { loadProse } from "@/content/loaders.generated";
import { getPage, visibleNav, visiblePages } from "@/lib/docs";
import { SITE_NAME, SOCIAL_IMAGE } from "@/lib/site";

export const dynamicParams = false;

/** A category asked for without "group/": /docs/forms. An item of the same name comes first. */
const category = (slug: string) => (getPage(slug) ? undefined : visibleNav().flatMap((s) => s.categories).find((c) => c.id === slug));

export const generateStaticParams = () => [
  ...visiblePages(),
  ...visibleNav().flatMap((s) => s.categories.map((c) => ({ slug: c.id }))).filter((c) => category(c.slug)),
].map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: PageProps<"/docs/[slug]">): Promise<Metadata> {
  const page = getPage((await params).slug);
  if (!page) {
    const to = category((await params).slug);
    return to ? { title: to.label, alternates: { canonical: to.href }, robots: { index: false } } : {};
  }
  const { title, description } = page;
  // openGraph replaces the layout's whole object, so it carries the site name and picture again.
  return { title, description, alternates: { canonical: `/docs/${page.slug}` }, openGraph: { type: "article", siteName: SITE_NAME, url: `/docs/${page.slug}`, title, description, images: [SOCIAL_IMAGE] } };
}

export default async function DocsPage({ params }: PageProps<"/docs/[slug]">) {
  const { slug } = await params;
  const page = getPage(slug);
  if (!page) {
    const to = category(slug);
    if (to) redirect(to.href);
    notFound();
  }
  const prose = loadProse[slug];
  if (prose) return <ProsePage page={page} Content={(await prose()).default} />;
  return <ItemPage slug={slug} />;
}
