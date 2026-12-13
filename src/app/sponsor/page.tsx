import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, Boxes, Bug, Coffee, GitPullRequest, Heart, Server, Star, Wrench } from "lucide-react";
import { BEZEL_INNER, BEZEL_OUTER, CONTAINER, FOCUS, TEXT_LINK } from "@/components/landing/section";
import { GithubIcon } from "@/components/site/brand";
import { REPO_URL } from "@/lib/site";
import { cn } from "@/lib/some-uiux/utils";

export const metadata: Metadata = {
  title: "Sponsor",
  description: "some-uiux is free and MIT-licensed. If it saves you time, you can buy me a coffee through GitHub Sponsors or MoMo, or star the repo for free.",
  alternates: { canonical: "/sponsor" },
};

const SPONSORS_URL = "https://github.com/sponsors/QuocHuannn";
/** public/sponsor/momo-qr.webp, the MoMo / VietQR card at its file size. */
const QR = { src: "/sponsor/momo-qr.webp", w: 880, h: 962 };

const EYEBROW = "font-mono text-[11px] tracking-[0.1em] text-muted-foreground uppercase";
const H2 = "text-[clamp(1.9rem,4vw,3rem)] leading-none font-semibold tracking-[-0.035em]";
const BUTTON = cn("inline-flex h-10 items-center gap-2 rounded-[10px] px-4 text-[14px] font-medium transition-[background-color,color] duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-11", FOCUS);
const ICON = "size-4 shrink-0";

const FUNDS = [
  { icon: Wrench, name: "Maintenance", text: "Keeping every item working as React, Tailwind CSS and the shadcn CLI move on, and fixing the bugs you report." },
  { icon: Boxes, name: "New components", text: "More blocks, flows and templates for AI products, each with light and dark, a phone layout, reduced motion and keyboard support." },
  { icon: Server, name: "Hosting", text: "The docs site, the live previews and the registry the CLI installs from, kept online and fast." },
];

const FREE_HELP = [
  { icon: Star, name: "Star the repo", text: "Stars help other people find the kit. It takes one click and costs nothing.", href: REPO_URL, label: "Star on GitHub" },
  { icon: Bug, name: "Report what breaks", text: "A clear bug report or a request for a missing component shapes what gets built next.", href: `${REPO_URL}/issues/new/choose`, label: "Open an issue" },
  { icon: GitPullRequest, name: "Contribute", text: "Fix a bug, improve a page or add an item. The contributing guide shows how the repo is laid out.", href: `${REPO_URL}/blob/main/CONTRIBUTING.md`, label: "Read the guide" },
];

/** A link that leaves the site in a new tab, and says so to screen readers. */
function External({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** /sponsor: why the kit asks for support, the two ways to give (GitHub Sponsors, MoMo / VietQR) and the free ways to help. */
export default function SponsorPage() {
  return (
    <>
      <section aria-labelledby="sponsor-title" className="relative isolate border-b">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(60%_55%_at_18%_20%,rgb(124_108_255/0.14),transparent_70%),radial-gradient(45%_50%_at_85%_75%,rgb(247_176_182/0.22),transparent_70%)] dark:bg-[radial-gradient(60%_55%_at_18%_20%,rgb(124_108_255/0.2),transparent_70%),radial-gradient(45%_50%_at_85%_75%,rgb(247_176_182/0.08),transparent_70%)]"
        />
        <div className={cn(CONTAINER, "grid grid-cols-1 items-center gap-12 py-14 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] lg:gap-14")}>
          <div className="flex min-w-0 flex-col gap-6">
            <p className={EYEBROW}>Sponsor / open source, MIT</p>
            <h1 id="sponsor-title" className="max-w-[13ch] text-[clamp(2.6rem,6vw,4.75rem)] leading-[0.92] font-semibold tracking-[-0.045em] text-balance">
              Keep the kit growing.
            </h1>
            <p className="max-w-[54ch] text-[15.5px] leading-7 text-muted-foreground text-pretty">
              some-uiux is free and open source: every component, block, template and flow, under the MIT licence, with nothing held back. If this kit saves you time, you can buy me a coffee. It pays for the hours that go into keeping it working and making it bigger.
            </p>
            <div className="flex flex-wrap gap-2">
              <External href={SPONSORS_URL} className={cn(BUTTON, "bg-foreground text-background hover:bg-foreground/85")}>
                <Heart aria-hidden="true" className={ICON} />
                Sponsor on GitHub
              </External>
              <External href={REPO_URL} className={cn(BUTTON, "border bg-card hover:bg-muted")}>
                <Star aria-hidden="true" className={ICON} />
                Star the repo
              </External>
            </div>
            <p className="max-w-[54ch] text-[13.5px] leading-6 text-muted-foreground text-pretty">
              Sponsoring buys no extra features or priority: the kit stays the same, free kit for everyone. GitHub Sponsors takes cards worldwide, monthly or once; in Vietnam, scan the MoMo code with MoMo or any banking app that reads VietQR.
            </p>
          </div>

          {/* Wide enough on a 1x desktop screen for a phone camera to read the code (about 150px), with the full-size file a click away. */}
          <figure className="mx-auto flex w-full max-w-[380px] min-w-0 flex-col gap-3 lg:mr-0 lg:max-w-[500px]">
            <div className={BEZEL_OUTER}>
              <div className={cn(BEZEL_INNER, "p-3")}>
                {/* eslint-disable-next-line @next/next/no-img-element -- static export: a sized WebP, kept sharp for scanning */}
                <img
                  src={QR.src}
                  alt="MoMo payment QR code for Truong Quoc Huan, accepted by VietQR and Napas 247 banking apps"
                  width={QR.w}
                  height={QR.h}
                  fetchPriority="high"
                  className="block h-auto w-full rounded-[12px]"
                />
              </div>
            </div>
            <figcaption className="flex items-start gap-2 px-1 text-[13px] leading-5 text-muted-foreground">
              <Coffee aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <span>
                MoMo / VietQR, to <span className="font-medium text-foreground">Truong Quoc Huan</span>. Any amount is a coffee, and very welcome.{" "}
                <External href={QR.src} className={cn(TEXT_LINK, FOCUS, "rounded-[4px] whitespace-nowrap")}>
                  Open full size
                </External>
              </span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section aria-labelledby="funds-title" className={cn(CONTAINER, "flex flex-col gap-8 py-16 sm:py-24")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end">
          <div className="flex flex-col gap-3">
            <p className={EYEBROW}>Where it goes / 02</p>
            <h2 id="funds-title" className={H2}>
              Time, mostly.
            </h2>
          </div>
          <p className="text-[14.5px] leading-6 text-muted-foreground text-pretty">
            The kit is built and maintained by one person. Support turns evenings and weekends into steady releases.
          </p>
        </div>
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {FUNDS.map((f) => (
            <li key={f.name} className="flex flex-col gap-3 rounded-[16px] border bg-card p-5">
              <span aria-hidden="true" className="grid size-9 place-items-center rounded-[10px] bg-muted text-foreground">
                <f.icon className={ICON} />
              </span>
              <h3 className="text-[15px] font-semibold">{f.name}</h3>
              <p className="text-[13.5px] leading-5 text-muted-foreground">{f.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="free-title" className="border-y bg-muted/30">
        <div className={cn(CONTAINER, "grid gap-10 py-16 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-16")}>
          <div className="flex flex-col gap-4">
            <p className={EYEBROW}>Free ways to help / 03</p>
            <h2 id="free-title" className={H2}>
              No money needed.
            </h2>
            <p className="max-w-[46ch] text-[14.5px] leading-6 text-muted-foreground text-pretty">
              A star, an issue or a pull request helps as much as a coffee. Or just use the kit: browse the{" "}
              <Link href="/docs/gallery" className={TEXT_LINK}>
                gallery
              </Link>{" "}
              and add what you need with the{" "}
              <Link href="/docs/installation" className={TEXT_LINK}>
                shadcn CLI
              </Link>
              .
            </p>
          </div>
          <ul className="flex flex-col gap-3">
            {FREE_HELP.map((h) => (
              <li key={h.name} className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 gap-y-3 rounded-[16px] border bg-card p-4 sm:grid-cols-[2.25rem_minmax(0,1fr)_auto] sm:items-center">
                <span aria-hidden="true" className="grid size-9 place-items-center rounded-[10px] bg-muted text-foreground">
                  <h.icon className={ICON} />
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="text-[15px] font-semibold">{h.name}</h3>
                  <p className="text-[13.5px] leading-5 text-muted-foreground">{h.text}</p>
                </div>
                <External href={h.href} className={cn(BUTTON, "col-start-2 w-fit border bg-background hover:bg-muted sm:col-start-3")}>
                  {h.label}
                  <ArrowUpRight aria-hidden="true" className={ICON} />
                </External>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="thanks-title" className={cn(CONTAINER, "flex flex-col gap-6 py-20 sm:py-28")}>
        <p className={EYEBROW}>Thank you / 04</p>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 id="thanks-title" className="text-[clamp(2.2rem,6vw,4.4rem)] leading-[0.95] font-semibold tracking-[-0.04em]">
            Thanks for using it.
            <br />
            <span className="text-muted-foreground">Now go ship something.</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            <External href={SPONSORS_URL} className={cn(BUTTON, "bg-foreground text-background hover:bg-foreground/85")}>
              <GithubIcon />
              Sponsor on GitHub
            </External>
            <Link href="/docs/installation" className={cn(BUTTON, "border bg-card hover:bg-muted")}>
              Get started
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
