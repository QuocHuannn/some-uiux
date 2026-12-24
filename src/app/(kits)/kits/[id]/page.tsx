import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KitPage } from "@/components/kits/kit-page";
import { kitPath, kitSocialPath } from "@/lib/kit-paths";
import { builtKits, getKit, isListed, isSigned, oneOf } from "@/lib/kits";
import { SITE_NAME, SOCIAL_IMAGE } from "@/lib/site";

export const dynamicParams = false;

/** A draft with pages has its page too, for whoever checks it: not linked from anywhere, not indexed, nothing to install. */
export const generateStaticParams = () => builtKits().map((k) => ({ id: k.id }));

export async function generateMetadata({ params }: PageProps<"/kits/[id]">): Promise<Metadata> {
  const kit = getKit((await params).id);
  if (!kit) return {};
  const title = `${kit.name}, a style kit for ${oneOf(kit.siteType)}`;
  const url = kitPath(kit.id);
  // The kit's own picture, whatever the link's query says: a static export has one per page.
  const images = isSigned(kit) ? [{ url: kitSocialPath(kit.id), width: 1200, height: 630, alt: kit.name }] : [SOCIAL_IMAGE];
  return {
    title,
    description: kit.tagline,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: SITE_NAME, url, title, description: kit.tagline, images },
    twitter: { card: "summary_large_image", images: images.map((i) => i.url) },
    ...(isListed(kit) ? {} : { robots: { index: false } }),
  };
}

export default async function Kit({ params }: PageProps<"/kits/[id]">) {
  const kit = getKit((await params).id);
  if (!kit) notFound();
  return <KitPage kit={kit} />;
}
