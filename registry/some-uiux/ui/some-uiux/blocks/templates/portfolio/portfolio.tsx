"use client";
/** @registry name="template-portfolio" type="block" title="Illustrator Portfolio" description="The website of one illustrator who draws things from a postage stamp to a gable wall. The index is a cutting mat with every piece at its true size against the others, and a tape measure that pulls you from the smallest to the largest. Each piece opens at its own address with a pencil view, an actual size view, details and Smaller and Larger; then prices, free days by month and a commission form with every state." */

/**
 * PortfolioTemplate: an index sorted by true size. The tape, the list, the arrows and a swipe all move one position
 * along the pieces; the mat zooms to it. A piece opens at its own address (#the-salt-road), so Back, a shared link and
 * a reload all work without a router. Left and Right step through the pieces while one is open, Escape goes back.
 */
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { RulerSlider } from "@/components/ui/some-uiux/ruler-slider/ruler-slider";
import { Contact } from "./contact";
import { Mat, sizeLabel } from "./mat";
import { PENCIL_CSS } from "./portfolio-art";
import { MAKER, PORTFOLIO_WORDS, type Enquiry, type Maker, type PortfolioWords, type Work } from "./portfolio-data";
import { Project } from "./project";

export interface PortfolioTemplateProps {
  /** The whole portfolio: words, pieces with their true sizes, prices, free days, contact. Default: a made-up illustrator. */
  maker?: Maker;
  /** Sends a commission request. Reject with an Error to keep the form filled in and show its message. */
  onSend?: (enquiry: Enquiry) => Promise<void>;
  /** Position of the piece shown first on the mat. Default the third, so there is something on both sides. */
  defaultIndex?: number;
  /** Colour of the cutting mat, by day and by night. Mats come in green, blue, pink and black. */
  mat?: [day: string, night: string];
  /** Follows the host page, or keeps one. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* White paper, the green of a cutting mat, the yellow of a tape measure. */
const LIGHT: PaletteVars = {
  "--background": "#ffffff",
  "--foreground": "#10201a",
  "--card": "#ffffff",
  "--card-foreground": "#10201a",
  "--popover": "#ffffff",
  "--popover-foreground": "#10201a",
  "--muted": "#edf2ef",
  "--muted-foreground": "#52625b",
  "--border": "rgb(16 32 26 / 0.18)",
  "--input": "rgb(16 32 26 / 0.24)",
  "--secondary": "#edf2ef",
  "--secondary-foreground": "#10201a",
  "--accent": "#edf2ef",
  "--accent-foreground": "#10201a",
  "--primary": "#10201a",
  "--primary-foreground": "#ffffff",
  "--ring": "#0f6e52",
  "--mat": "var(--mat-day)",
  "--mat-line": "#e9fff6",
  "--mat-faint": "rgb(233 255 246 / 0.16)",
  "--tape": "#ffd21f",
};
const DARK: PaletteVars = {
  "--background": "#0c1311",
  "--foreground": "#eaf2ee",
  "--card": "#141d1a",
  "--card-foreground": "#eaf2ee",
  "--popover": "#18221e",
  "--popover-foreground": "#eaf2ee",
  "--muted": "#1b2622",
  "--muted-foreground": "#9db0a7",
  "--border": "rgb(220 245 234 / 0.17)",
  "--input": "rgb(220 245 234 / 0.22)",
  "--secondary": "#1b2622",
  "--secondary-foreground": "#eaf2ee",
  "--accent": "#1b2622",
  "--accent-foreground": "#eaf2ee",
  "--primary": "#eaf2ee",
  "--primary-foreground": "#0c1311",
  "--ring": "#6fd0ad",
  "--mat": "var(--mat-night)",
  "--mat-line": "#cdebdd",
  "--mat-faint": "rgb(205 235 221 / 0.12)",
  "--tape": "#f2c200",
};
const CSS = `${paletteCss("portfolio", LIGHT, DARK)}${PENCIL_CSS}
[data-su-tape]{--card:var(--tape);--foreground:#17130a;--muted-foreground:#3d350f;--border:transparent;--ring:#17130a;--primary:#17130a;color:#17130a;background:var(--tape)}
[data-su-tape] [role=slider]{border-radius:0;border-width:0;--su-ruler-tick:rgb(23 19 10 / .45);--su-ruler-tick-major:#17130a;outline-offset:-3px}
[data-su-tape] [style*="--su-ruler-step"]{--su-ruler-step:calc(var(--su-ruler-major) / 10)!important;--su-ruler-half:calc(var(--su-ruler-major) / 2)!important}`;

/**
 * The geometric sans of children's books and shop fronts: Futura on Apple, Century Gothic with Office, Trebuchet on any
 * other Windows, the system's bold elsewhere. Set `--su-display` to use a font of your own.
 */
const HEADING = "[font-family:var(--su-display,Futura,'Century_Gothic','URW_Gothic','Trebuchet_MS',ui-sans-serif,system-ui,sans-serif)] font-bold tracking-[-0.025em]";

/** At an end the arrow looks and reads as disabled but keeps the focus. */
const STEP = "text-[#17130a] not-disabled:hover:bg-black/10 not-disabled:hover:text-[#17130a] aria-disabled:cursor-not-allowed aria-disabled:opacity-40";

const demoSend = async () => {
  await new Promise((done) => setTimeout(done, 1100));
};

const subscribeHash = (cb: () => void) => {
  addEventListener("hashchange", cb);
  return () => removeEventListener("hashchange", cb);
};
/** The address as an id. A stray "%" is not valid encoding and must not take the page down. */
const readHash = () => {
  const raw = location.hash.slice(1);
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
};

/** A tick on the tape has room for about two dozen letters; the full title is on the mat and in the list. */
const short = (title: string) => (title.length > 24 ? `${title.slice(0, 23).trimEnd()}…` : title);

const Arrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={back ? "M13 8H3.5M7 4 3 8l4 4" : "M3 8h9.5M9 4l4 4-4 4"} />
  </svg>
);

export function PortfolioTemplate({ maker = MAKER, onSend = demoSend, defaultIndex = 2, mat = ["#0d6b50", "#0a3b2e"], theme = "auto", className }: PortfolioTemplateProps) {
  const { works } = maker;
  const w = useMemo<PortfolioWords>(() => ({ ...PORTFOLIO_WORDS, ...maker.words }), [maker.words]);
  const hash = useSyncExternalStore(subscribeHash, readHash, () => "");
  // The open piece follows the address, except for the page's own sections: #contact from a piece keeps the piece open.
  const [openId, setOpenId] = useState<string | null>(null);
  const asked = works.some((w) => w.id === hash) ? hash : hash === "" || hash === "work" ? null : openId;
  if (asked !== openId) setOpenId(asked);
  const found = works.findIndex((w) => w.id === asked);
  const project = found >= 0 ? works[found]! : null;
  const [at, setIndex] = useState(defaultIndex);
  const index = Math.min(works.length - 1, Math.max(0, at));
  // The mat stands on the piece you were just looking at when you come back to it.
  if (found >= 0 && found !== at) setIndex(found);
  const [size, setSize] = useState("");

  const work = works[index]!;
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLAnchorElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const hrefOf = (w: Work | null) => `#${w ? encodeURIComponent(w.id) : "work"}`;

  // A new address: bring the page to its top and hand focus to what replaced the old view. Not on the first render.
  const shown = useRef<string | null | undefined>(undefined);
  const id = project?.id ?? null;
  useEffect(() => {
    const before = shown.current;
    shown.current = id;
    if (before === undefined || before === id) return;
    if (id) {
      top.current?.scrollIntoView({ block: "start" });
      heading.current?.focus({ preventScroll: true });
    } else {
      top.current?.scrollIntoView({ block: "start" });
      opener.current?.focus({ preventScroll: true });
    }
  }, [id]);

  useEffect(() => {
    if (found < 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable], [role=slider], [role=radiogroup], [data-pan]") && e.key !== "Escape") return;
      if (t?.closest("form")) return;
      const to = e.key === "ArrowLeft" ? works[found - 1] : e.key === "ArrowRight" ? works[found + 1] : undefined;
      if (to) location.hash = encodeURIComponent(to.id);
      else if (e.key === "Escape") location.hash = "work";
      else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [found, works]);

  const go = (n: number) => setIndex(Math.min(works.length - 1, Math.max(0, n)));
  const wrap = "mx-auto max-w-[88rem] px-5 @min-[40rem]/pf:px-10";
  const link = cn("inline-block rounded-sm py-1 underline-offset-[6px] hover:underline", focusRing);
  const h2 = cn(HEADING, "text-[32px] leading-[1.05] text-balance @min-[40rem]/pf:text-[44px]");

  return (
    <div
      data-palette="portfolio"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/pf min-h-dvh bg-background text-foreground", theme === "dark" && "dark", className)}
      style={{ "--mat-day": mat[0], "--mat-night": mat[1], "--su-accent": "var(--primary)", "--su-accent-foreground": "var(--primary-foreground)" } as CSSProperties}
    >
      <style href="su-portfolio" precedence="default">
        {CSS}
      </style>

      <header className={cn(wrap, "flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 py-5")}>
        <p className="flex flex-wrap items-baseline gap-x-3">
          <a href="#work" className={cn(HEADING, "rounded-sm text-[20px]", focusRing)}>
            {maker.name}
          </a>
          <span className="text-[15px] text-muted-foreground">{maker.trade}</span>
        </p>
        <nav aria-label={w.nav}>
          <ul className="flex flex-wrap gap-x-6 text-[15px] whitespace-nowrap">
            <li>
              <a href="#work" className={link}>
                {w.navWork}
              </a>
            </li>
            <li>
              <a href="#about" className={link}>
                {w.navAbout}
              </a>
            </li>
            <li>
              <a href="#contact" className={link}>
                {maker.open ? w.navContact : w.navList}
              </a>
            </li>
          </ul>
        </nav>
      </header>

      <main>
        <div id="work" ref={top} className="scroll-mt-0">
          {project ? (
            <Project works={works} work={project} words={w} headingRef={heading} hrefOf={hrefOf} onAsk={(piece) => setSize(piece.id)} open={maker.open} heading={HEADING} />
          ) : (
            <>
              <div className={cn(wrap, "grid items-end gap-x-16 gap-y-4 pt-4 pb-8 @min-[60rem]/pf:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]")}>
                <h1 className={cn(HEADING, "text-[34px] leading-[1] text-balance @min-[40rem]/pf:text-[52px] @min-[80rem]/pf:text-[64px]")}>{maker.headline}</h1>
                <p className="max-w-[46ch] text-[16px] leading-relaxed text-pretty">{maker.lead}</p>
              </div>

              <section aria-label={w.matLabel}>
                <div className="relative">
                  <Mat works={works} index={index} onIndexChange={go} onOpen={(piece) => (location.hash = hrefOf(piece))} className="h-[520px] @min-[60rem]/pf:h-[min(600px,56vh)] @min-[60rem]/pf:min-h-[440px]" />
                  {/* Printed on the mat, over the empty side of it: the left, also in a right-to-left page. */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 text-white">
                    <div className={cn(wrap, "pt-6 @min-[60rem]/pf:pt-9")}>
                      <div className="grid max-w-[22rem] rtl:mr-auto grid-cols-[minmax(0,1fr)] justify-items-start gap-3 @min-[80rem]/pf:max-w-[26rem]">
                        <h2 aria-live="polite" className={cn(HEADING, "max-w-full text-[26px] leading-[1.05] text-balance break-words @min-[60rem]/pf:text-[40px]")}>
                          {work.title}
                        </h2>
                        <p className="text-[15px] leading-6">
                          {w.caption(work.kind, work.client, work.year)}
                        </p>
                        <a
                          ref={opener}
                          href={hrefOf(work)}
                          aria-label={`${w.lookCloser}: ${work.title}`}
                          className={buttonClass("primary", "lg", false, "pointer-events-auto bg-(--tape) text-[#17130a] shadow-none hover:bg-(--tape)/90 focus-visible:outline-white dark:shadow-none")}
                        >
                          {w.lookCloser}
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                <div data-su-tape="" dir="ltr">
                  <div className={cn(wrap, "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 @min-[40rem]/pf:gap-x-6")}>
                    <Button variant="ghost" size="lg" icon={<Arrow back />} aria-label={w.smaller} aria-disabled={index === 0 || undefined} onClick={() => go(index - 1)} className={STEP} />
                    <RulerSlider
                      label={w.tall}
                      className="gap-0 @min-[60rem]/pf:grid-cols-[8.5rem_minmax(0,1fr)] @min-[60rem]/pf:grid-rows-[1fr_auto_auto_1fr] @min-[60rem]/pf:justify-items-start [&>[aria-hidden]]:mb-1 @min-[60rem]/pf:[&>[aria-hidden]]:row-start-3 @min-[60rem]/pf:[&>span]:row-start-2 [&>span]:max-[60rem]/pf:sr-only [&>[aria-hidden]]:max-[60rem]/pf:pt-2 @min-[60rem]/pf:[&>[role=slider]]:col-start-2 @min-[60rem]/pf:[&>[role=slider]]:row-span-4 @min-[60rem]/pf:[&>[role=slider]]:row-start-1"
                      min={0}
                      max={works.length - 1}
                      step={1}
                      majorEvery={1}
                      spacing={132}
                      value={index}
                      onValueChange={setIndex}
                      formatValue={(v) => sizeLabel(works[v]?.height ?? 0)}
                      formatTick={(v) => short(works[v]?.title ?? "")}
                    />
                    <Button variant="ghost" size="lg" icon={<Arrow />} aria-label={w.larger} aria-disabled={index === works.length - 1 || undefined} onClick={() => go(index + 1)} className={STEP} />
                  </div>
                </div>
              </section>

              <section aria-labelledby="list-title" className={cn(wrap, "pt-16 pb-20")}>
                <h2 id="list-title" className={h2}>
                  {w.listTitle}
                </h2>
                <ol className="mt-8 border-t-2 border-foreground">
                  {works.map((piece) => {
                    const Art = piece.art;
                    return (
                      <li key={piece.id} className="border-b border-border">
                        <a
                          href={hrefOf(piece)}
                          className="group grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-x-5 py-3 text-[15px] -outline-offset-2 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring @min-[60rem]/pf:grid-cols-[3.5rem_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_4rem_5rem]"
                        >
                          <span className="grid h-14 place-items-center">
                            <Art className="h-full max-w-full" />
                          </span>
                          <span className="min-w-0">
                            <span className={cn(HEADING, "block text-[19px] leading-6 tracking-[-0.01em] text-balance break-words underline-offset-4 group-hover:underline")}>{piece.title}</span>
                            <span className="text-muted-foreground @min-[60rem]/pf:hidden">
                              {piece.kind}, {piece.year}
                            </span>
                          </span>
                          <span className="hidden @min-[60rem]/pf:block">{piece.kind.charAt(0).toUpperCase() + piece.kind.slice(1)}</span>
                          <span className="hidden text-muted-foreground @min-[60rem]/pf:block">{piece.client}</span>
                          <span className="hidden text-muted-foreground tabular-nums @min-[60rem]/pf:block">{piece.year}</span>
                          <span className="text-end font-medium tabular-nums">
                            {sizeLabel(piece.height)}
                            <span className="sr-only"> {w.tall.toLowerCase()}</span>
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ol>
              </section>
            </>
          )}
        </div>

        <section id="about" aria-labelledby="about-title" className={project ? undefined : "border-t-2 border-foreground"}>
          <div className={cn(wrap, "grid gap-x-16 gap-y-12 py-16 @min-[60rem]/pf:grid-cols-2 @min-[60rem]/pf:py-20")}>
            <div>
              <h2 id="about-title" className={h2}>
                {maker.aboutTitle}
              </h2>
              <div className="mt-5 grid max-w-[56ch] gap-4 text-[17px] leading-relaxed text-pretty">
                {maker.about.map((p) => (
                  <p key={p.slice(0, 24)}>{p}</p>
                ))}
              </div>
              <dl className="mt-8 max-w-[56ch] border-t-2 border-foreground text-[15px] leading-6">
                {maker.facts.map(([k, v]) => (
                  <div key={k} className="grid gap-x-4 border-b border-border py-3 @min-[40rem]/pf:grid-cols-[11rem_minmax(0,1fr)]">
                    <dt className="font-medium">{k}</dt>
                    <dd className="text-muted-foreground">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <h2 className={h2}>{maker.availability.title}</h2>
              <p className="mt-5 max-w-[48ch] text-[17px] leading-relaxed text-pretty">{maker.availability.text}</p>
              <ul className="mt-8 grid gap-6 @min-[24rem]/pf:grid-cols-2">
                {maker.availability.months.map((m) => (
                  <li key={m.label}>
                    <p className="flex items-baseline justify-between gap-3 text-[15px]">
                      <span className="font-medium">{m.label}</span>
                      <span className="text-muted-foreground tabular-nums">{m.free === 0 ? w.monthFull : w.monthFree(m.free)}</span>
                    </p>
                    <span aria-hidden="true" className="mt-2 grid grid-cols-10 gap-1">
                      {Array.from({ length: m.of }, (_, d) => (
                        <span key={d} className={cn("aspect-square", d < m.of - m.free ? "bg-foreground/75 dark:bg-foreground/22" : "bg-(--tape) shadow-[inset_0_0_0_1px_rgb(0_0_0/0.18)]")} />
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="contact" aria-labelledby="contact-title" className="border-t-2 border-foreground">
          <div className={cn(wrap, "grid gap-x-16 gap-y-10 py-16 @min-[60rem]/pf:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] @min-[60rem]/pf:py-20")}>
            <div>
              <h2 id="contact-title" className={h2}>
                {maker.contact.title}
              </h2>
              <p className="mt-5 max-w-[42ch] text-[17px] leading-relaxed text-pretty">{maker.contact.text}</p>
            </div>
            <Contact maker={maker} words={w} size={size} onSizeChange={setSize} onSend={onSend} heading={HEADING} />
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-foreground">
        <p className={cn(wrap, "py-7 text-[14px] text-muted-foreground")}>{maker.smallPrint}</p>
      </footer>
    </div>
  );
}
