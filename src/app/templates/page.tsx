import type { Metadata } from "next";
import { TemplatesPage } from "@/components/templates/templates-page";
import { SITE_NAME, SOCIAL_IMAGE } from "@/lib/site";
import { templateGroups } from "@/lib/templates";

export function generateMetadata(): Metadata {
  const groups = templateGroups();
  const title = "Templates";
  const description = `${groups.reduce((n, g) => n + g.items.length, 0)} whole React sites and apps by what you are building: online stores, courses, landing pages, dashboards, CRMs and more. Free to copy into your project.`;
  return { title, description, alternates: { canonical: "/templates" }, openGraph: { type: "website", siteName: SITE_NAME, url: "/templates", title, description, images: [SOCIAL_IMAGE] } };
}

/** /templates: every template by the kind of site it is for. */
export default function Templates() {
  return <TemplatesPage />;
}
