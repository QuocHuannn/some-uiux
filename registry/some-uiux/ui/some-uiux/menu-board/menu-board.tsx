"use client";
/** @registry name="menu-board" type="ui" title="Menu Board" description="A menu to read from across the counter: dishes in groups with dotted leaders and prices in one column, one price or one per size, dietary marks with a key, notes and allergens. A dish that runs out is struck through where it stands. Painted tin, chalk on slate, or plain paper that follows your theme." */

/**
 * Adapted from RinNguyens/senui (MIT, Copyright (c) 2026 Nguyễn Văn Rin) components/menu-board.tsx at 91eea5d.
 *
 * Kept from the source: the painted and the chalk look, the noise filter that roughens the lettering, the brush stroke
 * through a dish that is sold out. Changed: groups, notes, allergens, dietary marks with a key and prices per size; Intl
 * prices; a plain look on the theme's tokens; no handwriting fonts; the stroke is drawn through the name and the price when
 * a dish sells out while the board is up, on every line of a long name; long names wrap with the leader running on from
 * their last word, and every price stays on one edge (the source tilts each line, which pulls the prices out of true).
 */

import { Fragment, useId, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

export interface MenuBoardItem {
  /** Stable key. Default the name. */
  id?: string;
  name: string;
  /** What is on the plate. */
  description?: string;
  /** One price, or one per size in the order of the group's `sizes`; null where a size is not made. */
  price: number | readonly (number | null)[];
  /** Keys of `marks`. */
  marks?: readonly string[];
  /** Allergens, in words: ["milk", "nuts"]. */
  contains?: readonly string[];
  soldOut?: boolean;
}

export interface MenuBoardGroup {
  id: string;
  title?: string;
  /** A line under the title: "until 11:30", "with rice or bread". */
  note?: string;
  /** Column heads when dishes have a price per size. */
  sizes?: readonly string[];
  items: readonly MenuBoardItem[];
}

export interface MenuBoardMark {
  /** One or two letters: "V", "GF". */
  short: string;
  label: string;
}

export const MENU_MARKS: Record<string, MenuBoardMark> = {
  vegetarian: { short: "V", label: "Vegetarian" },
  vegan: { short: "VG", label: "Vegan" },
  glutenFree: { short: "GF", label: "Gluten free" },
  spicy: { short: "S", label: "Spicy" },
};

export interface MenuBoardProps {
  title: string;
  /** Next to the title in smaller letters: a date, the hours. */
  subtitle?: string;
  groups: readonly MenuBoardGroup[];
  /** "paper" follows the theme; "painted" and "chalk" are objects and look the same in light and dark. Default "paper". */
  look?: "paper" | "painted" | "chalk";
  /** ISO 4217 code. */
  currency: string;
  locale?: string;
  /** Replaces the price format: `(n) => `${n / 1000}k``. */
  formatPrice?: (price: number) => string;
  marks?: Record<string, MenuBoardMark>;
  /** Two columns of groups when there is room. Default false. */
  columns?: boolean;
  soldOutLabel?: string;
  /** Before the allergens of a dish. Default "Contains". */
  containsLabel?: string;
  /** Read out where a size has no price. Default "not made in this size". */
  notMadeLabel?: string;
  /** Under the menu: service, water, who to ask about allergies. */
  footer?: ReactNode;
  className?: string;
  /** `--su-menu-board`, `--su-menu-ink`, `--su-menu-soft` and `--su-menu-accent` recolour the painted and chalk looks. */
  style?: CSSProperties;
}

/* The boards are things, like a photo of one, so they carry their own colours instead of the page's. */
const LOOK: Record<NonNullable<MenuBoardProps["look"]>, CSSProperties> = {
  paper: { "--su-menu-ink": "var(--card-foreground)", "--su-menu-soft": "var(--muted-foreground)", "--su-menu-accent": "var(--card-foreground)" } as CSSProperties,
  painted: { "--su-menu-board": "oklch(0.925 0.058 95)", "--su-menu-ink": "oklch(0.36 0.125 262)", "--su-menu-soft": "oklch(0.42 0.09 262)", "--su-menu-accent": "oklch(0.49 0.185 29)" } as CSSProperties,
  chalk: { "--su-menu-board": "oklch(0.3 0.018 165)", "--su-menu-ink": "oklch(0.955 0.012 95)", "--su-menu-soft": "oklch(0.83 0.015 120)", "--su-menu-accent": "oklch(0.89 0.12 95)" } as CSSProperties,
};
const SURFACE: Record<NonNullable<MenuBoardProps["look"]>, string> = {
  paper: "rounded-xl border border-border bg-card shadow-xs",
  painted: "rounded-[14px] bg-(--su-menu-board) bg-[linear-gradient(165deg,rgb(255_255_255/0.35),transparent_38%,rgb(0_0_0/0.06))] shadow-[inset_0_0_0_5px_var(--su-menu-board),inset_0_0_0_7px_var(--su-menu-ink),0_1px_3px_rgb(0_0_0/0.25)]",
  chalk: "m-2.5 rounded-[3px] bg-(--su-menu-board) bg-[radial-gradient(ellipse_at_28%_22%,rgb(255_255_255/0.09),transparent_55%),radial-gradient(ellipse_at_76%_80%,rgb(255_255_255/0.06),transparent_50%)] shadow-[0_0_0_9px_oklch(0.52_0.08_60),0_0_0_10px_oklch(0.38_0.06_55),inset_0_0_18px_rgb(0_0_0/0.45)]",
};

const CSS = `
@keyframes su-menu-strike { from { background-size: 0% 2px } }
/* A background on inline text runs on from line to line, so a name that wraps is struck through on every line. */
[data-su-strike] { background: linear-gradient(var(--su-menu-accent), var(--su-menu-accent)) 0 54% / 100% 2px no-repeat; text-decoration: none; animation: su-menu-strike var(--su-dur-slow, 280ms) var(--su-ease-out, ease-out) both }
@media (prefers-reduced-motion: reduce) { [data-su-strike] { animation: none } }
@media (forced-colors: active) { [data-su-strike] { text-decoration: line-through } }
`;

export function MenuBoard({ title, subtitle, groups, look = "paper", currency, locale = "en-US", formatPrice, marks = MENU_MARKS, columns = false, soldOutLabel = "sold out", containsLabel = "Contains", notMadeLabel = "not made in this size", footer, className, style }: MenuBoardProps) {
  const id = useId();
  const filter = `su-menu-${id.replace(/[^a-z0-9]/gi, "")}`;
  const hand = look !== "paper";
  const items = groups.flatMap((g) => g.items);
  const prices = items.flatMap((i) => (typeof i.price === "number" ? [i.price] : i.price.filter((p) => p !== null)));
  // Whole prices all the way down drop their decimals; one 4.50 gives them to every line, so the digits line up.
  const digits = prices.every((p) => Number.isInteger(p)) ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {};
  const format = formatPrice ?? ((n: number) => new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "narrowSymbol", ...digits }).format(n));
  // Columns of sizes are as wide as the longest price, so they line up without wasting a phone.
  const longest = Math.max(1, ...prices.map((p) => format(p).length), ...groups.flatMap((g) => g.sizes ?? []).map((s) => s.length * 0.85));
  const column = `calc(${longest}ch + 0.75rem)`;
  const used = Object.entries(marks).filter(([key]) => items.some((i) => i.marks?.includes(key)));

  return (
    <section
      aria-labelledby={`${id}-title`}
      data-slot="menu-board"
      data-look={look}
      style={{ ...LOOK[look], ...style }}
      className={cn("@container relative min-w-0 px-5 py-6 text-[15px] leading-snug text-(--su-menu-ink) @md:px-8 @md:py-8", SURFACE[look], look === "painted" && "font-bold", className)}
    >
      <style href="su-menu-board" precedence="default">
        {CSS}
      </style>
      {hand && (
        // Slow noise pushes the edges of the letters about, as a brush or a stick of chalk does; chalk also skips.
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <filter id={filter} x="-2%" y="-2%" width="104%" height="104%">
            <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="4" result="wave" />
            <feDisplacementMap in="SourceGraphic" in2="wave" scale={look === "chalk" ? 1.8 : 1.3} xChannelSelector="R" yChannelSelector="G" result="rough" />
            {look === "chalk" && (
              <>
                <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="9" result="grain" />
                <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -4 3.3" result="holes" />
                <feComposite in="rough" in2="holes" operator="in" />
              </>
            )}
          </filter>
        </svg>
      )}
      {look === "painted" && ["start-3 top-3", "end-3 top-3", "start-3 bottom-3", "end-3 bottom-3"].map((at) => <span key={at} aria-hidden="true" className={cn("absolute size-1.5 rounded-full bg-[oklch(0.62_0.005_250)] shadow-[inset_0_1px_1px_rgb(0_0_0/0.5)]", at)} />)}
      <div style={hand ? { filter: `url(#${filter})` } : undefined}>
        <header className={cn("mb-6", hand && "text-center")}>
          <h3
            id={`${id}-title`}
            className={cn(
              "text-(--su-menu-accent) text-balance",
              look === "paper" && "text-[22px] font-semibold tracking-[-0.02em]",
              look === "painted" && "-rotate-1 text-[30px] leading-none font-black tracking-[0.01em] uppercase [text-shadow:1.5px_1.5px_0_var(--su-menu-ink)] @md:text-[38px]",
              look === "chalk" && "-rotate-1 text-[28px] leading-tight font-semibold underline decoration-1 decoration-wavy underline-offset-[0.3em] @md:text-[34px]",
            )}
          >
            {title}
          </h3>
          {subtitle && <p className={cn("text-[14px] font-normal text-(--su-menu-soft)", hand ? "mt-3.5 font-medium" : "mt-1")}>{subtitle}</p>}
        </header>
        <div className={cn("grid gap-x-12 gap-y-8", columns && "@3xl:grid-cols-2")}>
          {groups.map((g) => {
            const sizes = g.sizes?.length ?? 0;
            return (
              <section key={g.id} aria-labelledby={g.title ? `${id}-${g.id}` : undefined} className="min-w-0">
                {(g.title || sizes > 0) && (
                  <div className="mb-3 flex items-end justify-between gap-4">
                    <div className="min-w-0">
                      {g.title && (
                        <h4 id={`${id}-${g.id}`} className={cn("text-[17px] font-semibold", look === "painted" && "font-extrabold tracking-[0.02em] uppercase", look === "chalk" && "text-(--su-menu-accent)")}>
                          {g.title}
                        </h4>
                      )}
                      {g.note && <p className="mt-0.5 text-[13.5px] font-medium text-(--su-menu-soft)">{g.note}</p>}
                    </div>
                    {/* Read with every price instead. */}
                    {sizes > 0 && (
                      <span aria-hidden="true" className="flex flex-none text-[13px] font-medium text-(--su-menu-soft)">
                        {g.sizes?.map((s) => (
                          <span key={s} className="text-end text-[15px]" style={{ width: column }}>
                            <span className="text-[13px]">{s}</span>
                          </span>
                        ))}
                      </span>
                    )}
                  </div>
                )}
                <ul className="grid gap-3">
                  {g.items.map((item) => (
                    <Dish key={item.id ?? item.name} item={item} sizes={g.sizes} column={column} format={format} marks={marks} look={look} soldOutLabel={soldOutLabel} containsLabel={containsLabel} notMade={notMadeLabel} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
        {(used.length > 0 || footer) && (
          <footer className="mt-7 grid gap-2.5 border-t border-[color-mix(in_srgb,var(--su-menu-ink)_25%,transparent)] pt-4 text-[13px] font-medium text-(--su-menu-soft)">
            {used.length > 0 && (
              <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
                {used.map(([key, m]) => (
                  <li key={key} className="flex items-center gap-1.5">
                    <Mark mark={m} hidden />
                    {m.label}
                  </li>
                ))}
              </ul>
            )}
            {footer && <div className="leading-relaxed">{footer}</div>}
          </footer>
        )}
      </div>
    </section>
  );
}

function Mark({ mark, hidden }: { mark: MenuBoardMark; hidden?: boolean }) {
  return (
    <>
      <span aria-hidden="true" title={hidden ? undefined : mark.label} className="inline-grid h-[18px] min-w-[18px] place-items-center rounded-full border border-current px-1 align-[0.06em] text-[10.5px] leading-none font-semibold tracking-normal text-(--su-menu-soft) normal-case">
        {mark.short}
      </span>
      {!hidden && <span className="sr-only">, {mark.label}</span>}
    </>
  );
}

/** A space a little wider than the font's. It is still a space, so it goes away when a mark starts a new line. */
const Gap = () => <span className="[word-spacing:0.15em]"> </span>;

/** The brush stroke, drawn from the start of the line the moment a dish sells out. */
function Struck({ on, className, children }: { on: boolean; className?: string; children: ReactNode }) {
  return on ? (
    <s data-su-strike="" className={className}>
      {children}
    </s>
  ) : (
    <span className={className}>{children}</span>
  );
}

function Dish({ item, sizes, column, format, marks, look, soldOutLabel, containsLabel, notMade }: { item: MenuBoardItem; sizes?: readonly string[]; column: string; format: (n: number) => string; marks: Record<string, MenuBoardMark>; look: NonNullable<MenuBoardProps["look"]>; soldOutLabel: string; containsLabel: string; notMade: string }) {
  const out = !!item.soldOut;
  const list = typeof item.price === "number" ? [item.price] : item.price;
  return (
    <li>
      <div className={cn("grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 [align-items:last_baseline]", out && "text-(--su-menu-soft)")}>
        {/* The leader is a line of no width at the end of the name: it follows the last word, wherever that wraps, and
            runs on until this cell cuts it off. */}
        <span className="min-w-0 overflow-x-clip">
          <Struck on={out} className={cn("[overflow-wrap:anywhere]", look !== "painted" && "font-medium", look === "painted" && "tracking-[0.01em] uppercase")}>
            {item.name}
          </Struck>
          {item.marks?.map((key) => {
            const m = marks[key];
            return m ? (
              // A plain space before it, which goes away when the mark starts a new line.
              <Fragment key={key}>
                <Gap />
                <Mark mark={m} />
              </Fragment>
            ) : null;
          })}
          {out && (
            <>
              <Gap />
              <span className="inline-block rounded-full border border-(--su-menu-accent) px-2 text-[12px] leading-[1.45] font-semibold whitespace-nowrap text-(--su-menu-accent)">
                <span className="sr-only">, </span>
                {soldOutLabel}
              </span>
            </>
          )}
          <span aria-hidden="true" className="ms-2 me-[calc(-100%-0.5rem)] inline-block w-full border-b-2 border-dotted border-current opacity-35" />
        </span>
        <span className={cn("flex tabular-nums", !out && look !== "paper" && "text-(--su-menu-accent)", sizes?.length && "justify-end")}>
          {list.map((p, i) => (
            <span key={i} className={cn("text-end whitespace-nowrap", look === "paper" && "font-medium")} style={{ width: sizes?.length ? column : undefined }}>
              {sizes?.[i] && <span className="sr-only">{sizes[i]}: </span>}
              {p === null ? (
                <>
                  <span aria-hidden="true">–</span>
                  <span className="sr-only">{notMade}</span>
                </>
              ) : (
                <Struck on={out}>{format(p)}</Struck>
              )}
              {i < list.length - 1 && <span className="sr-only">, </span>}
            </span>
          ))}
        </span>
      </div>
      {(item.description || !!item.contains?.length) && (
        <p className="mt-0.5 max-w-[52ch] pe-16 text-[13.5px] leading-snug font-medium text-(--su-menu-soft)">
          {item.description}
          {item.description && item.contains?.length ? " " : null}
          {!!item.contains?.length && (
            <span className="whitespace-normal">
              {containsLabel} {item.contains.join(", ")}.
            </span>
          )}
        </p>
      )}
    </li>
  );
}

export default MenuBoard;
