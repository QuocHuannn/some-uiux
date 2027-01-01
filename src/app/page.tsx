import type { Metadata } from "next";
import { NextLink } from "@/components/docs/next-link";
import { landingData } from "@/components/landing/data";
import { CategoryIndex } from "@/components/landing/home/category-index";
import { CopyPrompt } from "@/components/landing/home/copy-prompt";
import { Faq } from "@/components/landing/home/faq";
import { Hero } from "@/components/landing/home/hero";
import { HomeWall } from "@/components/landing/home/home-wall";
import { Kits } from "@/components/landing/home/kits";
import { Landed } from "@/components/landing/home/landed";
import { LooksStage } from "@/components/landing/home/looks-stage";
import { PreloadFirst } from "@/components/landing/home/preload-first";
import { Icon } from "@/components/site/icons";
import { SiteFrame } from "@/components/site/site-frame";
import { groundVars } from "@/components/site/thing";
import { THEME_PRESETS } from "@/components/ui/some-uiux/theme-customizer/theme-presets";
import { START_HREF } from "@/lib/kit-paths";
import { SITE_NAME, SITE_URL, SOCIAL_IMAGE } from "@/lib/site";
import "@/components/landing/home/home.css";

const TITLE = `${SITE_NAME}: your agent’s UI kit`;
const count = (n: number) => n.toLocaleString("en");

export function generateMetadata(): Metadata {
  const { counts } = landingData();
  const description = `${counts.total} React components, blocks and templates for landing pages, dashboards, stores, docs sites and AI apps. You or your agent add them with the shadcn CLI.`;
  return {
    title: { absolute: TITLE },
    description,
    alternates: { canonical: "/" },
    openGraph: { type: "website", siteName: SITE_NAME, url: "/", title: TITLE, description, images: [SOCIAL_IMAGE] },
    twitter: { card: "summary_large_image", title: TITLE, description, images: [SOCIAL_IMAGE.url] },
  };
}

/** The address of a section an older homepage had: links to it from outside land on the part that took over. */
const Old = ({ id }: { id: string }) => <span id={id} aria-hidden="true" className="home-old" />;

export default function Home() {
  const { counts, sites, skills, wall, sizes, index, kits, landed, release } = landingData();
  const parts = counts.total - counts.templates;

  return (
    <SiteFrame mainClassName="overflow-x-clip">
      {sites[0] && <PreloadFirst slug={sites[0].slug} n={sites[0].n} />}
      <Hero
        sites={sites}
        skills={skills}
        templates={counts.templates}
        lead={
          <p className="site-lead">
            {counts.templates} whole sites and apps, {count(parts)} parts. Your agent copies the code into your project, then asks for your words, photos and colours. Free, MIT.
          </p>
        }
      />

      <section id="wall" aria-labelledby="wall-h" className="home-sec">
        <Old id="motion" />
        <Old id="whats-new" />
        <header>
          <h2 id="wall-h" className="site-h2">
            Parts to pull, press and play with
          </h2>
          <div>
            <p className="site-lead">
              A zip to open, a picture to stitch, a bookshelf to browse. And the plain ones every site needs: {sizes.forms} for forms, {sizes.data} to show data, {sizes.overlays} overlays, {counts.ai} for AI apps.
            </p>
            {release && release.count > 0 && (
              <NextLink href="/docs/whats-new" className="site-link">
                {release.count} new in v{release.version}
                <Icon name="right" />
              </NextLink>
            )}
          </div>
        </header>
        <HomeWall things={wall} />
      </section>

      <section id="index" aria-labelledby="index-h" className="home-sec">
        <Old id="playground" />
        <Old id="details" />
        <header>
          <h2 id="index-h" className="site-h2">
            All of it, by name
          </h2>
          <p className="site-lead">Know what you need? Go straight to it.</p>
        </header>
        <CategoryIndex parts={index} />
      </section>

      {kits.length > 0 && (
        <section id="kits" aria-labelledby="kits-h" className="home-sec">
          <header>
            <h2 id="kits-h" className="site-h2">
              Start from a style that already matches
            </h2>
            <div>
              <p className="site-lead">A style kit is a finished page. Its parts, colours and fonts were picked together, then checked by eye in light and dark.</p>
              <NextLink href={START_HREF} className="site-link">
                Compare all {kits.length}
                <Icon name="right" />
              </NextLink>
            </div>
          </header>
          <Kits kits={kits} />
        </section>
      )}

      <section id="theming" aria-labelledby="theme-h" className="home-sec">
        <header>
          <h2 id="theme-h" className="site-h2">
            One page, {THEME_PRESETS.length} looks
          </h2>
          <p className="site-lead">Every item reads your shadcn/ui tokens, so a site changes its look in one file. Open a slice, use it, take its CSS.</p>
        </header>
        <LooksStage names={THEME_PRESETS.map((p) => p.name)} />
        <noscript>
          <p className="site-lead">
            The slices need JavaScript. <NextLink href="/docs/theming" className="underline">The theming guide</NextLink> shows the tokens they change.
          </p>
        </noscript>
      </section>

      {landed && (
        <section id="how" aria-labelledby="how-h" className="home-sec">
          <Landed data={landed} />
        </section>
      )}

      <section id="faq" aria-labelledby="faq-h" className="home-sec home-ask-first">
        <h2 id="faq-h" className="site-h2">
          Before you install
        </h2>
        <Faq counts={counts} sites={sites} />
      </section>

      <section id="start" aria-labelledby="start-h" className="home-end site-g" style={groundVars(wall[0]?.ground)}>
        <h2 id="start-h">
          Build the product,
          <br />
          not the UI kit
        </h2>
        <div>
          <CopyPrompt text={`Build my site with some-uiux. Read ${SITE_URL}/llms.txt to pick a template that fits, and add it with the shadcn CLI.`} />
          <p className="flex flex-wrap gap-2">
            <NextLink href="/docs/installation" className="site-btn">
              Get started
            </NextLink>
            <NextLink href="/docs/gallery" className="site-btn">
              Open the library
            </NextLink>
          </p>
        </div>
      </section>
    </SiteFrame>
  );
}
