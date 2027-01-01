import type { Metadata } from "next";
import { NextLink } from "@/components/docs/next-link";
import { landingData } from "@/components/landing/data";
import { CopyButton } from "@/components/landing/home/copy-button";
import { Faq } from "@/components/landing/home/faq";
import { Hero } from "@/components/landing/home/hero";
import { Kits } from "@/components/landing/home/kits";
import { More, Needs } from "@/components/landing/home/needs";
import { PreloadFirst } from "@/components/landing/home/preload-first";
import { Steps } from "@/components/landing/home/steps";
import { Icon } from "@/components/site/icons";
import { SiteFrame } from "@/components/site/site-frame";
import { START_HREF } from "@/lib/kit-paths";
import { SITE_LINE, SITE_NAME, SITE_TITLE, SITE_URL, SOCIAL_IMAGE } from "@/lib/site";
import "@/components/landing/home/home.css";

const PROMPT = `Build my site with some-uiux. Read ${SITE_URL}/llms.txt to pick a template that fits, and add it with the shadcn CLI. If this project has no components.json, set up shadcn/ui first. Then ask me for my copy, photos and colours.`;
const count = (n: number) => n.toLocaleString("en");

export function generateMetadata(): Metadata {
  const { counts } = landingData();
  const description = `${counts.total} React components, blocks and templates for landing pages, dashboards, stores, docs sites and AI apps. You or your agent add them with the shadcn CLI.`;
  return {
    title: { absolute: SITE_TITLE },
    description,
    alternates: { canonical: "/" },
    openGraph: { type: "website", siteName: SITE_NAME, url: "/", title: SITE_TITLE, description, images: [SOCIAL_IMAGE] },
    twitter: { card: "summary_large_image", title: SITE_TITLE, description, images: [SOCIAL_IMAGE.url] },
  };
}

/** The address of a section an older homepage had: links to it from outside land on the part that took over. */
const Old = ({ ids }: { ids: string[] }) => ids.map((id) => <span key={id} id={id} aria-hidden="true" className="home-old" />);

export default function Home() {
  const { counts, sites, skills, needs, more, kits, example } = landingData();
  const parts = counts.total - counts.templates;

  return (
    <SiteFrame mainClassName="overflow-x-clip">
      {sites[0] && <PreloadFirst slug={sites[0].slug} n={sites[0].n} />}
      <Hero sites={sites} templates={counts.templates}>
        <h1 className="home-title">
          <span>{SITE_LINE[0]} </span>
          <span>{SITE_LINE[1]}</span>
        </h1>
        <div>
          <p className="site-lead">
            {count(parts)} parts and {counts.templates} whole sites, made with Tailwind and shadcn/ui. Copy the code into your project, or let your coding agent do it.
          </p>
          <p className="home-do">
            <CopyButton fill text={PROMPT} label="Copy prompt" said="Prompt copied. Paste it to Claude Code, Cursor or any coding agent." />
            <NextLink href="/docs/gallery" className="site-btn">
              Browse the library
            </NextLink>
          </p>
          <p className="home-free">Free, MIT. This prompt and all commands need no account; a part’s own prompt and code need a free one.</p>
        </div>
      </Hero>

      <section id="library" aria-labelledby="library-h" className="home-sec">
        <Old ids={["wall", "index", "motion", "whats-new", "playground", "details"]} />
        <header>
          <h2 id="library-h">What do you need?</h2>
          <p className="site-lead">Open a group, or go straight to a part.</p>
        </header>
        <Needs needs={needs} />
        <More rows={more} />
      </section>

      {kits.length > 0 && (
        <section id="kits" aria-labelledby="kits-h" className="home-sec">
          <header>
            <h2 id="kits-h">Start from a style that already matches</h2>
            <p className="site-lead">A template is a whole site for one trade. A kit is a look for your own site: parts, colours and fonts that were picked to go together, shown here as a finished page.</p>
            <NextLink href={START_HREF} className="site-link">
              Compare all {kits.length}
              <Icon name="right" />
            </NextLink>
          </header>
          <Kits kits={kits} />
        </section>
      )}

      {example && (
        <section id="how" aria-labelledby="how-h" className="home-sec">
          <Old ids={["start", "theming"]} />
          <header>
            <h2 id="how-h">How it works</h2>
          </header>
          <Steps example={example} skills={skills} />
        </section>
      )}

      <section id="faq" aria-labelledby="faq-h" className="home-sec home-ask-first">
        <h2 id="faq-h">Before you install</h2>
        <Faq counts={counts} sites={sites} />
      </section>
    </SiteFrame>
  );
}
