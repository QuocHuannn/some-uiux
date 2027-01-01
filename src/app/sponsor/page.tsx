import type { Metadata } from "next";
import { Heart, Star } from "lucide-react";
import type { ReactNode } from "react";
import { NextLink } from "@/components/docs/next-link";
import { HeadGround } from "@/components/site/head-ground";
import { Icon } from "@/components/site/icons";
import { groundVars, nameVars, type Ground } from "@/components/site/thing";
import { nameFit } from "@/lib/grounds";
import { REPO_URL } from "@/lib/site";
import "@/components/docs/docs.css";

export const metadata: Metadata = {
  title: "Sponsor",
  description: "some-uiux is free and MIT-licensed. If it saves you time, you can buy me a coffee through GitHub Sponsors or MoMo, or star the repo for free.",
  alternates: { canonical: "/sponsor" },
};

const SPONSORS_URL = "https://github.com/sponsors/QuocHuannn";
/** public/sponsor/momo-qr.webp, the MoMo / VietQR card at its file size. */
const QR = { src: "/sponsor/momo-qr.webp", w: 880, h: 962 };
/** The card is pink; it stands on its second colour, the blue of the cat and the dog, as a thing with two colours does. */
const GROUND: Ground = { l: [255, 0.85, "o"], d: [255, 0.85, "o"] };
const TITLE = "Keep the kit growing";

const FUNDS = [
  { name: "Maintenance", text: "Keeping every item working as React, Tailwind CSS and the shadcn CLI move on, and fixing the bugs you report." },
  { name: "New things", text: "More components, blocks, flows and templates, each with light and dark, a phone layout, reduced motion and keyboard support." },
  { name: "Hosting", text: "This site, the live previews and the registry the CLI installs from, kept online and fast." },
];

const FREE_HELP = [
  { name: "Star the repo", text: "Stars help other people find the kit. It takes one click and costs nothing.", href: REPO_URL, label: "Star on GitHub" },
  { name: "Report what breaks", text: "A clear bug report or a request for a missing component shapes what gets built next.", href: `${REPO_URL}/issues/new/choose`, label: "Open an issue" },
  { name: "Contribute", text: "Fix a bug, improve a page or add an item. The contributing guide shows how the repo is laid out.", href: `${REPO_URL}/blob/main/CONTRIBUTING.md`, label: "Read the guide" },
];

/** A link that leaves the site in a new tab, and says so to screen readers. */
function External({ href, className, fill, children }: { href: string; className?: string; fill?: boolean; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} data-fill={fill ? "" : undefined}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** /sponsor: why the kit asks for support, the two ways to give (GitHub Sponsors, MoMo / VietQR) and the free ways to help. */
export default function SponsorPage() {
  return (
    <>
      <section aria-labelledby="sponsor-title" className="site-band site-g" style={groundVars(GROUND)}>
        <HeadGround ground={GROUND} />
        <div className="flex min-w-0 flex-col justify-between gap-10">
          <div>
            <div className="site-fit">
              <h1 id="sponsor-title" className="site-name" style={nameVars(nameFit(TITLE))}>
                {TITLE}
              </h1>
            </div>
            <p className="site-page-lead mt-5">
              some-uiux is free and open source: every component, block, template and flow, under the MIT licence, with no paid tier. If it saves you time, you can buy me a coffee. It pays for the hours that go into keeping it working and making it bigger.
            </p>
          </div>
          <div>
            <div className="flex flex-wrap gap-2">
              <External href={SPONSORS_URL} className="site-btn" fill>
                <Heart aria-hidden="true" className="site-ic" />
                Sponsor on GitHub
              </External>
              <External href={REPO_URL} className="site-btn">
                <Star aria-hidden="true" className="site-ic" />
                Star the repo
              </External>
            </div>
            <p className="mt-5 max-w-[60ch] text-[1rem] leading-[1.55] text-pretty text-(--site-soft)">
              GitHub Sponsors takes cards worldwide, monthly or once. In Vietnam, scan the MoMo code with MoMo or any banking app that reads VietQR. Sponsoring buys no extra features or priority: the kit stays the same for everyone.
            </p>
          </div>
        </div>

        {/* Wide enough on a 1x desktop screen for a phone camera to read the code (about 150px), with the full-size file a click away. */}
        <figure className="mx-auto w-full max-w-[380px] min-w-0 min-[1020px]:mr-0 min-[1020px]:max-w-[500px]">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export: a sized WebP, kept sharp for scanning */}
          <img
            src={QR.src}
            alt="MoMo payment QR code for Truong Quoc Huan, accepted by VietQR and Napas 247 banking apps"
            width={QR.w}
            height={QR.h}
            fetchPriority="high"
            className="block h-auto w-full rounded-[12px]"
          />
          <figcaption className="pt-3 text-(--site-soft)">
            MoMo / VietQR, to <b className="font-[620] text-(--site-ink)">Truong Quoc Huan</b>. Any amount is a coffee, and very welcome.{" "}
            <External href={QR.src} className="site-text-link whitespace-nowrap text-(--site-ink)">
              Open full size
            </External>
          </figcaption>
        </figure>
      </section>

      <div className="site-pairs">
        <section aria-labelledby="funds-title">
          <div>
            <h2 id="funds-title" className="site-h2">
              Where it goes
            </h2>
            <p className="site-lead mt-3 max-w-[36ch]">Time, mostly. One person builds and maintains the kit, on evenings and weekends.</p>
          </div>
          <ul>
            {FUNDS.map((f) => (
              <li key={f.name}>
                <h3>{f.name}</h3>
                <p>{f.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="free-title">
          <div>
            <h2 id="free-title" className="site-h2">
              No money needed
            </h2>
            <p className="site-lead mt-3 max-w-[40ch]">
              A star, an issue or a pull request helps as much as a coffee. Or just use the kit: take what you need from the{" "}
              <NextLink href="/docs/gallery" className="site-text-link text-(--site-ink)">
                library
              </NextLink>{" "}
              with the{" "}
              <NextLink href="/docs/installation" className="site-text-link text-(--site-ink)">
                shadcn CLI
              </NextLink>
              .
            </p>
          </div>
          <ul>
            {FREE_HELP.map((h) => (
              <li key={h.name}>
                <h3>{h.name}</h3>
                <p>{h.text}</p>
                <External href={h.href} className="site-btn">
                  {h.label}
                  <Icon name="out" />
                </External>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
