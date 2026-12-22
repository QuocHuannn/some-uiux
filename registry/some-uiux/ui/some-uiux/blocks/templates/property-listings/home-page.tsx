"use client";
/** @registry part-of="template-property-listings" */

/**
 * HomePage: one home at its own address. The front of the building large, with only its own storeys open; what it is
 * like and what to know first; the plan; a bill that follows the people and the thermostat; and the viewing beside it.
 */
import { useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Facade } from "./facade";
import { FloorPlan } from "./floor-plan";
import type { Agency, Home } from "./property-listings-data";
import { ORDINARY, area, bedrooms, bedsLabel, floorLabel, headline, money, monthly, total, type Living } from "./property-listings-utils";

export const Bookmark = ({ filled }: { filled: boolean }) => (
  <svg viewBox="0 0 16 16" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 2.5h8v11L8 10.5l-4 3z" />
  </svg>
);

export function SaveButton({ saved, onToggle, title, size = "md", className }: { saved: boolean; onToggle: () => void; title: string; size?: "md" | "lg"; className?: string }) {
  return (
    <Button variant="secondary" size={size} aria-pressed={saved} aria-label={`${saved ? "Saved" : "Save"} ${title}`} icon={<Bookmark filled={saved} />} onClick={onToggle} className={cn(saved && "bg-(--sun) text-[#2a1e00] hover:bg-(--sun) dark:bg-(--sun) dark:hover:bg-(--sun)", className)}>
      {saved ? "Saved" : "Save"}
    </Button>
  );
}

function Bill({ home, agency: a, display }: { home: Home; agency: Agency; display: string }) {
  const [living, setLiving] = useState<Living>(ORDINARY);
  const parts = monthly(home, living, a.loan);
  const sum = total(parts);
  const most = Math.max(...parts.map((p) => p.value));
  const usual = total(monthly(home, ORDINARY, a.loan));
  return (
    <div className="grid gap-x-12 gap-y-8 @min-[40rem]/pl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div>
        <dl className="text-[16px]">
          {parts.map((p) => (
            <div
              key={p.id}
              className="relative flex justify-between gap-4 border-b border-border pt-2.5 pb-4 after:absolute after:bottom-2 after:left-0 after:h-1 after:w-full after:origin-left after:scale-x-(--part) after:bg-foreground/80 after:transition-transform after:duration-300 motion-reduce:after:transition-none"
              style={{ "--part": p.value / most } as CSSProperties}
            >
              <dt>{p.label}</dt>
              <dd className="tabular-nums">{money(p.value, a)}</dd>
            </div>
          ))}
          <div className="flex items-baseline justify-between gap-4 pt-4">
            <dt className="font-semibold">A month, all in</dt>
            <dd className={cn(display, "text-[34px] leading-none tabular-nums")}>
              <AnimatedNumber value={sum} format={(n) => money(n, a)} />
            </dd>
          </div>
        </dl>
        <p aria-live="polite" className="mt-3 min-h-10 text-[14px] text-muted-foreground">
          {sum === usual ? `For two people at 20 °C${home.deal === "buy" ? " with 30% down" : ""}, averaged over a year.` : `${money(Math.abs(sum - usual), a)} ${sum > usual ? "more" : "less"} than two people at 20 °C${home.deal === "buy" ? " with 30% down" : ""}.`}
        </p>
      </div>
      <div className="grid content-start gap-7">
        <div className="flex items-center justify-between gap-4 text-[13px]">
          <label htmlFor={`people-${home.id}`} className="font-medium">
            People living here
          </label>
          <NumberField id={`people-${home.id}`} min={1} max={8} value={living.people} onValueChange={(n) => n && setLiving((l) => ({ ...l, people: Math.round(n) }))} className="w-32" />
        </div>
        <Slider label="Thermostat" min={16} max={24} step={1} value={living.warmth} onValueChange={(warmth) => setLiving((l) => ({ ...l, warmth }))} formatValue={(v) => `${v} °C`} hint={`Built in ${home.built}, energy class ${home.energy}. One degree is about ${money(Math.max(1, Math.round(home.costs.heating * 0.06)), a)} a month here.`} />
        {home.deal === "buy" && (
          <Slider label="Paid in cash" min={20} max={80} step={5} value={Math.round(living.down * 100)} onValueChange={(v) => setLiving((l) => ({ ...l, down: v / 100 }))} formatValue={(v) => `${v}%, ${money((home.price * v) / 100, a)}`} hint={`The rest over ${a.loan.years} years at ${a.loan.rate}%.`} />
        )}
      </div>
    </div>
  );
}

export interface HomePageProps {
  agency: Agency;
  home: Home;
  saved: boolean;
  onSave: () => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
  backLabel: string;
  /** Homes on either side in the list you came from. */
  previous: Home | null;
  next: Home | null;
  hrefOf: (h: Home) => string;
  display: string;
  /** The viewing form. */
  children: ReactNode;
}

export function HomePage({ agency: a, home: h, saved, onSave, headingRef, backLabel, previous, next, hrefOf, display, children }: HomePageProps) {
  const place = a.places.find((p) => p.id === h.place);
  const h2 = cn(display, "text-[28px] leading-[1.1]");
  const link = cn("rounded-[2px] py-1 underline-offset-4 hover:underline", focusRing);
  const facts: [string, string][] = [
    ["Size", `${area(h)} m² indoors`],
    ["Sleeps", bedsLabel(bedrooms(h))],
    ["Where in the house", floorLabel(h)],
    ["Outside", h.outside ?? "Nothing of its own"],
    ["When", h.free],
    ["On foot", h.walks.map(([to, min]) => `${to} ${min} min`).join(", ")],
  ];
  // The neighbours in the drawn street, shut, so the house stands somewhere.
  const street = a.homes.filter((x) => x.street === h.street);
  const at = street.indexOf(h);
  // The street goes round, so the last house has company on both sides.
  const beside = (by: number[]) => (street.length > by.length * 2 ? by.map((d) => street[(at + d + street.length) % street.length]!) : []);
  const before = beside([-3, -2, -1]);
  const after = beside([1, 2, 3]);
  const head = Math.max(8, h.building.storeys * 3.1 + 5);

  return (
    <article aria-labelledby="home-title">
      {/* The front, on the same street as everything else. Its size follows the width of the page. */}
      <div className="relative overflow-hidden bg-(--sky)" style={{ "--m": `clamp(13px, min(2.1cqw, ${330 / head}px), 30px)` } as CSSProperties}>
        <div className="mx-auto flex max-w-[84rem] flex-wrap items-center justify-between gap-x-6 px-5 pt-3 text-[15px] @min-[40rem]/pl:px-8">
          <a href="#homes" className={link}>
            ← {backLabel}
          </a>
          <nav aria-label="Homes on either side" className="flex gap-5">
            {previous && (
              <a href={hrefOf(previous)} className={link}>
                Previous
              </a>
            )}
            {next && (
              <a href={hrefOf(next)} className={link}>
                Next
              </a>
            )}
          </nav>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-[calc(var(--m)*1.4)] pt-8">
          <div aria-hidden="true" className="flex items-end justify-end gap-[calc(var(--m)*1.4)]">
            {before.map((x) => (
              <Facade key={x.id} building={x.building} open={false} detail />
            ))}
          </div>
          <Facade building={h.building} open detail />
          <div aria-hidden="true" className="flex items-end gap-[calc(var(--m)*1.4)]">
            {after.map((x) => (
              <Facade key={x.id} building={x.building} open={false} detail />
            ))}
          </div>
        </div>
        <div className="h-3 bg-(--quay)" />
      </div>

      <div className="mx-auto grid max-w-[84rem] items-start gap-x-14 gap-y-12 px-5 py-10 @min-[40rem]/pl:px-8 @min-[64rem]/pl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="grid min-w-0 gap-14">
          <header>
            <p className="text-[16px] text-muted-foreground">
              {place?.name}, {h.deal === "rent" ? "to rent" : "for sale"}
            </p>
            <h1 ref={headingRef} tabIndex={-1} id="home-title" className={cn(display, "mt-1 rounded-[2px] text-[40px] leading-[1.02] text-balance outline-none @min-[40rem]/pl:text-[60px]")}>
              {h.title}
            </h1>
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
              <p className="text-[17px]">
                <span className={cn(display, "text-[30px] tabular-nums")}>{money(headline(h, a.loan), a)}</span> {h.deal === "rent" ? `a month all in, ${money(h.price, a)} of it rent` : "asking price"}
              </p>
              <SaveButton saved={saved} onToggle={onSave} title={h.title} size="lg" />
              <a href="#viewing" className={buttonClass("primary", "lg", false, "@min-[64rem]/pl:hidden")}>
                {h.reserved ? "Under offer" : "Go and see it"}
              </a>
            </div>
            <p className="mt-7 max-w-[34ch] text-[22px] leading-snug text-pretty @min-[40rem]/pl:text-[24px]">{h.line}</p>
            <p className="mt-4 max-w-[62ch] text-[17px] leading-relaxed text-pretty">{h.about}</p>
            <dl className="mt-8 grid gap-x-10 text-[16px] @min-[40rem]/pl:@max-[64rem]/pl:grid-cols-2 @min-[78rem]/pl:grid-cols-2">
              {facts.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[9rem_minmax(0,1fr)] gap-3 border-b border-border py-2.5">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </header>

          <section aria-labelledby="know-title" className="bg-(--sun-soft) px-5 py-6 @min-[40rem]/pl:px-7">
            <h2 id="know-title" className={h2}>
              Before you travel for it
            </h2>
            <ul className="mt-4 grid gap-3 text-[17px] leading-relaxed @min-[40rem]/pl:grid-cols-2 @min-[40rem]/pl:gap-x-10">
              {h.notes.map((n) => (
                <li key={n} className="max-w-[46ch] text-pretty">
                  {n}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="plan-title">
            <h2 id="plan-title" className={cn(h2, "mb-6")}>
              The plan
            </h2>
            <FloorPlan floors={h.plan} label={`Floor plan of ${h.title}`} />
          </section>

          <section aria-labelledby="bill-title">
            <h2 id="bill-title" className={cn(h2, "mb-5")}>
              What a month costs
            </h2>
            <Bill key={h.id} home={h} agency={a} display={display} />
          </section>
        </div>

        <aside id="viewing" aria-label="Viewing" className="scroll-mt-6 border-t-[6px] border-(--shutter) bg-card px-5 py-6 @min-[64rem]/pl:sticky @min-[64rem]/pl:top-6 @min-[40rem]/pl:px-6">
          {children}
        </aside>
      </div>
    </article>
  );
}
