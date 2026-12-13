import { notFound, redirect } from "next/navigation";
import { getPage, visiblePages } from "@/lib/docs";

export const dynamicParams = false;

export const generateStaticParams = () => visiblePages().map((p) => ({ slug: p.slug }));

/** Template pages live at /docs/<slug>; /templates/<slug> links forward there (an unknown slug stays a 404). */
export default async function TemplateRedirect({ params }: PageProps<"/templates/[slug]">) {
  const { slug } = await params;
  if (!getPage(slug)) notFound();
  redirect(`/docs/${slug}`);
}
