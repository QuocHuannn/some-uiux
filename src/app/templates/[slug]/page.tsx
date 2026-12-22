import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { TemplatesPage } from "@/components/templates/templates-page";
import { getPage, visiblePages } from "@/lib/docs";
import { SITE_NAME, SOCIAL_IMAGE } from "@/lib/site";
import { kindHref, templateGroups } from "@/lib/templates";

export const dynamicParams = false;

export const generateStaticParams = () => [...templateGroups().map((g) => ({ slug: g.id })), ...visiblePages().map((p) => ({ slug: p.slug }))];

const kind = (slug: string) => templateGroups().find((g) => g.id === slug);

export async function generateMetadata({ params }: PageProps<"/templates/[slug]">): Promise<Metadata> {
  const g = kind((await params).slug);
  if (!g) return {};
  const { title } = g;
  const description = `${g.blurb} ${g.items.length} free React ${g.items.length === 1 ? "template" : "templates"} to copy into your project.`;
  return { title, description, alternates: { canonical: kindHref(g.id) }, openGraph: { type: "website", siteName: SITE_NAME, url: kindHref(g.id), title, description, images: [SOCIAL_IMAGE] } };
}

/**
 * /templates/<kind>: the templates for one kind of site. Any page's slug forwards to its page at /docs/<slug>, where
 * templates live (an unknown slug stays a 404).
 */
export default async function TemplateKindPage({ params }: PageProps<"/templates/[slug]">) {
  const { slug } = await params;
  if (kind(slug)) return <TemplatesPage kind={slug} />;
  if (!getPage(slug)) notFound();
  redirect(`/docs/${slug}`);
}
