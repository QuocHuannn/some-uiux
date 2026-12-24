import type { Metadata } from "next";
import { StartPage } from "@/components/kits/start-page";
import { START_HREF } from "@/lib/kit-paths";
import { KITS_LIVE } from "@/lib/kits";
import { SITE_NAME, SOCIAL_IMAGE } from "@/lib/site";

const title = "Style kits";
const description = "Finished pages for landing pages, AI products, dashboards and developer tools, with items, colours and fonts that go together. Checked by eye, installed with one command, free.";

/** Shared with /kits, which is the same page: a static export cannot redirect. */
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: START_HREF },
  openGraph: { type: "website", siteName: SITE_NAME, url: START_HREF, title, description, images: [SOCIAL_IMAGE] },
  ...(KITS_LIVE ? {} : { robots: { index: false } }),
};

export default function Start() {
  return <StartPage />;
}
