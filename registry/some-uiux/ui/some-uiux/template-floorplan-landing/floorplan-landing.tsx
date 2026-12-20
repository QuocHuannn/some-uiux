"use client";

/**
 * FloorplanLandingTemplate: a landing page for a house you can rent by the week, told as an architect's sheet. A
 * serif masthead beside the ink floor plan, which tips up into a model with its walls raised; a numbered pin picks
 * each room on the drawing. A section follows the sun through the south glass and the water up the
 * bank for any hour of three seasons. The stay form books a week with guests and a dog, checks what it needs and
 * confirms. Warm paper in light, peat and slate in dark. Serif type is the system's (no web font is loaded).
 *
 * The house, its rooms and weeks are made up; replace them with yours.
 */
import { useId, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { SiteHeader } from "@/components/ui/some-uiux/blocks/site/site-header";
import { Button } from "@/components/ui/some-uiux/button";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Switch } from "@/components/ui/some-uiux/switch";
import { cn, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { FloorPlan, ROOMS, type RoomId } from "./floorplan-landing-plan";
import { clockOf, Readings, SEASONS, Study, TIDE_HIGH, TIDE_PERIOD, type Season } from "./floorplan-landing-study";

const LIGHT: PaletteVars = {
  "--background": "#f4f1ea",
  "--foreground": "#1f2321",
  "--card": "#fbf9f4",
  "--card-foreground": "#1f2321",
  "--popover": "#fbf9f4",
  "--popover-foreground": "#1f2321",
  "--muted": "#e9e4d9",
  "--muted-foreground": "#5f625c",
  "--border": "rgb(31 35 33 / 0.14)",
  "--input": "rgb(31 35 33 / 0.22)",
  "--secondary": "#e9e4d9",
  "--secondary-foreground": "#1f2321",
  "--accent": "#e9e4d9",
  "--accent-foreground": "#1f2321",
  "--primary": "#2c5f55",
  "--primary-foreground": "#ffffff",
  "--ring": "#2c5f55",
  "--su-accent": "#2c5f55",
  "--fp-ink": "#2a2f2c",
  "--fp-paper": "#f4f1ea",
  "--fp-accent": "#2c6b5f",
  "--fp-wall-top": "#3a403c",
  "--fp-sun": "#d48a2a",
  "--fp-water": "#8fb3b0",
  "--fp-water-line": "#3f6f6b",
  "--fp-grid": "rgb(42 47 44 / 0.06)",
};

const DARK: PaletteVars = {
  "--background": "#141614",
  "--foreground": "#e8e6df",
  "--card": "#1b1e1c",
  "--card-foreground": "#e8e6df",
  "--popover": "#1d201e",
  "--popover-foreground": "#e8e6df",
  "--muted": "#252925",
  "--muted-foreground": "#a3a59d",
  "--border": "rgb(232 230 223 / 0.12)",
  "--input": "rgb(232 230 223 / 0.2)",
  "--secondary": "#252925",
  "--secondary-foreground": "#e8e6df",
  "--accent": "#252925",
  "--accent-foreground": "#e8e6df",
  "--primary": "#8ccbb9",
  "--primary-foreground": "#10201b",
  "--ring": "#8ccbb9",
  "--su-accent": "#8ccbb9",
  "--fp-ink": "#d6d3c9",
  "--fp-paper": "#141614",
  "--fp-accent": "#8ccbb9",
  "--fp-wall-top": "#cfcbc0",
  "--fp-sun": "#e6a64a",
  "--fp-water": "#35605c",
  "--fp-water-line": "#8ccbb9",
  "--fp-grid": "rgb(232 230 223 / 0.05)",
};

const PALETTE_CSS = paletteCss("floorplan-landing", LIGHT, DARK);
const SERIF = "font-[family-name:var(--fp-serif)] font-normal tracking-[-0.02em]";
const MONO = "font-mono text-[11px] tracking-[0.16em] uppercase";
const SHEET_GRID = "bg-[linear-gradient(var(--fp-grid)_1px,transparent_1px),linear-gradient(90deg,var(--fp-grid)_1px,transparent_1px)] bg-[size:24px_24px]";

const NAV = [
  { label: "The plan", href: "#plan" },
  { label: "Light & tide", href: "#light" },
  { label: "Stay", href: "#stay" },
];

interface Week {
  id: string;
  dates: string;
  price: number;
  note: string;
  taken?: boolean;
}

const WEEKS: Week[] = [
  { id: "w1", dates: "Fri 8 – Fri 15 Jan", price: 1180, note: "Winter rate" },
  { id: "w2", dates: "Fri 15 – Fri 22 Jan", price: 1180, note: "Taken", taken: true },
  { id: "w3", dates: "Fri 22 – Fri 29 Jan", price: 1180, note: "Spring tides this week" },
  { id: "w4", dates: "Fri 12 – Fri 19 Feb", price: 1320, note: "School holiday" },
];
const DOG_FEE = 40;
const GBP = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 });

const SEASON_OPTIONS = (Object.keys(SEASONS) as Season[]).map((k) => ({ value: k, label: SEASONS[k].label }));
const MODE_OPTIONS = [
  { value: "plan", label: "Plan" },
  { value: "model", label: "Model" },
];
/** The tide's turns inside the slider's hours (high water near 09:40, low about six hours later). */
const TIDE_TURNS = [
  { label: "High water", hour: TIDE_HIGH },
  { label: "Low water", hour: TIDE_HIGH + TIDE_PERIOD / 2 },
];

export interface FloorplanLandingTemplateProps {
  /** Follow the page ("auto", default) or force a theme. */
  theme?: "auto" | "light" | "dark";
  /** The room picked first. Default "hearth". */
  defaultRoom?: RoomId;
  /** Called with the booking when the stay form is sent; wire your enquiries inbox here. */
  onRequest?: (request: StayRequest) => void;
  className?: string;
}

export interface StayRequest {
  week: string;
  guests: number;
  dog: boolean;
  name: string;
  email: string;
  total: number;
}

export function FloorplanLandingTemplate({ theme = "auto", defaultRoom = "hearth", onRequest, className }: FloorplanLandingTemplateProps) {
  return (
    <div
      data-palette="floorplan-landing"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("relative isolate w-full overflow-x-clip bg-background text-foreground", theme === "dark" && "dark", className)}
      style={{ "--fp-serif": "'Iowan Old Style', 'Charter', 'Source Serif Pro', ui-serif, Georgia, 'Times New Roman', serif" } as CSSProperties}
    >
      <style href="su-palette-floorplan-landing" precedence="default">
        {PALETTE_CSS}
      </style>
      <SiteHeader variant="pill" brand={<Mark />} brandLabel="Saltmarsh House" nav={NAV} cta={{ label: "Check dates", href: "#stay" }} />
      <main>
        <Hero defaultRoom={defaultRoom} />
        <LightAndTide />
        <Stay onRequest={onRequest} />
      </main>
      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] px-5 py-6 sm:px-8">
        <p className={cn(MONO, "text-muted-foreground")}>Saltmarsh House · Wren estuary · drawn at 1:100</p>
        <p className="text-[12.5px] text-muted-foreground">A made-up house for this template.</p>
      </footer>
    </div>
  );
}

function Mark() {
  return (
    <span className="flex items-center gap-2 text-[14px] font-semibold tracking-tight">
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
        <rect x="1.5" y="1.5" width="21" height="21" rx="6" className="fill-foreground" />
        <path d="M6 15.5 12 8l6 7.5M8 15.5h8" className="fill-none stroke-background" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6 18.5c1.5-1 3-1 4.5 0s3 1 4.5 0 3-1 3.5-.5" className="fill-none stroke-background" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
      Saltmarsh House
    </span>
  );
}

/* ── Hero: masthead, the plan and its rooms ── */

function Hero({ defaultRoom }: { defaultRoom: RoomId }) {
  const [room, setRoom] = useState<RoomId>(defaultRoom);
  const [mode, setMode] = useState<"plan" | "model">("plan");
  const index = ROOMS.findIndex((x) => x.id === room);
  const r = ROOMS[index];
  return (
    <section aria-labelledby="fp-title" className="mx-auto max-w-6xl px-5 pt-10 sm:px-8 sm:pt-14">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.25fr)] lg:gap-12">
        <div className="lg:pt-6">
          <p className={cn(MONO, "text-[var(--fp-accent)]")}>Rammed earth · Wren estuary</p>
          <h1 id="fp-title" className={cn(SERIF, "mt-4 max-w-[14ch] text-[42px] leading-[1.02] text-balance sm:text-[54px]")}>
            Earth walls, south glass and water at the door.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted-foreground">
            Half a metre of earth keeps the house cool in August and warm in January. Its glass looks over the water and its bedrooms over the reeds. Sleeps four, and a dog.
          </p>
          <p className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-[13.5px] tabular-nums">
            <span>96 m² inside</span>
            <span>Friday to Friday</span>
            <span>From {GBP.format(1180)} a week</span>
          </p>
        </div>

        <div id="plan" className="scroll-mt-24">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className={cn(MONO, "text-muted-foreground")}>Ground floor · 1:100</p>
            <SegmentedControl aria-label="Drawing" size="sm" options={MODE_OPTIONS} value={mode} onValueChange={(v) => setMode(v as "plan" | "model")} />
          </div>
          <div className={cn("relative mt-3 overflow-hidden rounded-[18px] border border-[var(--border)] p-2 sm:p-4", SHEET_GRID)}>
            <FloorPlan selected={room} onSelect={setRoom} mode={mode} />
          </div>
          <div className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-[minmax(0,1fr)_auto]" aria-live="polite">
            <div>
              <p className={cn(SERIF, "text-[24px] leading-tight")}>
                <span className="mr-2 font-mono text-[13px] tracking-normal text-[var(--fp-accent)]">{index + 1}</span>
                {r.name}
              </p>
              <p className="mt-1.5 max-w-[52ch] text-[14px] leading-relaxed text-muted-foreground">{r.note}</p>
            </div>
            <dl className="grid grid-cols-[auto_1fr] content-start gap-x-4 gap-y-1 text-[12.5px] sm:min-w-52">
              <dt className="text-muted-foreground">Floor</dt>
              <dd className="tabular-nums">{r.area} m²</dd>
              <dt className="text-muted-foreground">Ceiling</dt>
              <dd className="tabular-nums">{r.ceiling ? `${r.ceiling} m` : "Open roof"}</dd>
              <dt className="text-muted-foreground">Light</dt>
              <dd>{r.light}</dd>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Light and tide ── */

function LightAndTide() {
  const [season, setSeason] = useState<Season>("equinox");
  const [hour, setHour] = useState(13);
  return (
    <section id="light" aria-labelledby="fp-light" className="mx-auto mt-20 max-w-6xl scroll-mt-24 px-5 sm:mt-28 sm:px-8">
      <div className="border-t border-[var(--border)] pt-8">
        <p className={cn(MONO, "text-[var(--fp-accent)]")}>Section through the hearth room</p>
        <h2 id="fp-light" className={cn(SERIF, "mt-3 max-w-[22ch] text-[34px] leading-[1.05] sm:text-[44px]")}>
          The sun and the tide, at any hour you choose.
        </h2>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-pretty text-muted-foreground">
          Low winter sun reaches all the way to the stove; in June it stops at the glass. The water comes up the bank twice a day, so the jetty steps are only wet for a few hours.
        </p>
      </div>

      <div className="mt-8 rounded-[18px] border border-[var(--border)] bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl aria-label="Season" size="sm" options={SEASON_OPTIONS} value={season} onValueChange={(v) => setSeason(v as Season)} />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Go to the tide">
            {TIDE_TURNS.map((m) => (
              <button
                key={m.label}
                type="button"
                aria-pressed={hour === m.hour}
                onClick={() => setHour(m.hour)}
                className={cn(
                  "h-7 cursor-pointer rounded-full border border-[var(--border)] px-3 text-[12.5px] tabular-nums outline-none transition-colors duration-(--su-dur-fast) focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-9",
                  hour === m.hour ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {m.label} {clockOf(m.hour)}
              </button>
            ))}
          </div>
        </div>
        <div className={cn("mt-4 overflow-hidden rounded-xl border border-[var(--border)]", SHEET_GRID)}>
          <Study season={season} hour={hour} />
        </div>
        <div className="mt-5">
          <Slider
            label="Hour"
            min={5}
            max={22}
            step={0.25}
            largeStep={1}
            value={hour}
            onValueChange={setHour}
            formatValue={clockOf}
            marks={[
              { value: 6, label: "06:00" },
              { value: 12, label: "12:00" },
              { value: 18, label: "18:00" },
              { value: 22, label: "22:00" },
            ]}
          />
        </div>
        <Readings season={season} hour={hour} className="mt-5 border-t border-[var(--border)] pt-4" />
      </div>
    </section>
  );
}

/* ── Stay: pick a week and send ── */

function Stay({ onRequest }: { onRequest?: (r: StayRequest) => void }) {
  const [week, setWeek] = useState("w1");
  const [guests, setGuests] = useState(2);
  const [dog, setDog] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const [sent, setSent] = useState<StayRequest | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const ids = { weeks: useId(), guests: useId() };
  const chosen = WEEKS.find((w) => w.id === week)!;
  const total = chosen.price + (dog ? DOG_FEE : 0);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!name.trim()) next.name = "Add the name the booking is under.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = email.trim() ? "That email address looks incomplete." : "Add an email so we can reply.";
    setErrors(next);
    if (next.name || next.email) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLInputElement>("[aria-invalid='true']")?.focus());
      return;
    }
    const req: StayRequest = { week: chosen.dates, guests, dog, name: name.trim(), email: email.trim(), total };
    setSent(req);
    onRequest?.(req);
    requestAnimationFrame(() => doneRef.current?.focus());
  };

  return (
    <section id="stay" aria-labelledby="fp-stay" className="mx-auto mt-20 mb-20 max-w-6xl scroll-mt-24 px-5 sm:mt-28 sm:px-8">
      <div className="grid gap-10 border-t border-[var(--border)] pt-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div>
          <p className={cn(MONO, "text-[var(--fp-accent)]")}>Stay</p>
          <h2 id="fp-stay" className={cn(SERIF, "mt-3 max-w-[16ch] text-[34px] leading-[1.05] sm:text-[44px]")}>
            Book a week by the water.
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground">
            Weeks run Friday to Friday: arrive from 4 pm, leave by 10 am. Linen and logs are in the price. We answer within a day with the key code and the tide table for your dates.
          </p>
        </div>

        {sent ? (
          <div className="rounded-[18px] border border-[var(--border)] bg-card p-6">
            <p className={cn(MONO, "text-[var(--fp-accent)]")}>Request sent</p>
            <h3 ref={doneRef} tabIndex={-1} className={cn(SERIF, "mt-3 text-[30px] leading-tight outline-none")}>
              Thank you, {sent.name.split(" ")[0]}.
            </h3>
            <p className="mt-3 text-[14.5px] leading-relaxed text-muted-foreground">
              We will write to {sent.email} about {sent.week} for {sent.guests} {sent.guests === 1 ? "guest" : "guests"}
              {sent.dog ? " and a dog" : ""}. The week comes to {GBP.format(sent.total)}.
            </p>
            <Button
              variant="secondary"
              className="mt-5"
              onClick={() => {
                setSent(null);
                requestAnimationFrame(() => formRef.current?.querySelector<HTMLInputElement>("input[type=radio]:checked")?.focus());
              }}
            >
              Change the request
            </Button>
          </div>
        ) : (
          <form ref={formRef} noValidate onSubmit={submit} className="rounded-[18px] border border-[var(--border)] bg-card p-5 sm:p-6">
            <fieldset>
              <legend id={ids.weeks} className={cn(MONO, "text-muted-foreground")}>
                Week
              </legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {WEEKS.map((w) => (
                  <label
                    key={w.id}
                    className={cn(
                      "relative flex cursor-pointer flex-col rounded-xl border border-[var(--border)] px-3.5 py-3 transition-colors duration-(--su-dur-fast) has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                      w.taken ? "cursor-not-allowed opacity-55" : "hover:border-foreground/30",
                      week === w.id && "border-[var(--fp-accent)] bg-[color-mix(in_srgb,var(--fp-accent)_7%,transparent)]",
                    )}
                  >
                    <input type="radio" name={ids.weeks} value={w.id} checked={week === w.id} disabled={w.taken} onChange={() => setWeek(w.id)} className="sr-only" />
                    <span className="text-[14px] font-medium">{w.dates}</span>
                    <span className="mt-0.5 flex justify-between gap-2 text-[12.5px] text-muted-foreground">
                      <span>{w.note}</span>
                      <span className={cn("tabular-nums", w.taken && "line-through")}>{GBP.format(w.price)}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-y border-[var(--border)] py-4">
              <div className="flex items-center gap-3">
                <span id={ids.guests} className="text-[13.5px]">
                  Guests
                </span>
                <div role="group" aria-labelledby={ids.guests} className="flex items-center gap-2">
                  <Button type="button" variant="secondary" size="sm" aria-label="One fewer guest" disabled={guests <= 1} onClick={() => setGuests((g) => Math.max(1, g - 1))} icon={<Glyph d="M4 8h8" />} />
                  <span className="w-5 text-center text-[14px] font-medium tabular-nums" aria-live="polite">
                    {guests}
                  </span>
                  <Button type="button" variant="secondary" size="sm" aria-label="One more guest" disabled={guests >= 4} onClick={() => setGuests((g) => Math.min(4, g + 1))} icon={<Glyph d="M8 4v8M4 8h8" />} />
                </div>
              </div>
              <Switch checked={dog} onCheckedChange={setDog} label={`Bringing a dog (+${GBP.format(DOG_FEE)})`} />
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <FormField label="Name" error={errors.name}>
                <Input value={name} autoComplete="name" onChange={(e) => (setName(e.target.value), errors.name && setErrors((x) => ({ ...x, name: undefined })))} />
              </FormField>
              <FormField label="Email" error={errors.email}>
                <Input type="email" value={email} autoComplete="email" onChange={(e) => (setEmail(e.target.value), errors.email && setErrors((x) => ({ ...x, email: undefined })))} />
              </FormField>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13px] text-muted-foreground">
                {chosen.dates} · <span className="font-medium text-foreground tabular-nums">{GBP.format(total)}</span>
              </p>
              <Button type="submit" iconRight={<Glyph d="M3.5 8h9M9 4.5 12.5 8 9 11.5" />}>
                Ask for this week
              </Button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

function Glyph({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export default FloorplanLandingTemplate;
