"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle, SwapText } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { Input } from "@/components/ui/some-uiux/input";
import { Popover } from "@/components/ui/some-uiux/popover";
import { addWorkingDays, badSign, brokenRules, changesBetween, chosenIn, decodeChoice, encodeChoice, leadOf, linesOf, matches, nearestChoice, priceOf, settle, whole, withPick, type ConfigChoice, type ConfigGroup, type ConfigLine, type ConfigOption, type ConfigRule, type ConfigTextGroup } from "./product-configurator-utils";

export * from "./product-configurator-utils";

/** One sheet of the picture. They lie over each other in order, all the same size. */
export interface ConfigLayer {
  id: string;
  /** When it shows. Left out: always. Same shape as the `not` of a rule. */
  when?: ConfigRule["not"];
  /** A transparent image of the whole picture. */
  src?: string;
  /** Or your own drawing, which gets the choice: an SVG, the engraved words. */
  render?: (choice: ConfigChoice) => ReactNode;
}

export interface ConfigResult {
  choice: ConfigChoice;
  /** In minor units. */
  price: number;
  lines: ConfigLine[];
  /** Working days until it is ready. */
  days: number;
  code: string;
}

export interface ProductConfiguratorProps {
  /** Name of the product. */
  name: string;
  description?: ReactNode;
  groups: readonly ConfigGroup[];
  /** What does not go together, and why. */
  rules?: readonly ConfigRule[];
  layers: readonly ConfigLayer[];
  /** Price of the product before any option, in minor units. */
  basePrice: number;
  /** Working days until it is ready when no option takes longer. Default 2. */
  baseDays?: number;
  /** What is chosen. Pass it with onChange, or leave it out and the component keeps it. */
  value?: ConfigChoice;
  /** The first choice, whole or in part. One that arrives after the page is taken up as long as nothing was changed. */
  defaultValue?: ConfigChoice;
  onChange?: (result: ConfigResult) => void;
  /** Puts it in the cart. Return a promise: the button waits for it and says when it failed. Without it there is no button. */
  onAdd?: (result: ConfigResult) => void | Promise<unknown>;
  addLabel?: string;
  addedLabel?: string;
  /** ISO 4217 code. Default "EUR". */
  currency?: string;
  locale?: string;
  /** Today, for the day it is ready. Default the clock, read after mount. */
  now?: Date | number;
  /** Width by height of the picture, as CSS writes it. Default "4 / 3". */
  ratio?: string;
  className?: string;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const NONE: never[] = [];
const START: ConfigChoice = {};
const listed = (names: string[], and = "and") => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} ${and} ${names.at(-1)}`);

interface Refusal {
  group: string;
  option: string;
}

export function ProductConfigurator({
  name,
  description,
  groups,
  rules = NONE,
  layers,
  basePrice,
  baseDays = 2,
  value,
  defaultValue = START,
  onChange,
  onAdd,
  addLabel = "Add to cart",
  addedLabel = "In the cart",
  currency = "EUR",
  locale = "en-GB",
  now,
  ratio = "4 / 3",
  className,
}: ProductConfiguratorProps) {
  const uid = useId();
  const [own, setOwn] = useState<{ choice: ConfigChoice; from: ConfigChoice; touched: boolean }>({ choice: defaultValue, from: defaultValue, touched: false });
  if (value === undefined && !own.touched && own.from !== defaultValue) setOwn({ choice: defaultValue, from: defaultValue, touched: false });
  // Whatever comes in, what is shown is a combination that exists.
  const given = value ?? own.choice;
  const choice = useMemo(() => settle(groups, rules, given), [groups, rules, given]);

  const money = useMemo(() => {
    const f = new Intl.NumberFormat(locale, { style: "currency", currency, trailingZeroDisplay: "stripIfInteger" } as Intl.NumberFormatOptions);
    const unit = 10 ** (f.resolvedOptions().maximumFractionDigits ?? 2);
    return (minor: number) => f.format(minor / unit).replace(/\s/g, " ");
  }, [locale, currency]);
  const signed = (minor: number) => `${minor < 0 ? "−" : "+"}${money(Math.abs(minor))}`;

  const resultOf = (c: ConfigChoice): ConfigResult => ({ choice: c, price: priceOf(groups, c, basePrice), lines: linesOf(groups, c), days: leadOf(groups, c, baseDays).days, code: encodeChoice(groups, c) });
  const result = resultOf(choice);
  const lead = leadOf(groups, choice, baseDays);

  const [refused, setRefused] = useState<Refusal | null>(null);
  const [said, setSaid] = useState("");
  // It is about the choice it was pressed for: another one, also one from outside, starts afresh.
  const [pressed, setPressed] = useState<{ code: string; step: "adding" | "added" | "failed" } | null>(null);
  const cart = pressed?.code === result.code ? pressed.step : "idle";
  const turn = useRef(0);
  const change = (next: ConfigChoice) => {
    // What was put in the cart is no longer what is shown.
    turn.current++;
    setPressed(null);
    setRefused(null);
    setSaid("");
    if (value === undefined) setOwn((o) => ({ ...o, choice: next, touched: true }));
    onChange?.(resultOf(next));
  };

  const [today, setToday] = useState<number>();
  useEffect(() => {
    if (now !== undefined) return;
    const t = setTimeout(() => setToday(Date.now()), 0);
    return () => clearTimeout(t);
  }, [now]);
  const at = now !== undefined ? Number(now) : today;
  const readyDay = at === undefined ? null : new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(addWorkingDays(new Date(at), lead.days));

  /** What stands in the way of an option: it is sold out, or rules it would break. */
  const against = (g: ConfigGroup, o: ConfigOption) => {
    if (o.soldOut) return { soldOut: o.soldOut, rules: NONE as ConfigRule[] };
    const next = withPick(groups, choice, g.id, o.id);
    const broken = brokenRules(next, rules);
    return broken.length ? { soldOut: undefined, rules: broken } : null;
  };
  /** "160 cm and the drawer": what is chosen now that a rule is about, without the group it was asked from. */
  const others = (r: ConfigRule, group: string) =>
    Object.keys(r.not)
      .filter((id) => id !== group)
      .flatMap((id) => {
        const g = groups.find((x) => x.id === id);
        if (!g) return [];
        if (g.kind === "text") return [g.label.toLowerCase()];
        const want = r.not[id]!;
        const named = typeof want === "string" ? [want] : want;
        return g.options.filter((o) => chosenIn(choice, id).includes(o.id) && (named.includes(o.id) || named.includes("*"))).map((o) => o.label);
      });

  const pick = (g: ConfigGroup, o: ConfigOption) => {
    const on = chosenIn(choice, g.id).includes(o.id);
    if (on && g.kind !== "many") return setRefused(null);
    const why = on ? null : against(g, o);
    if (why) {
      setSaid(whyNot(g, o, why).join(" "));
      return setRefused({ group: g.id, option: o.id });
    }
    change(withPick(groups, choice, g.id, o.id));
  };

  /** The way to `near`, in words and in money, as a button. `word` is what it is for, `focus` the id of what to go to after. */
  const offer = (g: ConfigGroup, word: string, near: ConfigChoice, next: ConfigChoice, focus: string) => {
    const swaps = changesBetween(groups, choice, near).filter((c) => c.group !== g.id);
    const gone = swaps.filter((c) => !c.to.length).flatMap((c) => (groups.find((x) => x.id === c.group)?.kind === "text" ? [groups.find((x) => x.id === c.group)!.label.toLowerCase()] : c.from));
    const come = swaps.flatMap((c) => c.to);
    const gap = priceOf(groups, near, 0) - priceOf(groups, choice, 0);
    return (
      <Button variant="secondary" size="sm" className="h-auto min-h-7 max-w-full justify-self-start py-1 text-start whitespace-normal pointer-coarse:min-h-10" onClick={() => { change(next); requestAnimationFrame(() => document.getElementById(focus)?.focus()); }}>
        <span>
          Take {word}
          {come.length > 0 && ` with ${listed(come)}`}
          {gone.length > 0 && `${come.length ? "," : ""} without ${listed(gone, "or")}`}
          {gap !== 0 && <span className="font-normal text-muted-foreground tabular-nums">, {gap > 0 ? `${money(gap)} more` : `${money(-gap)} less`}</span>}
        </span>
      </Button>
    );
  };
  /** "not with 160 cm". A rule that names only the option itself shuts it out altogether. */
  const clash = (g: ConfigGroup, broken: readonly ConfigRule[]) => {
    const names = [...new Set(broken.flatMap((r) => others(r, g.id)))];
    return names.length ? `with ${listed(names)}` : "";
  };
  const whyNot = (g: ConfigGroup, o: ConfigOption, why: NonNullable<ReturnType<typeof against>>) => [why.soldOut ? `${o.label} is sold out.` : clash(g, why.rules) ? `${o.label} does not go ${clash(g, why.rules)}.` : `${o.label} cannot be had.`, why.soldOut ?? why.rules.map((r) => r.because).join(" ")] as const;
  const refusal = (g: ConfigGroup) => {
    if (refused?.group !== g.id || g.kind === "text") return null;
    const o = g.options.find((x) => x.id === refused.option);
    const why = o && against(g, o);
    if (!o || !why) return null;
    const near = why.soldOut ? null : nearestChoice(groups, rules, withPick(groups, choice, g.id, o.id), g.id);
    const [what, because] = whyNot(g, o, why);
    return (
      <div className="grid gap-2 rounded-[min(12px,calc(var(--radius,1rem)*99))] border border-border bg-[color-mix(in_srgb,var(--muted)_45%,transparent)] p-3 text-[13px] leading-snug">
        <p>
          <span className="font-medium">{what}</span> <span className="text-muted-foreground">{because}</span>
        </p>
        {near
          ? offer(g, o.label, near, near, `${uid}-${g.id}-${o.id}`)
          : !why.soldOut && <p className="text-muted-foreground">There is no combination with it at the moment.</p>}
      </div>
    );
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>, g: ConfigGroup) => {
    if (g.kind === "text" || g.kind === "many") return;
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const all = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-option]")];
    const turned = getComputedStyle(e.currentTarget).direction === "rtl" && e.key.match(/Left|Right/) ? -step : step;
    const next = (all.indexOf(e.target as HTMLElement) + turned + all.length) % all.length;
    all[next]?.focus();
    // As with any radio group the arrows also pick, but only what can be had. The rest explains itself on Space.
    const o = g.options[next]!;
    if (!against(g, o)) pick(g, o);
  };

  /* ── Words ── */
  const wrong = groups.flatMap((g) => {
    if (g.kind !== "text") return [];
    const bad = badSign(g, String(choice[g.id] ?? ""));
    return bad ? [{ id: g.id, text: bad.trim() ? `${bad} cannot be made. Please leave it out.` : "That sign cannot be made. Please leave it out." }] : [];
  });
  /** Words that a rule does not allow with the rest. The field explains it and stays empty. */
  const noWords = (g: ConfigGroup) => brokenRules({ ...choice, [g.id]: "x" }, rules);

  const add = async () => {
    if (!onAdd || cart === "adding") return;
    if (wrong[0]) return document.getElementById(`${uid}-${wrong[0].id}`)?.focus();
    const mine = ++turn.current;
    const { code } = result;
    setPressed({ code, step: "adding" });
    try {
      await onAdd(result);
      if (mine === turn.current) setPressed({ code, step: "added" });
    } catch {
      if (mine === turn.current) setPressed({ code, step: "failed" });
    }
  };

  const summary = result.lines.map((l) => l.value).join(", ");
  const optionButton = (g: ConfigGroup & { options: readonly ConfigOption[] }, o: ConfigOption, look: "swatch" | "chip" | "row") => {
    const on = chosenIn(choice, g.id).includes(o.id);
    const no = on ? null : against(g, o);
    const many = g.kind === "many";
    const add = whole(o.add) ? signed(whole(o.add)) : "";
    const note = no ? (no.soldOut ? "sold out" : clash(g, no.rules) ? `not ${clash(g, no.rules)}` : "not to be had") : "";
    const first = !chosenIn(choice, g.id).length && g.options[0] === o;
    return (
      <button
        key={o.id}
        type="button"
        id={`${uid}-${g.id}-${o.id}`}
        role={many ? "checkbox" : "radio"}
        aria-checked={on}
        aria-label={look === "swatch" ? [o.label, add, note].filter(Boolean).join(", ") : undefined}
        title={look === "swatch" ? o.label : undefined}
        tabIndex={many || on || first ? 0 : -1}
        data-option={o.id}
        onClick={() => pick(g, o)}
        className={cn(
          "relative cursor-pointer transition-[box-shadow,background-color,color] duration-(--su-dur-fast) motion-reduce:transition-none",
          focusRing,
          look === "swatch" && ["size-8 rounded-full pointer-coarse:size-10", on ? "shadow-[0_0_0_2px_var(--card),0_0_0_4px_var(--su-accent,var(--primary))]" : "shadow-[0_0_0_2px_var(--card),0_0_0_3px_var(--border)] hover:shadow-[0_0_0_2px_var(--card),0_0_0_3px_var(--muted-foreground)]", "focus-visible:outline-offset-4"],
          look !== "swatch" && [
            "flex min-w-0 text-start",
            look === "chip" ? "min-h-9 items-center gap-2 rounded-[min(10px,calc(var(--radius,1rem)*99))] px-3 py-1.5 text-[13px] font-medium pointer-coarse:min-h-11" : "w-full items-start gap-3 rounded-[min(12px,calc(var(--radius,1rem)*99))] px-3.5 py-3 text-[13.5px]",
            on
              ? "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_5%,var(--card))] shadow-[inset_0_0_0_1.5px_var(--su-accent,var(--primary))]"
              : no
                ? "text-muted-foreground outline-1 -outline-offset-1 outline-[color-mix(in_srgb,var(--foreground)_32%,transparent)] outline-dashed hover:bg-[color-mix(in_srgb,var(--muted)_45%,transparent)]"
                : "bg-card shadow-[inset_0_0_0_1px_var(--border)] hover:bg-[color-mix(in_srgb,var(--muted)_45%,var(--card))]",
          ],
        )}
        style={look === "swatch" ? { background: o.swatch } : undefined}
      >
        {look === "swatch" ? (
          no && (
            // A line across, light over dark, so it shows on any colour.
            <svg viewBox="0 0 32 32" aria-hidden="true" className="absolute inset-0 size-full">
              <path d="M5 27 27 5" stroke="var(--background)" strokeWidth="4" />
              <path d="M5 27 27 5" stroke="var(--foreground)" strokeWidth="1.5" />
            </svg>
          )
        ) : (
          <>
            {many && (
              <span aria-hidden="true" className={cn("mt-px grid size-4 flex-none place-items-center rounded-[5px]", on ? "bg-(--su-accent,var(--primary)) text-(--su-accent-foreground,var(--primary-foreground))" : "shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_24%,transparent)]")}>
                {on && (
                  <svg {...S} strokeWidth={2.25} className="size-3">
                    <path d="m3.5 8.5 3 3 6-7" />
                  </svg>
                )}
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className={cn("block [overflow-wrap:anywhere]", look === "row" && "font-medium")}>{o.label}</span>
              {(o.description || (look === "row" && no)) && <span className="mt-0.5 block text-[12.5px] leading-snug font-normal text-muted-foreground">{no ? note.charAt(0).toUpperCase() + note.slice(1) : o.description}</span>}
              {look === "chip" && no && <span className="sr-only">, {note}</span>}
            </span>
            {add && <bdi dir="ltr" className="flex-none text-[12.5px] font-normal text-muted-foreground tabular-nums">{add}</bdi>}
          </>
        )}
      </button>
    );
  };

  return (
    <section data-slot="product-configurator" aria-label={name} className={cn("@container w-full min-w-0", className)}>
      <MotionStyle />
      <span role="status" className="sr-only">
        {said}
      </span>
      <div className="grid items-start gap-5 rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xs @2xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] @2xl:gap-8 @2xl:p-6">
        {/* On a wide screen the picture and the price stay in sight while the options scroll. On a phone the price comes last. */}
        <div className="@max-2xl:contents @2xl:sticky @2xl:top-[calc(var(--su-sticky-top,0px)+1.5rem)] @2xl:grid @2xl:gap-5">
          <div className="order-1 min-w-0">
            <div role="img" aria-label={[name, summary].filter(Boolean).join(": ")} className="relative overflow-hidden rounded-[min(16px,calc(var(--radius,1rem)*99))] bg-[color-mix(in_srgb,var(--muted)_60%,transparent)]" style={{ aspectRatio: ratio }}>
              {layers.map((l) => {
                const shown = !l.when || matches(choice, l.when);
                return (
                  <div key={l.id} aria-hidden="true" className={cn("absolute inset-0 transition-opacity duration-(--su-dur-slow) motion-reduce:transition-none [&>img]:size-full [&>img]:object-contain [&>svg]:size-full", !shown && "opacity-0")}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- layers are the caller's own files, in any app */}
                    {l.src ? <img src={l.src} alt="" draggable={false} /> : l.render?.(choice)}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="order-3 grid min-w-0 gap-4 @max-2xl:border-t @max-2xl:border-border @max-2xl:pt-4">
            <div role="status" className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="text-[26px] leading-tight font-semibold tracking-[-0.02em] tabular-nums">
                <SwapText value={result.price}>{money(result.price)}</SwapText>
              </p>
              <p className="text-[13px] text-muted-foreground">
                Ready in {lead.days === 1 ? "1 working day" : `${lead.days} working days`}
                {readyDay && <span className="text-foreground">, {readyDay}</span>}
              </p>
            </div>
            {lead.because && <p className="-mt-3 text-[12.5px] text-muted-foreground">Longest to make: {lead.because}.</p>}
            <Lines name={name} base={whole(basePrice)} lines={result.lines} total={result.price} money={money} signed={signed} />
            <div className="flex flex-wrap items-center gap-2">
              {onAdd && (
                <Button
                  size="lg"
                  className="min-w-40 flex-1"
                  loading={cart === "adding"}
                  onClick={() => void add()}
                  icon={
                    cart === "added" ? (
                      <svg {...S}>
                        <path d="m3.25 8.5 3.25 3 6.25-6.75" />
                      </svg>
                    ) : undefined
                  }
                >
                  {cart === "added" ? addedLabel : addLabel}
                </Button>
              )}
              <Share
                code={result.code}
                onUse={(text) => {
                  const found = decodeChoice(groups, text);
                  if (!found) return null;
                  const next = settle(groups, rules, found);
                  change(next);
                  // Something may have sold out or stopped going together since the code was made.
                  const moved = changesBetween(groups, { ...next, ...found }, next).flatMap((c) => c.from);
                  return moved.length ? `This is your choice. ${listed(moved)} can no longer be had this way, so we took the nearest.` : "This is your choice.";
                }}
              />
            </div>
            <span role="status" className="sr-only">
              {cart === "added" ? `${addedLabel}: ${name}, ${summary}` : ""}
            </span>
            {cart === "failed" && (
              <p role="alert" className="-mt-2 text-[13px] text-red-700 dark:text-red-300">
                That did not work. Your choice is still here, please try again.
              </p>
            )}
          </div>
        </div>

        <div className="order-2 grid min-w-0 gap-6">
          <div>
            <h3 className="text-[18px] leading-snug font-semibold tracking-[-0.01em] text-balance">{name}</h3>
            {description && <p className="mt-1 text-[13.5px] leading-relaxed text-pretty text-muted-foreground">{description}</p>}
          </div>
          {groups.map((g, at) => {
            const label = `${uid}-${at}-l`;
            if (g.kind === "text") {
              const text = String(choice[g.id] ?? "");
              const error = wrong.find((w) => w.id === g.id)?.text;
              const no = noWords(g);
              const near = no.length ? nearestChoice(groups, rules, { ...choice, [g.id]: "x" }, g.id) : null;
              return (
                <div key={g.id} className="grid gap-2">
                  <div className="flex items-baseline justify-between gap-4">
                    <label htmlFor={`${uid}-${g.id}`} className="text-[13.5px] font-semibold">
                      {g.label}
                    </label>
                    {whole(g.add) !== 0 && <bdi dir="ltr" className="text-[12.5px] text-muted-foreground tabular-nums">{signed(whole(g.add))}</bdi>}
                  </div>
                  <Words id={`${uid}-${g.id}`} group={g} value={text} blocked={no.length > 0} invalid={!!error} onChange={(words) => change({ ...choice, [g.id]: words })} />
                  <p id={`${uid}-${g.id}-d`} role={error ? "alert" : undefined} className={cn("text-[12.5px] leading-snug empty:hidden", error ? "text-red-700 dark:text-red-300" : "text-muted-foreground")}>
                    {error ?? (no.length ? `${clash(g, no) ? `Not ${clash(g, no)}. ` : ""}${no.map((r) => r.because).join(" ")}` : g.hint)}
                  </p>
                  {near && offer(g, g.label.toLowerCase(), near, { ...near, [g.id]: "" }, `${uid}-${g.id}`)}
                </div>
              );
            }
            const look = g.options.every((o) => o.swatch) ? "swatch" : g.kind === "many" || g.options.some((o) => o.description) ? "row" : "chip";
            const names = g.options.filter((o) => chosenIn(choice, g.id).includes(o.id)).map((o) => o.label);
            return (
              <div key={g.id} className="grid gap-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h4 id={label} className="text-[13.5px] font-semibold">
                    {g.label}
                  </h4>
                  {look === "swatch" && <span className="text-[13px] text-muted-foreground">{names[0]}</span>}
                </div>
                {g.hint && <p className="-mt-1.5 text-[12.5px] leading-snug text-muted-foreground">{g.hint}</p>}
                <div role={g.kind === "many" ? "group" : "radiogroup"} aria-labelledby={label} onKeyDown={(e) => onKeyDown(e, g)} className={cn("flex flex-wrap", look === "swatch" ? "gap-3 p-1" : "gap-2")}>
                  {g.options.map((o) => optionButton(g, o, look))}
                </div>
                {refusal(g)}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** The words for the product. While an input method is at work the text may be too long for a moment; it is cut when the word is settled. */
function Words({ id, group, value, blocked, invalid, onChange }: { id: string; group: ConfigTextGroup; value: string; blocked: boolean; invalid: boolean; onChange: (words: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const cut = (s: string) => [...s].slice(0, group.maxLength).join("");
  return (
    <Input
      id={id}
      size="lg"
      autoComplete="off"
      placeholder={group.placeholder}
      disabled={blocked}
      invalid={invalid}
      aria-describedby={`${id}-d`}
      value={draft ?? value}
      onChange={(e) => {
        if ((e.nativeEvent as InputEvent).isComposing) return setDraft(e.target.value);
        setDraft(null);
        onChange(cut(e.target.value));
      }}
      onCompositionEnd={(e) => {
        setDraft(null);
        onChange(cut(e.currentTarget.value));
      }}
      trailing={
        <span className="text-[12px] text-muted-foreground tabular-nums">
          {[...value].length}/{group.maxLength}
        </span>
      }
    />
  );
}

/** What the price is made of, folded away until somebody asks. */
function Lines({ name, base, lines, total, money, signed }: { name: string; base: number; lines: ConfigLine[]; total: number; money: (n: number) => string; signed: (n: number) => string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="-mt-1 text-[13px]">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className={cn("-ms-1 flex min-h-7 cursor-pointer items-center gap-1.5 rounded-md px-1 text-muted-foreground hover:text-foreground pointer-coarse:min-h-10", focusRing)}>
        What the price is made of
        <svg {...S} className={cn("size-3.5 flex-none transition-transform duration-(--su-dur) motion-reduce:transition-none", open && "rotate-180")}>
          <path d="m4 6.25 4 4 4-4" />
        </svg>
      </button>
      <div id={id}>
        <Fold open={open}>
          <dl className="grid gap-1.5 pt-2 tabular-nums">
            <div className="flex justify-between gap-4">
              <dt className="min-w-0">{name}</dt>
              <dd className="flex-none">{money(base)}</dd>
            </div>
            {lines.map((l, i) => (
              <div key={`${l.group}-${i}`} className="flex justify-between gap-4 text-muted-foreground">
                <dt className="min-w-0 [overflow-wrap:anywhere]">
                  {l.label}: {l.value}
                </dt>
                <dd className="flex-none">{l.amount ? <bdi dir="ltr">{signed(l.amount)}</bdi> : "Included"}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-4 border-t border-border pt-1.5 font-semibold">
              <dt>Total</dt>
              <dd>{money(total)}</dd>
            </div>
          </dl>
        </Fold>
      </div>
    </div>
  );
}

function Share({ code, onUse }: { code: string; onUse: (text: string) => string | null }) {
  const id = useId();
  const [text, setText] = useState("");
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);
  const use = () => {
    if (!text.trim()) return;
    const answer = onUse(text.trim());
    setSaid(answer === null ? { ok: false, text: "This is not a code for this product. Check it for a missing sign." } : { ok: true, text: answer });
    if (answer === null) return;
    setText("");
    // The button is switched off with the field empty, and would drop the focus.
    document.getElementById(id)?.focus({ preventScroll: true });
  };
  return (
    <Popover
      aria-label="Share this choice"
      align="end"
      className="w-[min(320px,calc(100vw-24px))] p-4"
      onOpenChange={() => {
        setSaid(null);
        setText("");
      }}
      trigger={
        <Button variant="secondary" size="lg">
          Share
        </Button>
      }
    >
      <div className="grid gap-4 text-[13px]">
        <div>
          <p className="text-muted-foreground">This code brings your choice back, on any device.</p>
          <div className="mt-2 flex items-center justify-between gap-2 rounded-[min(10px,calc(var(--radius,1rem)*99))] bg-muted py-1.5 ps-3 pe-1.5">
            <code dir="ltr" className="min-w-0 font-mono text-[14px] font-medium [overflow-wrap:anywhere]">
              {code}
            </code>
            <CopyButton iconOnly variant="ghost" size="sm" label="Copy the code" value={code} />
          </div>
        </div>
        <div className="grid gap-1.5 border-t border-border pt-3">
          <label htmlFor={id} className="font-medium">
            Have a code?
          </label>
          <div className="flex gap-2">
            <Input
              id={id}
              dir="ltr"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="min-w-0 flex-1 font-mono"
              value={text}
              invalid={said?.ok === false}
              aria-describedby={`${id}-s`}
              onChange={(e) => {
                setText(e.target.value);
                setSaid(null);
              }}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || e.nativeEvent.isComposing || e.keyCode === 229) return;
                e.preventDefault();
                use();
              }}
            />
            <Button variant="secondary" disabled={!text.trim()} onClick={use}>
              Use
            </Button>
          </div>
          <p id={`${id}-s`} role="status" className={cn("leading-snug empty:hidden", said?.ok ? "text-muted-foreground" : "text-red-700 dark:text-red-300")}>
            {said?.text}
          </p>
        </div>
      </div>
    </Popover>
  );
}

export default ProductConfigurator;
