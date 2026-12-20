"use client";

/**
 * TimetableLandingTemplate: the marketing page of a service that runs AI agents stop by stop, set out as a railway
 * timetable. The hero is a split-flap departures board of today's runs, one of them held at a signal for the visitor
 * to release or stop. Signals plays three guarantees (hold, resume, relief line) on a five-stop track; numbered
 * platforms each show an install line and the same run per SDK; eleven releases light up as stations on a rail as the
 * page scrolls past them; a fare chart prices a month from runs a day and stops per run; and the sandbox closes the
 * page with three steps and a test key form.
 * Warm platform paper in light, slate and amber in dark. System fonts only.
 *
 * Ashway, its runs and its host are made up; replace them with yours (timetable-landing-data.ts).
 */
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/ui/some-uiux/blocks/site/site-header";
import { buttonClass } from "@/components/ui/some-uiux/button";
import { cn, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { DepartureBoard, type HoldDecision } from "./timetable-landing-board";
import { FARES, RELEASES, type PlatformId } from "./timetable-landing-data";
import { Fares, Platforms, Sandbox } from "./timetable-landing-fares";
import { ReleaseLine, Signals } from "./timetable-landing-line";

const LIGHT: PaletteVars = {
  "--background": "#f2f0ea",
  "--foreground": "#16202b",
  "--card": "#fbfaf6",
  "--card-foreground": "#16202b",
  "--popover": "#fbfaf6",
  "--popover-foreground": "#16202b",
  "--muted": "#e9e7e0",
  "--muted-foreground": "#56606b",
  "--border": "rgb(22 32 43 / 0.14)",
  "--input": "rgb(22 32 43 / 0.24)",
  "--secondary": "#e9e7e0",
  "--secondary-foreground": "#16202b",
  "--accent": "#e9e7e0",
  "--accent-foreground": "#16202b",
  "--primary": "#1c3550",
  "--primary-foreground": "#ffffff",
  "--ring": "#1c3550",
  "--su-accent": "#1c3550",
  "--su-tt-line": "#d8950e",
  "--su-tt-line-ink": "#8a5800",
  "--su-tt-on-line": "#1d1300",
  "--su-tt-rail": "rgb(22 32 43 / 0.13)",
  "--su-tt-track": "#2b3846",
  "--su-tt-board": "#0e141b",
  "--su-tt-tile": "#1b232c",
  "--su-tt-board-ink": "#f4f0e6",
  "--su-tt-board-muted": "#909aa6",
  "--su-tt-board-rule": "rgb(255 255 255 / 0.08)",
  "--su-tt-board-line": "#f2b33d",
};

const DARK: PaletteVars = {
  "--background": "#0b1017",
  "--foreground": "#ebe7dc",
  "--card": "#111821",
  "--card-foreground": "#ebe7dc",
  "--popover": "#141c26",
  "--popover-foreground": "#ebe7dc",
  "--muted": "#1a232e",
  "--muted-foreground": "#9ba4ae",
  "--border": "rgb(235 231 220 / 0.12)",
  "--input": "rgb(235 231 220 / 0.2)",
  "--secondary": "#1a232e",
  "--secondary-foreground": "#ebe7dc",
  "--accent": "#1a232e",
  "--accent-foreground": "#ebe7dc",
  "--primary": "#f2b33d",
  "--primary-foreground": "#1d1300",
  "--ring": "#f2b33d",
  "--su-accent": "#f2b33d",
  "--su-tt-line": "#f2b33d",
  "--su-tt-line-ink": "#f2b33d",
  "--su-tt-on-line": "#1d1300",
  "--su-tt-rail": "rgb(235 231 220 / 0.14)",
  "--su-tt-track": "#c8c4b9",
  "--su-tt-board": "#060a0e",
  "--su-tt-tile": "#141b23",
  "--su-tt-board-ink": "#f4f0e6",
  "--su-tt-board-muted": "#8f99a5",
  "--su-tt-board-rule": "rgb(255 255 255 / 0.07)",
  "--su-tt-board-line": "#f2b33d",
};

const PALETTE_CSS = paletteCss("timetable-landing", LIGHT, DARK);
const MONO = "font-mono text-[11px] tracking-[0.16em] uppercase";
const count = new Intl.NumberFormat("en-US");

const NAV = [
  { label: "Signals", href: "#signals" },
  { label: "Platforms", href: "#platforms" },
  { label: "The line", href: "#line" },
  { label: "Fares", href: "#fares" },
];

export interface TimetableLandingTemplateProps {
  /** Follow the page ("auto", default) or force a theme. */
  theme?: "auto" | "light" | "dark";
  /** Wordmark in the header and footer, and the subject of the hero sentence. Default "Ashway". */
  brand?: string;
  /** The platform tab open first in Platforms. Default "ts". */
  defaultPlatform?: PlatformId;
  /** Called when the visitor releases or stops the held run on the departures board. */
  onHoldDecision?: (decision: HoldDecision) => void;
  /** Called with the address when the test key form is sent; wire your sign-up here. */
  onKeyRequest?: (email: string) => void;
  className?: string;
}

export function TimetableLandingTemplate({ theme = "auto", brand = "Ashway", defaultPlatform = "ts", onHoldDecision, onKeyRequest, className }: TimetableLandingTemplateProps) {
  return (
    <div data-palette="timetable-landing" data-theme={theme === "auto" ? undefined : theme} className={cn("relative isolate w-full overflow-x-clip bg-background text-foreground", theme === "dark" && "dark", className)}>
      <style href="su-palette-timetable-landing" precedence="default">
        {PALETTE_CSS}
      </style>
      <SiteHeader variant="pill" brand={<Mark brand={brand} />} brandLabel={brand} nav={NAV} cta={{ label: "Get a key", href: "#sandbox" }} />
      <main>
        <section aria-labelledby="tt-title" className="mx-auto max-w-6xl px-5 pt-10 sm:px-8 sm:pt-14">
          <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-12">
            <div className="lg:pt-8">
              <p className={cn(MONO, "text-[var(--su-tt-line-ink)]")}>Agent runs API</p>
              <h1 id="tt-title" className="mt-4 max-w-[13ch] text-[40px] leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-[56px]">
                Agent runs that keep to the timetable.
              </h1>
              <p className="mt-5 max-w-[46ch] text-[15.5px] leading-relaxed text-pretty text-muted-foreground">
                {brand} runs each agent as a train of named stops. Risky stops wait at a signal for a person, failed ones restart where they stopped, and the board says which is which before anyone has to ask.
              </p>
              <div className="mt-7 flex flex-wrap gap-2.5">
                <a href="#sandbox" className={buttonClass("primary", "lg")}>
                  Get a test key
                </a>
                <a href="#line" className={buttonClass("secondary", "lg")}>
                  See the year on one line
                </a>
              </div>
              <dl className="mt-9 grid max-w-md grid-cols-3 gap-4 border-t border-[var(--border)] pt-5">
                <Fact term="Releases in 2026" value={String(RELEASES.length)} />
                <Fact term="Breaking changes" value="0" />
                <Fact term="Free stops a month" value={count.format(FARES.perStop.included)} />
              </dl>
            </div>
            <DepartureBoard onDecision={onHoldDecision} />
          </div>
        </section>

        <Section id="signals" eyebrow="Signals" title="Three rules every run keeps, wherever it is on the line." body="Write them once on a stop. The run obeys them on every path it takes, and its receipt records each one it met.">
          <Signals />
        </Section>

        <Section id="platforms" eyebrow="Platforms" title="The same run, from whichever platform you board at." body="Four ways onto the same line. Each platform has its install line and the same run, written the way that platform reads.">
          <Platforms defaultPlatform={defaultPlatform} />
        </Section>

        <Section id="line" eyebrow="The line · 2026" title="Eleven releases this year, and every old call still answers." body="Each release added to the API and took nothing away: no renamed fields, no retired endpoints, no version pin to move. Scroll down the line.">
          <ReleaseLine />
        </Section>

        <Section id="fares" eyebrow="Fares" title="Priced per stop, and never for waiting." body="Set the sliders to your traffic. Both fares reprice as you move them, and the cheaper column is marked.">
          <Fares />
        </Section>

        <Section id="sandbox" eyebrow="Sandbox" title="Your first run can leave in five minutes." body="Get a key, install the client, start a run. The sandbox holds, resumes and diverts exactly as production does." className="mb-24 sm:mb-32">
          <Sandbox onKey={onKeyRequest} />
        </Section>
      </main>
      <footer className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] py-6">
          <p className={cn(MONO, "text-muted-foreground")}>{brand} · runs on a timetable · api.ashway.example</p>
          <p className="text-[12.5px] text-muted-foreground">A made-up API for this template.</p>
        </div>
      </footer>
    </div>
  );
}

function Mark({ brand }: { brand: string }) {
  return (
    <span className="flex items-center gap-2 text-[14px] font-semibold tracking-tight">
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
        <rect x="1.5" y="1.5" width="21" height="21" rx="6" className="fill-foreground" />
        <path d="M5.5 17.5h13M9 17.5V7.5" className="fill-none stroke-background" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="9" cy="7.5" r="2.4" className="fill-[var(--su-tt-board-line)]" />
        <circle cx="15" cy="14.2" r="1.5" className="fill-background" />
      </svg>
      {brand}
    </span>
  );
}

function Fact({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex flex-col-reverse justify-end gap-1">
      <dt className="text-[12px] leading-snug text-muted-foreground">{term}</dt>
      <dd className="text-[24px] leading-none font-semibold tracking-[-0.02em] tabular-nums">{value}</dd>
    </div>
  );
}

function Section({ id, eyebrow, title, body, className, children }: { id: string; eyebrow: string; title: string; body: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("mx-auto mt-24 max-w-6xl scroll-mt-24 px-5 sm:mt-32 sm:px-8", className)}>
      <div className="border-t border-[var(--border)] pt-8">
        <p className={cn(MONO, "text-[var(--su-tt-line-ink)]")}>{eyebrow}</p>
        <h2 id={`${id}-title`} className="mt-3 max-w-[24ch] text-[32px] leading-[1.06] font-semibold tracking-[-0.03em] text-balance sm:text-[42px]">
          {title}
        </h2>
        <p className="mt-3 max-w-[58ch] text-[15px] leading-relaxed text-pretty text-muted-foreground">{body}</p>
      </div>
      {children}
    </section>
  );
}

export default TimetableLandingTemplate;
