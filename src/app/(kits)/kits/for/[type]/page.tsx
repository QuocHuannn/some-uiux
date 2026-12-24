import type { Metadata } from "next";
import { StartPage } from "@/components/kits/start-page";
import { kitTypePath } from "@/lib/kit-paths";
import { builtKits, isListed, oneOf, SITE_TYPES } from "@/lib/kits";
import type { SiteType } from "@/content/kits";
import { SITE_NAME, SOCIAL_IMAGE } from "@/lib/site";

export const dynamicParams = false;

export const generateStaticParams = () => [...new Set(builtKits().map((k) => k.siteType))].map((type) => ({ type }));

export async function generateMetadata({ params }: PageProps<"/kits/for/[type]">): Promise<Metadata> {
  const type = (await params).type as SiteType;
  const { title } = SITE_TYPES[type];
  const description = `Style kits for ${oneOf(type)}: finished pages with items, colours and fonts that go together, checked by eye and installed with one command.`;
  const url = kitTypePath(type);
  const listed = builtKits().some((k) => k.siteType === type && isListed(k));
  return { title, description, alternates: { canonical: url }, openGraph: { type: "website", siteName: SITE_NAME, url, title, description, images: [SOCIAL_IMAGE] }, ...(listed ? {} : { robots: { index: false } }) };
}

/** /kits/for/<type>: the kits for one kind of site. */
export default async function KitsFor({ params }: PageProps<"/kits/for/[type]">) {
  return <StartPage type={(await params).type as SiteType} />;
}
