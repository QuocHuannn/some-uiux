"use client";
/** @registry name="template-recipes" type="block" title="Recipes" description="A cook's recipe site drawn as a two-ring hob from above: pans to scale for the number of people, and the rim of each pan is its timer." */

/**
 * RecipesTemplate: the hob is the page. Say how long you have, how many you are and what is in the house, and the two
 * best answers stand on the rings in the pans they need. Open one and its amounts, pans and minutes follow the number of
 * people. Cook it, and the same hob shows the flame of the step and the time left around every pan.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useId, useRef, useState } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { ChipGroup } from "@/components/ui/some-uiux/chip-group/chip-group";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { CookMode, DISPLAY } from "./cook-mode";
import { Hob, PanPicture, type RingState } from "./pan";
import { RecipePage } from "./recipe-page";
import { KITCHEN, RECIPES, type Kitchen, type Recipe } from "./recipes-data";
import { clockText, dropDish, EMPTY_BASKET, findDishes, minutesFor, minutesText, putDish, tooMany, type Basket, type Match, type Units } from "./recipes-utils";
import { ShoppingList } from "./shopping-list";
import { useFocusAfter } from "./use-focus-after";
import { isCooking, useAlarm, useNow, useStored, type Cooking } from "./use-kitchen";

export { KITCHEN, RECIPES } from "./recipes-data";

export interface RecipesTemplateProps {
  /** The cook, the rings, the shelf and the questions. Default: a made-up cook in Glasgow. */
  kitchen?: Kitchen;
  recipes?: readonly Recipe[];
  /** Reads the recipes from elsewhere. Reject to show a retry. Replaces `recipes`. */
  getRecipes?: () => Promise<readonly Recipe[]>;
  /** Opens on one dinner, as from a link. */
  defaultRecipe?: string;
  defaultUnits?: Units;
  /** What the visitor has, by ingredient id. */
  defaultHave?: string[];
  /** A dinner that is being cooked, when nothing is remembered. */
  defaultCooking?: Cooking;
  defaultBasket?: Basket;
  /** Where timers, list and choices are kept in localStorage. Null remembers nothing. Default "su:two-rings". */
  storageKey?: string | null;
  /** Freezes the clock, for tests and screenshots. */
  now?: Date;
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* Jade enamel, cast iron and gas. At night the enamel goes to moss and the flames do the lighting. */
const LIGHT: PaletteVars = {
  "--background": "#fbfdf9",
  "--foreground": "#13261d",
  "--card": "#ffffff",
  "--card-foreground": "#13261d",
  "--popover": "#ffffff",
  "--popover-foreground": "#13261d",
  "--muted": "#e6efe5",
  "--muted-foreground": "#4b6055",
  "--border": "rgb(19 38 29 / 0.16)",
  "--input": "rgb(19 38 29 / 0.32)",
  "--secondary": "#ffffff",
  "--secondary-foreground": "#13261d",
  "--accent": "#d5e4d5",
  "--accent-foreground": "#13261d",
  "--primary": "#14503a",
  "--primary-foreground": "#ffffff",
  "--destructive": "#b3241a",
  "--ring": "#14503a",
  "--hob": "#a4d4b8",
  "--hob-ink": "#0f2219",
  "--well": "#93c6a9",
  "--well-edge": "#7bb294",
  "--iron": "#23272a",
  "--iron-edge": "#4a5156",
  "--pan-shadow": "rgb(12 40 26 / 0.28)",
  "--flame": "#1f6bff",
  "--flame-hi": "#6fb1ff",
  "--rim": "rgb(15 34 25 / 0.28)",
  "--timer": "#1549c4",
  "--timer-ink": "#ffffff",
  "--amount": "#14503a",
  "--alarm": "#b3241a",
  "--alarm-ink": "#ffffff",
  "--caution": "#c98a00",
  "--color-red-600": "#b3241a",
  "--paper": "#eef4ea",
  "--rule": "rgb(19 38 29 / 0.16)",
};
const DARK: PaletteVars = {
  "--background": "#0c1511",
  "--foreground": "#e8f1ea",
  "--card": "#14211a",
  "--card-foreground": "#e8f1ea",
  "--popover": "#18271f",
  "--popover-foreground": "#e8f1ea",
  "--muted": "#1f3027",
  "--muted-foreground": "#a3b8ab",
  "--border": "rgb(232 241 234 / 0.17)",
  "--input": "rgb(232 241 234 / 0.32)",
  "--secondary": "#1f3027",
  "--secondary-foreground": "#e8f1ea",
  "--accent": "#2a4034",
  "--accent-foreground": "#e8f1ea",
  "--primary": "#a4d4b8",
  "--primary-foreground": "#0c1f16",
  "--destructive": "#ff9f92",
  "--ring": "#a4d4b8",
  "--hob": "#16382a",
  "--hob-ink": "#e6f4ea",
  "--well": "#102c21",
  "--well-edge": "#2b5542",
  "--iron": "#2a3135",
  "--iron-edge": "#5d686e",
  "--pan-shadow": "rgb(0 0 0 / 0.5)",
  "--flame": "#3d86ff",
  "--flame-hi": "#a9d3ff",
  "--rim": "rgb(0 0 0 / 0.45)",
  "--timer": "#8fc0ff",
  "--timer-ink": "#04142e",
  "--amount": "#b9e6ca",
  "--alarm": "#ffa99d",
  "--alarm-ink": "#3a0803",
  "--caution": "#eab23e",
  "--paper": "#111d17",
  "--rule": "rgb(232 241 234 / 0.17)",
};
const CSS = `${paletteCss("rings", LIGHT, DARK)}
@keyframes su-hob-land{from{transform:translateY(-14px) scale(1.06);opacity:0}to{transform:none;opacity:1}}
@keyframes su-hob-flame{0%,100%{opacity:1}35%{opacity:.82}60%{opacity:.95}}
@keyframes su-hob-ring{0%,100%{opacity:1}50%{opacity:.25}}
.su-hob-land{animation:su-hob-land 360ms cubic-bezier(.3,.8,.4,1) both}
.su-hob-flame{animation:su-hob-flame 1.1s linear infinite}
.su-hob-ring{animation:su-hob-ring 1s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.su-hob-land,.su-hob-flame,.su-hob-ring{animation:none}}`;

const WRAP = "mx-auto max-w-[84rem] px-5 @min-[44rem]/rings:px-10";
const list = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`);

interface Wish {
  minutes: number | null;
  people: number;
  have: string[];
  units: Units;
}
const isWish = (v: unknown): v is Wish => {
  const w = v as Wish | null;
  return !!w && typeof w === "object" && (w.minutes === null || typeof w.minutes === "number") && Number.isInteger(w.people) && w.people >= 1 && Array.isArray(w.have) && (w.units === "metric" || w.units === "us");
};
const isBasket = (v: unknown): v is Basket => {
  const b = v as Basket | null;
  return !!b && typeof b === "object" && Array.isArray(b.extras) && Array.isArray(b.got) && Array.isArray(b.dishes) && b.dishes.every((d) => typeof d?.recipe === "string" && d.people >= 1 && Array.isArray(d.want));
};

/** Why a dinner is not among the first answers, or what it still needs. */
function verdict(m: Match, w: Wish): string {
  if (tooMany(m.recipe, w.people)) return `For ${m.recipe.most} at most`;
  if (w.minutes !== null && m.minutes > w.minutes) return `${m.minutes - w.minutes} min longer than you have`;
  if (!w.have.length) return m.recipe.line;
  if (!m.missing.length) return "You have everything";
  const names = m.missing.map((i) => (i.many ?? i.name).replace(/^tins? of |^loaves of /, "").replace(/^live |, boned$/g, ""));
  return `Buy ${names.length > 3 ? `${names.slice(0, 2).join(", ")} and ${names.length - 2} more` : list(names)}`;
}

export function RecipesTemplate({ kitchen: k = KITCHEN, recipes: given = RECIPES, getRecipes, defaultRecipe, defaultUnits = "metric", defaultHave = [], defaultCooking, defaultBasket = EMPTY_BASKET, storageKey = "su:two-rings", now: fixed, theme = "auto", className }: RecipesTemplateProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const home = useRef<HTMLHeadingElement>(null);
  const focusSoon = useFocusAfter();
  const at = (name: string) => (storageKey ? `${storageKey}:${name}` : null);

  /* ── The recipes ── */
  const [book, setBook] = useState<{ status: "loading" | "error" | "ready"; recipes: readonly Recipe[] }>({ status: getRecipes ? "loading" : "ready", recipes: [] });
  const [turn, setTurn] = useState(0);
  const read = useRef(getRecipes);
  useLayoutEffect(() => {
    read.current = getRecipes;
  });
  useEffect(() => {
    if (!read.current) return;
    let stale = false;
    read.current().then(
      (r) => !stale && setBook({ status: "ready", recipes: r }),
      () => !stale && setBook({ status: "error", recipes: [] }),
    );
    return () => {
      stale = true;
    };
  }, [turn]);
  const recipes = getRecipes ? book.recipes : given;

  /* ── What is remembered ── */
  const wish = useStored<Wish>(at("wish"), { minutes: null, people: k.people, have: defaultHave, units: defaultUnits }, isWish);
  const w = wish.value;
  const change = (next: Partial<Wish>) => wish.set((o) => ({ ...o, ...next }));
  const basket = useStored<Basket>(at("list"), defaultBasket, isBasket);
  const pot = useStored<Cooking | null>(at("cooking"), defaultCooking ?? null, isCooking);
  const c = pot.value;
  const now = useNow(!!c?.timers.length, fixed);
  const cookedRecipe = c ? recipes.find((r) => r.id === c.recipe) : undefined;
  const over = c && now !== null ? c.timers.filter((t) => t.ends <= now) : [];
  const alarm = useAlarm(over.map((t) => `${t.id} ${t.ends}`).join());
  const bar = useRef<HTMLDivElement>(null);

  /* ── Where you are ── */
  const [open, setOpen] = useState<string | null>(defaultRecipe ?? null);
  const [away, setAway] = useState(false);
  const [served, setServed] = useState<string | null>(null);
  const recipe = recipes.find((r) => r.id === open);
  const cooking = !!c && !!cookedRecipe && !away && now !== null;
  // A dinner begun this morning and never finished is over; its hob does not open again by itself.
  const old = !!c && now !== null && now - c.started > 8 * 3600000 && c.timers.every((t) => t.ends < now - 3600000);
  const setPot = pot.set;
  useEffect(() => {
    if (old) setPot(null);
  }, [old, setPot]);

  const top = () => requestAnimationFrame(() => root.current?.scrollIntoView({ block: "start" }));
  const show = (id: string | null) => {
    setOpen(id);
    setServed(null);
    top();
    focusSoon(() => (id ? title.current : home.current));
  };
  const cook = (r: Recipe) => {
    // One dinner at a time: another one that is on goes when this one starts, and the page asks before.
    setAway(false);
    if (c?.recipe !== r.id) pot.set(() => ({ recipe: r.id, people: w.people, step: 0, timers: [], runs: {}, started: Date.now() }));
    top();
  };
  const end = (finished: boolean) => {
    setServed(finished && c ? c.recipe : null);
    setOpen(c?.recipe ?? null);
    pot.set(null);
    top();
    focusSoon(() => title.current);
  };

  const matches = useMemo(() => findDishes(recipes, k, w), [recipes, k, w]);
  const fitting = matches.filter((m) => m.fits);
  const rest = matches.filter((m) => !m.fits);
  const best = fitting.length ? fitting : [];
  /* The best answer on the first ring, the next on the second: each in the main pan it needs. */
  const heroRings: Record<string, RingState> = {};
  k.rings.forEach((ring, i) => {
    const m = best[i];
    const main = m?.recipe.dishes[0];
    if (m && main) heroRings[ring.id] = { recipe: { ...m.recipe, dishes: [{ ...main, place: ring.id }] } };
  });
  const have = k.offer.filter((o) => w.have.includes(o.id));
  const onList = basket.value.dishes.length || basket.value.extras.length;
  const readyAt = useCallback((minutes: number) => (now === null ? null : new Intl.DateTimeFormat(w.units === "us" ? "en-US" : "en-GB", { hour: "numeric", minute: "2-digit" }).format(now + minutes * 60000)), [now, w.units]);
  const next = c && now !== null ? [...c.timers].sort((a, b) => a.ends - b.ends)[0] : undefined;
  const loading = !!getRecipes && book.status === "loading";
  const failed = !!getRecipes && book.status === "error";

  const card = (m: Match, dim?: boolean) => (
    <li key={m.recipe.id} className="min-w-0">
      <button type="button" onClick={() => show(m.recipe.id)} className={cn("group block w-full cursor-pointer rounded-[min(16px,calc(var(--radius,1rem)*99))] text-start", focusRing)}>
        <PanPicture recipe={m.recipe} people={Math.min(w.people, m.recipe.most)} className={cn("transition-transform duration-(--su-dur-slow) group-hover:-translate-y-1 motion-reduce:transition-none", dim && "opacity-55 saturate-50")} />
        <span className={cn(DISPLAY, "mt-3 block text-[19px] leading-tight text-balance")}>{m.recipe.name}</span>
        <span className="mt-1.5 block text-[15px] leading-snug text-muted-foreground">
          <strong className="font-semibold text-foreground">{minutesText(m.minutes)}.</strong> {verdict(m, w)}
        </span>
      </button>
    </li>
  );
  const grid = "mt-8 grid grid-cols-2 gap-x-5 gap-y-10 @min-[44rem]/rings:grid-cols-3 @min-[44rem]/rings:gap-x-10 @min-[70rem]/rings:grid-cols-4";
  const link = cn("rounded-sm underline-offset-[6px] hover:underline", focusRing);

  return (
    <div
      ref={root}
      data-palette="rings"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/rings min-h-full overflow-x-clip bg-background text-foreground [--display:var(--su-display,'Arial_Rounded_MT_Bold','Nunito','Varela_Round',ui-rounded,'Trebuchet_MS',sans-serif)]", theme === "dark" && "dark", className)}
    >
      <style>{CSS}</style>
      <MotionStyle />
      {cooking && c && cookedRecipe && now !== null ? (
        <main>
          <CookMode kitchen={k} recipe={cookedRecipe} cooking={c} now={now} units={w.units} alarm={alarm} kept={pot.kept && !!storageKey} onChange={(f) => pot.set((o) => (o ? f(o) : o))} onLeave={() => {
            setAway(true);
            show(null);
          }} onEnd={end} />
        </main>
      ) : (
        <>
          <div className="bg-(--hob) text-(--hob-ink) [--ring:var(--hob-ink)]">
            <header className={cn(WRAP, "flex flex-wrap items-center gap-x-6 gap-y-2 py-4 text-[15px]")}>
              <button type="button" onClick={() => show(null)} className={cn(DISPLAY, "me-auto flex cursor-pointer items-center gap-2.5 rounded-md text-[20px] leading-none", focusRing)}>
                <svg viewBox={`0 0 ${k.rings.length * 22} 22`} aria-hidden="true" className="h-[18px] w-auto" fill="none" stroke="currentColor" strokeWidth="5">
                  {k.rings.map((ring, i) => (
                    <circle key={ring.id} cx={11 + i * 22} cy="11" r="7.5" />
                  ))}
                </svg>
                {k.name}
              </button>
              <nav aria-label="Page" className="flex w-full gap-x-6 @min-[34rem]/rings:w-auto">
              <a href="#list" className={link}>
                Shopping list{onList ? ` (${basket.value.dishes.length + basket.value.extras.length})` : ""}
              </a>
              <a href="#kitchen" className={link}>
                {k.about.title}
              </a>
              </nav>
            </header>
          </div>

          {c && cookedRecipe && now !== null && (
            <div ref={bar} className={cn("sticky top-0 z-20", over.length ? "bg-(--alarm) text-(--alarm-ink) [--ring:var(--alarm-ink)]" : "bg-foreground text-background [--ring:var(--background)]")}>
              <div className={cn(WRAP, "flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-2.5 text-[15px]")}>
                <p className="min-w-0">
                  <strong className="font-semibold">{cookedRecipe.name}</strong> is on the hob. {next && (next.ends <= now ? `${next.label}: done.` : `${next.label}: ${clockText((next.ends - now) / 1000)}.`)}
                </p>
                <p role="alert" className="sr-only">
                  {over.map((t) => `${t.label}: time is up.`).join(" ")}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button data-back variant="secondary" size="lg" onClick={() => cook(cookedRecipe)}>
                    Back to cooking
                  </Button>
                  {alarm.blocked && (
                    <Button variant="secondary" size="lg" onClick={() => {
                      alarm.unlock();
                      focusSoon(() => bar.current?.querySelector<HTMLElement>("[data-back]"));
                    }}>
                      Turn the bell on
                    </Button>
                  )}
                  {next && over.includes(next) && (
                    <Button variant="secondary" size="lg" aria-label={`Turn off the timer for ${next.label}`} onClick={() => {
                      pot.set((o) => o && { ...o, timers: o.timers.filter((t) => t.id !== next.id) });
                      focusSoon(() => bar.current?.querySelector<HTMLElement>("[data-back]"));
                    }}>
                      OK
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}

          <main>
            {served && recipe && (
              <div className="bg-foreground text-background">
                <p role="status" className={cn(WRAP, "py-4 text-[16px]")}>
                  {recipe.name}, done. Eat while it’s hot. Was a ring still on? Look now.
                </p>
              </div>
            )}
            {recipe ? (
              <RecipePage
                key={recipe.id}
                kitchen={k}
                recipe={recipe}
                people={w.people}
                onPeople={(people) => change({ people })}
                units={w.units}
                onUnits={(units) => change({ units })}
                have={w.have}
                listed={basket.value.dishes.find((d) => d.recipe === recipe.id)}
                onList={(want) => basket.set((o) => (want.length ? putDish(o, recipe.id, w.people, want) : dropDish(o, recipe.id)))}
                onCook={() => cook(recipe)}
                cooking={c?.recipe === recipe.id}
                blockedBy={c && c.recipe !== recipe.id ? cookedRecipe?.name : undefined}
                readyAt={readyAt(minutesFor(recipe, w.people))}
                title={title}
                onBack={() => show(null)}
                onOpenList={() => root.current?.querySelector("#list")?.scrollIntoView({ block: "start" })}
              />
            ) : (
              <>
                <section aria-labelledby="home-title" className="bg-(--hob) text-(--hob-ink) [--ring:var(--hob-ink)]">
                  <div className={cn(WRAP, "grid gap-x-10 gap-y-6 pt-4 pb-10 @min-[60rem]/rings:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] @min-[60rem]/rings:pt-6")}>
                    <div className="min-w-0">
                      <h1 id="home-title" ref={home} tabIndex={-1} className={cn(DISPLAY, "text-[37px] leading-[1.04] text-balance outline-none @min-[44rem]/rings:text-[50px]")}>
                        {k.headline}
                      </h1>
                      <p className="mt-4 text-[16px] leading-relaxed">{k.lead}</p>
                      <fieldset className="mt-7">
                        <legend className="mb-1.5 text-[14px] font-semibold">How long have you got?</legend>
                        <SegmentedControl
                          aria-label="How long have you got?"
                          value={w.minutes === null ? "any" : String(w.minutes)}
                          onValueChange={(v) => change({ minutes: v === "any" ? null : Number(v) })}
                          options={[...k.times.map((t) => ({ value: String(t), label: `${t} min` })), { value: "any", label: "Any" }]}
                          className="w-full bg-(--well) text-foreground [--muted-foreground:var(--hob-ink)]"
                        />
                      </fieldset>
                      <div className="mt-4 grid gap-1.5 text-[14px] font-semibold">
                        <label htmlFor={`${uid}-count`} className="w-fit">
                          For how many?
                        </label>
                        <NumberField id={`${uid}-count`} size="lg" value={w.people} min={1} max={8} onValueChange={(n) => change({ people: n ?? k.people })} incrementLabel="One more person" decrementLabel="One person fewer" className="w-36 bg-background font-normal text-foreground" />
                      </div>
                    </div>
                    <div className="min-w-0 @min-[60rem]/rings:-me-4">
                      {loading ? (
                        <>
                          <Hob kitchen={k} people={w.people} rings={{}} />
                          <p role="status" className="mt-3 text-center text-[16px]">
                            Getting the pans out.
                          </p>
                        </>
                      ) : failed ? (
                        <>
                          <Hob kitchen={k} people={w.people} rings={{}} />
                          <div role="alert" className="mt-3 text-center text-[16px]">
                            <p>The recipes didn’t load. Your list and your timers are still here.</p>
                            <Button size="lg" className="mt-3" onClick={() => {
                              setBook({ status: "loading", recipes: [] });
                              setTurn((n) => n + 1);
                              focusSoon(() => home.current);
                            }}>
                              Try again
                            </Button>
                          </div>
                        </>
                      ) : (
                        <>
                          <Hob kitchen={k} people={w.people} rings={heroRings} className={k.rings.length > 1 ? undefined : "mx-auto max-w-[30rem]"}>
                            {k.rings.map((ring, i) =>
                              best[i] ? <button key={ring.id} type="button" tabIndex={-1} aria-hidden="true" onClick={() => show(best[i]!.recipe.id)} style={{ left: `${(i * 100) / k.rings.length}%`, width: `${100 / k.rings.length}%` }} className="absolute inset-y-0 cursor-pointer" /> : null,
                            )}
                          </Hob>
                          {best.length ? (
                            <ul className="mt-1 flex">
                              {k.rings.map((ring, i) => {
                                const m = best[i];
                                return (
                                  <li key={ring.id} className="min-w-0 flex-1 px-2 text-center">
                                    {m ? (
                                      <button type="button" onClick={() => show(m.recipe.id)} className={cn("cursor-pointer rounded-md px-2 py-1 underline-offset-4 hover:underline", focusRing)}>
                                        <span className={cn(DISPLAY, "block text-[17px] leading-tight text-balance @min-[44rem]/rings:text-[22px]")}>{m.recipe.name}</span>
                                        <span className="mt-1 block text-[14.5px] leading-snug">
                                          {minutesText(m.minutes)}
                                          {have.length > 0 && `. ${verdict(m, w)}`}
                                        </span>
                                      </button>
                                    ) : (
                                      <p className="px-2 py-1 text-[15px]">Nothing else fits.</p>
                                    )}
                                  </li>
                                );
                              })}
                            </ul>
                          ) : (
                            <div className="mt-2 text-center">
                              <p className={cn(DISPLAY, "text-[20px] leading-tight text-balance")}>Nothing I make fits all of that.</p>
                              <p className="mt-2 text-[16px]">
                                {rest[0] && `${rest[0].recipe.name} comes closest: ${minutesText(rest[0].minutes)}. `}
                                <button type="button" onClick={() => {
                                  change({ minutes: null, have: [], people: Math.min(w.people, Math.max(...recipes.map((r) => r.most))) });
                                  focusSoon(() => home.current);
                                }} className={cn("cursor-pointer rounded-sm font-semibold underline underline-offset-4", focusRing)}>
                                  Start over
                                </button>
                              </p>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </section>

                {!loading && !failed && (
                  <section aria-labelledby="have-title" className={cn(WRAP, "pt-12 pb-16 @min-[44rem]/rings:pt-16 @min-[44rem]/rings:pb-20")}>
                    <h2 id="have-title" className={cn(DISPLAY, "text-[30px] leading-tight @min-[44rem]/rings:text-[40px]")}>
                      {k.haveTitle}
                    </h2>
                    <p className="mt-3 max-w-[68ch] text-[16px] leading-relaxed text-muted-foreground">{k.shelfText}</p>
                    <ChipGroup label="What you have" options={k.offer.map((o) => ({ value: o.id, label: o.label }))} value={w.have} onValueChange={(h) => change({ have: h })} className="mt-5 max-w-[60rem]" />
                    <p role="status" className="mt-8 border-t border-border pt-5 text-[17px] leading-relaxed">
                      <strong className="font-semibold">{fitting.length === 0 ? "None of them fit" : `${fitting.length} of ${recipes.length} fit`}</strong>
                      {`, for ${w.people}${w.minutes ? ` in ${w.minutes} minutes` : ""}${have.length ? `, using ${have.length > 3 ? "what you have" : list(have.map((h) => h.label.toLowerCase()))}` : ""}. All drawn to the same scale.`}
                    </p>
                    {fitting.length > 0 && <ul className={grid}>{fitting.map((m) => card(m))}</ul>}
                    {rest.length > 0 && (
                      <>
                        <h3 className={cn(DISPLAY, "mt-14 text-[22px]")}>The others</h3>
                        <ul className={grid}>{rest.map((m) => card(m, true))}</ul>
                      </>
                    )}
                  </section>
                )}
              </>
            )}

            {!loading && !failed && <ShoppingList recipes={recipes} basket={basket.value} onBasket={basket.set} units={w.units} kept={basket.kept && !!storageKey} onOpen={show} />}

            <section id="kitchen" aria-labelledby="kitchen-title" className={cn(WRAP, "grid gap-x-16 gap-y-6 py-14 @min-[44rem]/rings:py-20 @min-[60rem]/rings:grid-cols-[22rem_minmax(0,1fr)]")}>
              <h2 id="kitchen-title" className={cn(DISPLAY, "text-[30px] leading-tight @min-[44rem]/rings:text-[40px]")}>
                {k.about.title}
              </h2>
              <div className="max-w-[64ch] space-y-4 text-[17px] leading-relaxed">
                {k.about.text.map((t) => (
                  <p key={t}>{t}</p>
                ))}
                <p>
                  <a href={`mailto:${k.contact.email}`} className={cn("rounded-sm font-semibold underline underline-offset-4", focusRing)}>
                    {k.contact.label}
                  </a>
                </p>
              </div>
            </section>
          </main>
        </>
      )}
    </div>
  );
}
