"use client";
/**
 * Model Switcher: a compact pill that names the model and its thinking level. It opens a short drill-in menu: the
 * handful of featured models, each with a few words on what it suits, a Thinking page for models that reason, and an Other models
 * page grouped by provider. The pill eases to the width of the new name, and an optional summary below it lists the
 * description, context window and prices of the current choice.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { FLOAT_FADE, FLOAT_SPRING, FLOAT_SURFACE, openedBy, useFloating } from "@/components/ui/some-uiux/use-floating";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { cn, focusRing, NONE } from "@/lib/some-uiux/utils";
import {
  formatPrice,
  formatTokens,
  SAMPLE_FEATURED,
  SAMPLE_MODELS,
  SAMPLE_PROVIDERS,
  snapThinking,
  THINKING,
  type SwitcherModel,
  type SwitcherProvider,
  type ThinkingLevel,
} from "./model-switcher-data";

export { snapThinking, THINKING, THINKING_ORDER } from "./model-switcher-data";
export type { SwitcherModel, SwitcherProvider, ThinkingLevel } from "./model-switcher-data";

export interface ModelSwitcherProps {
  models?: SwitcherModel[];
  /** Order of the provider groups on the Other models page, with their names and marks. */
  providers?: SwitcherProvider[];
  /** Ids listed first, in this order. Default: the first four models. */
  featured?: string[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string, model: SwitcherModel) => void;
  thinking?: ThinkingLevel;
  defaultThinking?: ThinkingLevel;
  onThinkingChange?: (level: ThinkingLevel) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The description, window and prices under the pill. Off for a toolbar. */
  showSummary?: boolean;
  /** Marks the prices in the summary as sample values. Default: true with the built-in catalog. */
  samplePrices?: boolean;
  /** Which edge of the pill the menu lines up with. */
  align?: "start" | "center" | "end";
  className?: string;
}

type Page = "root" | "thinking" | "others";
type Row =
  | { key: string; kind: "model"; model: SwitcherModel }
  | { key: string; kind: "level"; level: ThinkingLevel }
  | { key: string; kind: "page"; to: Page; label: string; value: string }
  | { key: string; kind: "back"; label: string };

const PAGE_TITLE: Record<Page, string> = { root: "Choose a model", thinking: "Thinking", others: "Other models" };

function Spark() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 1.5l1.6 4.9 4.9 1.6-4.9 1.6L8 14.5l-1.6-4.9L1.5 8l4.9-1.6z" />
    </svg>
  );
}

const rowText = (r: Row) => (r.kind === "model" ? r.model.name : r.kind === "level" ? THINKING[r.level].label : r.label);

export function ModelSwitcher(props: ModelSwitcherProps) {
  // Data that comes after the sample starts afresh.
  return <ModelSwitcherView key={props.models || props.providers ? "data" : "sample"} {...props} />;
}

function ModelSwitcherView({
  providers: providersProp,
  models = providersProp ? NONE : SAMPLE_MODELS,
  featured: featuredProp,
  value: valueProp,
  defaultValue,
  onValueChange,
  thinking: thinkingProp,
  defaultThinking,
  onThinkingChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  showSummary = true,
  samplePrices = models === SAMPLE_MODELS,
  align = "center",
  className,
}: ModelSwitcherProps) {
  const providers = providersProp ?? (models === SAMPLE_MODELS ? SAMPLE_PROVIDERS : NONE);
  const featuredIds = useMemo(() => {
    const ids = featuredProp ?? (models === SAMPLE_MODELS ? SAMPLE_FEATURED : models.slice(0, 4).map((m) => m.id));
    return ids.filter((id) => models.some((m) => m.id === id));
  }, [featuredProp, models]);
  const featured = useMemo(() => featuredIds.map((id) => models.find((m) => m.id === id)!), [featuredIds, models]);
  const others = useMemo(() => models.filter((m) => !featuredIds.includes(m.id)), [models, featuredIds]);
  const providerOf = useCallback((m: SwitcherModel) => providers.find((p) => p.id === m.provider), [providers]);

  const [ownValue, setOwnValue] = useState(defaultValue ?? featured[0]?.id ?? models[0]?.id ?? "");
  const value = valueProp ?? ownValue;
  const model = models.find((m) => m.id === value) ?? models[0];
  const [ownThinking, setOwnThinking] = useState<ThinkingLevel | undefined>(() => snapThinking(defaultThinking, models.find((m) => m.id === (defaultValue ?? featured[0]?.id)) ?? models[0]));
  const thinking = snapThinking(thinkingProp ?? ownThinking, model);

  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setOwnOpen(v);
    onOpenChange?.(v);
  };
  const setOpenRef = useRef(setOpen);
  useLayoutEffect(() => {
    setOpenRef.current = setOpen;
  });
  const [via, setVia] = useState<"pointer" | "key">("key");
  const [page, setPage] = useState<Page>("root");
  // Direction of the last page change, for the slide; null on the first page of an open (no slide).
  const [slide, setSlide] = useState<1 | -1 | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [previous, setPrevious] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const keyNav = useRef(false);
  const returnTo = useRef<string | null>(null);
  const typed = useRef({ text: "", at: 0 });

  const id = useId();
  const { triggerRef, floatingRef, style, placement, portalHost, ready, closing } = useFloating<HTMLButtonElement, HTMLDivElement>({ open, side: "bottom", align, offset: 6 });
  const listRef = useRef<HTMLDivElement>(null);
  const highlight = useRef<HTMLDivElement>(null);

  const levelText = thinking ? THINKING[thinking].label : "";
  const rows = useMemo<Row[]>(() => {
    if (page === "thinking") return [{ key: "back", kind: "back", label: "Back" }, ...(model?.thinking?.levels ?? []).map((level) => ({ key: `level-${level}`, kind: "level" as const, level }))];
    if (page === "others") return [{ key: "back", kind: "back", label: "Back" }, ...others.map((m) => ({ key: `model-${m.id}`, kind: "model" as const, model: m }))];
    const out: Row[] = featured.map((m) => ({ key: `model-${m.id}`, kind: "model" as const, model: m }));
    if (model?.thinking) out.push({ key: "to-thinking", kind: "page", to: "thinking", label: "Thinking", value: levelText });
    if (others.length) out.push({ key: "to-others", kind: "page", to: "others", label: "Other models", value: String(others.length) });
    return out;
  }, [page, model, others, featured, levelText]);
  const rowId = (key: string) => `${id}-${page}-${key}`;

  // Where focus lands when a page shows: the current model or level, the row we came back to, or the first row.
  const initialRow = (p: Page, rs: Row[]) => {
    if (returnTo.current) {
      const k = returnTo.current;
      returnTo.current = null;
      if (rs.some((r) => r.key === k)) return k;
    }
    if (p === "thinking") return `level-${thinking}`;
    const own = rs.find((r) => r.kind === "model" && r.model.id === value);
    if (own) return own.key;
    if (p === "root" && others.some((m) => m.id === value)) return "to-others";
    return rs.find((r) => r.kind !== "back")?.key ?? rs[0]?.key ?? null;
  };

  const openMenu = (how: "pointer" | "key") => {
    setVia(how);
    setPage("root");
    setSlide(null);
    setActive(null);
    setOpen(true);
  };
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus({ preventScroll: true });
  };

  // Focus the starting row once the panel is placed, and again on every page change.
  useEffect(() => {
    if (!ready) return;
    const start = initialRow(page, rows);
    keyNav.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- focus target depends on the placed panel
    setActive(start);
    if (start) document.getElementById(rowId(start))?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs per open and per page only
  }, [ready, page]);
  useLayoutEffect(() => {
    if (!open || !active) return;
    const row = document.getElementById(rowId(active));
    if (row && document.activeElement !== row) row.focus({ preventScroll: true });
    const list = listRef.current;
    const el = highlight.current;
    if (!list || !el) return;
    if (!row) {
      el.style.opacity = "0";
      return;
    }
    const instant = keyNav.current || el.style.opacity !== "1" || prefersReducedMotion();
    el.style.transition = instant ? "none" : "translate 220ms var(--su-ease-glide, cubic-bezier(.2,.8,.2,1)), height 220ms var(--su-ease-glide, cubic-bezier(.2,.8,.2,1))";
    el.style.translate = `0 ${row.offsetTop}px`;
    el.style.height = `${row.offsetHeight}px`;
    el.style.opacity = "1";
    const top = row.offsetTop;
    if (top < list.scrollTop) list.scrollTo({ top: top - 4 });
    else if (top + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTo({ top: top + row.offsetHeight - list.clientHeight + 4 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- rowId only changes with page
  }, [active, open, page, rows]);

  // Close on a press outside the pill and the panel.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (floatingRef.current?.contains(t) || triggerRef.current?.contains(t)) return;
      setOpenRef.current(false);
      // A press on something that cannot take focus would leave it on the page: hand it back to the pill.
      requestAnimationFrame(() => {
        if (!document.activeElement || document.activeElement === document.body) triggerRef.current?.focus({ preventScroll: true });
      });
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, floatingRef, triggerRef]);

  // Page changes: the content slides a few pixels while the panel eases to the new height.
  const body = useRef<HTMLDivElement>(null);
  const lastHeight = useRef(0);
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    const to = el.scrollHeight;
    const from = lastHeight.current;
    lastHeight.current = to;
    if (!from || from === to || prefersReducedMotion()) return;
    el.style.height = `${from}px`;
    el.getBoundingClientRect();
    el.style.transition = "height var(--su-dur-glide, 410ms) var(--su-ease-glide, cubic-bezier(.2,.8,.2,1))";
    el.style.height = `${to}px`;
    const t = setTimeout(() => {
      el.style.height = "";
      el.style.transition = "";
    }, 430);
    return () => clearTimeout(t);
  }, [page]);
  useEffect(() => {
    if (!open) lastHeight.current = 0;
  }, [open]);

  const goTo = (p: Page, from?: string) => {
    setSlide(p === "root" ? -1 : 1);
    if (p === "root" && from) returnTo.current = from;
    lastHeight.current = body.current?.scrollHeight ?? 0;
    setPage(p);
  };

  const choose = (row: Row) => {
    if (row.kind === "page") return goTo(row.to);
    if (row.kind === "back") return goTo("root", page === "thinking" ? "to-thinking" : "to-others");
    if (row.kind === "level") {
      if (thinkingProp === undefined) setOwnThinking(row.level);
      onThinkingChange?.(row.level);
      setStatus(`${THINKING[row.level].label} thinking for ${model?.name}.`);
      return close(true);
    }
    const m = row.model;
    if (m.id !== value) {
      const nextLevel = snapThinking(thinking, m);
      setPrevious(model?.name ?? null);
      if (valueProp === undefined) setOwnValue(m.id);
      onValueChange?.(m.id, m);
      if (nextLevel && nextLevel !== thinking) {
        if (thinkingProp === undefined) setOwnThinking(nextLevel);
        onThinkingChange?.(nextLevel);
      }
      setStatus(`Switched to ${m.name}${nextLevel ? `, ${THINKING[nextLevel].label.toLowerCase()} thinking` : ""}.`);
    }
    close(true);
  };

  const onPanelKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = rows.findIndex((r) => r.key === active);
    const move = (to: number) => {
      e.preventDefault();
      keyNav.current = true;
      setActive(rows[(to + rows.length) % rows.length]?.key ?? null);
    };
    const row = rows[at];
    switch (e.key) {
      case "ArrowDown":
        return move(at + 1);
      case "ArrowUp":
        return move(at < 0 ? rows.length - 1 : at - 1);
      case "Home":
        return move(0);
      case "End":
        return move(rows.length - 1);
      case "Enter":
      case " ":
        e.preventDefault();
        if (row) choose(row);
        return;
      case "ArrowRight":
        if (row?.kind === "page") {
          e.preventDefault();
          goTo(row.to);
        }
        return;
      case "ArrowLeft":
      case "Backspace":
        if (page !== "root") {
          e.preventDefault();
          goTo("root", page === "thinking" ? "to-thinking" : "to-others");
        }
        return;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        return close(true);
      case "Tab":
        e.preventDefault();
        return close(true);
    }
    if (e.key.length === 1 && /\S/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const now = e.timeStamp;
      const t = typed.current;
      t.text = now - t.at < 600 ? t.text + e.key.toLowerCase() : e.key.toLowerCase();
      t.at = now;
      // One letter looks from the next row on; a longer prefix keeps the current row if it still matches.
      const from = t.text.length > 1 ? Math.max(0, at) : at + 1;
      const hit = [...rows.slice(from), ...rows.slice(0, from)].find((r) => rowText(r).toLowerCase().startsWith(t.text));
      if (hit) {
        keyNav.current = true;
        setActive(hit.key);
      }
    }
  };

  // The pill keeps its natural width in a hidden copy; the real pill eases to it.
  const measure = useRef<HTMLSpanElement>(null);
  const [pillWidth, setPillWidth] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = measure.current;
    if (!el) return;
    const read = () => setPillWidth(Math.ceil(el.getBoundingClientRect().width));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const mark = (m?: SwitcherModel) => m?.mark ?? (m && providerOf(m)?.mark) ?? <Spark />;
  const pillLabel = `Model: ${model?.name ?? "none"}${thinking ? `, ${THINKING[thinking].label.toLowerCase()} thinking` : ""}. Change model`;
  const pillInner = (copy: boolean) => (
    <>
      <span aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center [&_svg]:size-4">
        {copy ? <Spark /> : <span key={model?.id} className="inline-flex animate-[su-model-switcher-in_160ms_ease-out] motion-reduce:animate-none [&_svg]:size-4">{mark(model)}</span>}
      </span>
      <span key={copy ? undefined : `${model?.id}-${thinking}`} className={cn("flex min-w-0 items-baseline gap-1.5", !copy && "animate-[su-model-switcher-in_160ms_ease-out] motion-reduce:animate-none")}>
        <span className="truncate font-medium">{model?.name}</span>
        {thinking && <span className="shrink-0 text-muted-foreground">{THINKING[thinking].label}</span>}
      </span>
      <ChevronDown aria-hidden="true" className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none", !copy && open && "rotate-180")} />
    </>
  );
  const pillClass = "inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13.5px] whitespace-nowrap";

  const hover = useCallback((key: string) => {
    keyNav.current = false;
    setActive(key);
  }, []);
  const group = (rs: Row[]) =>
    rs.map((r) => (
      <MenuRow
        key={r.key}
        id={rowId(r.key)}
        row={r}
        checked={r.kind === "model" ? r.model.id === model?.id : r.kind === "level" ? r.level === thinking : false}
        isDefault={r.kind === "level" && r.level === model?.thinking?.default}
        mark={r.kind === "model" ? mark(r.model) : undefined}
        onHover={hover}
        onChoose={choose}
      />
    ));

  const pageRows = rows.filter((r) => r.kind !== "back");
  const back = rows.find((r) => r.kind === "back");

  const panel = portalHost
    ? createPortal(
        <div
          ref={floatingRef}
          id={`${id}-menu`}
          role="menu"
          aria-label={PAGE_TITLE[page]}
          data-state={closing ? "closed" : "open"}
          data-side={placement}
          data-su-via={via}
          style={style}
          onKeyDown={onPanelKey}
          className={cn(FLOAT_SURFACE, FLOAT_FADE, FLOAT_SPRING, "z-[60] flex w-[300px] max-w-[calc(100vw-16px)] flex-col overflow-hidden")}
        >
          <div ref={body} className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div
              ref={listRef}
              key={page}
              className={cn(
                "relative min-h-0 flex-1 overflow-y-auto overscroll-contain p-1 outline-none motion-reduce:animate-none",
                slide === 1 && "animate-[su-model-switcher-next_200ms_ease-out]",
                slide === -1 && "animate-[su-model-switcher-prev_200ms_ease-out]",
              )}
            >
              <div ref={highlight} aria-hidden="true" style={{ opacity: 0 }} className="pointer-events-none absolute inset-x-1 top-0 rounded-[8px] bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)]" />
              {back && group([back])}
              {page === "thinking" && (
                <p aria-hidden="true" className="px-2.5 pb-1 pt-2 text-[11.5px] font-medium text-muted-foreground">
                  How long {model?.name} thinks
                </p>
              )}
              {page === "others" ? (
                (providers.length ? providers : [{ id: "", name: "" }])
                  .map((p) => ({ p, rs: pageRows.filter((r) => r.kind === "model" && (providers.length ? r.model.provider === p.id : true)) }))
                  .concat(providers.length ? [{ p: { id: "~", name: "More" }, rs: pageRows.filter((r) => r.kind === "model" && !providers.some((p) => p.id === r.model.provider)) }] : [])
                  .filter((g) => g.rs.length)
                  .map((g) => (
                    <div key={g.p.id} role="group" aria-labelledby={g.p.name ? `${id}-g-${g.p.id}` : undefined}>
                      {g.p.name && (
                        <p id={`${id}-g-${g.p.id}`} className="px-2.5 pb-0.5 pt-2 text-[11.5px] font-medium text-muted-foreground">
                          {g.p.name}
                        </p>
                      )}
                      {group(g.rs)}
                    </div>
                  ))
              ) : page === "root" ? (
                <>
                  <div role="group" aria-label="Featured models">
                    {group(pageRows.filter((r) => r.kind === "model"))}
                  </div>
                  {pageRows.some((r) => r.kind === "page") && <div role="separator" className="mx-1.5 my-1 h-px bg-border" />}
                  {group(pageRows.filter((r) => r.kind === "page"))}
                </>
              ) : (
                <div role="group" aria-label="Thinking levels">
                  {group(pageRows)}
                </div>
              )}
            </div>
          </div>
        </div>,
        portalHost,
      )
    : null;

  return (
    <div className={cn("@container flex w-full flex-col items-center", className)}>
      <div className="relative max-w-full">
        <span ref={measure} aria-hidden="true" className={cn(pillClass, "pointer-events-none invisible absolute left-0 top-0 w-max")}>
          {pillInner(true)}
        </span>
        <button
          ref={triggerRef}
          type="button"
          aria-label={pillLabel}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? `${id}-menu` : undefined}
          onClick={(e) => (open ? close(false) : openMenu(openedBy(e)))}
          onKeyDown={(e) => {
            if (open) {
              if (e.key === "Escape") {
                e.preventDefault();
                close(true);
              }
              return;
            }
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              openMenu("key");
            }
          }}
          style={{ width: pillWidth ?? undefined }}
          className={cn(
            pillClass,
            "max-w-full justify-start overflow-hidden bg-card shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.05)] transition-[width,background-color] duration-(--su-dur-glide) ease-(--su-ease-glide) hover:bg-muted/60 motion-reduce:transition-none",
            focusRing,
          )}
        >
          {pillInner(false)}
        </button>
      </div>
      {panel}

      {showSummary && model && (
        <section aria-label="Selected model" className="mt-4 w-full max-w-[440px] text-center">
          <p key={model.id} className="mx-auto min-h-[2lh] max-w-[380px] text-[13.5px] leading-5 text-muted-foreground text-balance animate-[su-model-switcher-in_160ms_ease-out] motion-reduce:animate-none">
            {model.description ?? model.blurb ?? ""}
          </p>
          {/* One quiet line of figures: each is a value with its label after it, in pills. */}
          <dl className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
            {(
              [
                ["tokens of memory", formatTokens(model.context)],
                ["to read 1M tokens", formatPrice(model.price?.input)],
                ["to write 1M tokens", formatPrice(model.price?.output)],
              ] as const
            ).map(([label, v]) => (
              <div key={label} className="inline-flex flex-row-reverse items-baseline gap-1 rounded-full bg-muted/60 px-2.5 py-1 text-[12.5px] leading-5">
                <dt className="text-muted-foreground">{label}</dt>
                <dd key={`${model.id}-${v}`} className="font-medium tabular-nums animate-[su-model-switcher-in_160ms_ease-out] motion-reduce:animate-none">
                  {v}
                </dd>
              </div>
            ))}
          </dl>
          {samplePrices && <p className="mt-2 text-[11.5px] leading-4 text-muted-foreground">Made-up figures for the demo catalog.</p>}
          <p aria-hidden="true" className="mt-1 min-h-4 text-[11.5px] leading-4 text-muted-foreground">
            {previous && (
              <span key={`${previous}-${model.id}`} className="inline-flex items-center gap-1 animate-[su-model-switcher-in_160ms_ease-out] motion-reduce:animate-none">
                <Check className="size-3 text-emerald-700 dark:text-emerald-400" strokeWidth={2.5} />
                Was {previous}
              </span>
            )}
          </p>
        </section>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
    </div>
  );
}

function MenuRow({ id, row, checked, isDefault, mark, onHover, onChoose }: { id: string; row: Row; checked: boolean; isDefault: boolean; mark?: ReactNode; onHover: (key: string) => void; onChoose: (row: Row) => void }) {
  const base = cn("relative flex w-full cursor-default items-center gap-2.5 rounded-[8px] px-2.5 text-start outline-none select-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring");
  const common = { id, tabIndex: -1, onPointerMove: () => onHover(row.key), onClick: () => onChoose(row) };
  if (row.kind === "back")
    return (
      <div role="menuitem" {...common} className={cn(base, "h-8 text-muted-foreground")}>
        <ChevronLeft aria-hidden="true" className="size-4" />
        {row.label}
      </div>
    );
  if (row.kind === "page")
    return (
      <div role="menuitem" aria-haspopup="menu" aria-label={`${row.label}${row.value ? `: ${row.value}` : ""}`} {...common} className={cn(base, "h-8")}>
        <span className="flex-1 truncate">{row.label}</span>
        <span className="text-muted-foreground tabular-nums">{row.value}</span>
        <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
      </div>
    );
  if (row.kind === "level") {
    const t = THINKING[row.level];
    return (
      <div role="menuitemradio" aria-checked={checked} {...common} className={cn(base, "py-1.5")}>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-1.5 leading-5">
            <span className="font-medium">{t.label}</span>
            {isDefault && <span className="text-[11.5px] text-muted-foreground">Default</span>}
          </span>
          <span className="block truncate text-[12px] leading-4 text-muted-foreground">{t.note}</span>
        </span>
        <Check aria-hidden="true" className={cn("size-4 shrink-0", !checked && "invisible")} />
      </div>
    );
  }
  const m = row.model;
  return (
    <div role="menuitemradio" aria-checked={checked} {...common} className={cn(base, "py-1.5")}>
      <span aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center self-start pt-0.5 [&_svg]:size-4">
        {mark}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-1.5 leading-5">
          <span className="truncate font-medium">{m.name}</span>
          {m.tag && <span className="shrink-0 rounded-full bg-muted px-1.5 text-[10.5px] font-medium leading-4 text-muted-foreground">{m.tag}</span>}
        </span>
        {m.blurb && <span className="block truncate text-[12px] leading-4 text-muted-foreground">{m.blurb}</span>}
      </span>
      <Check aria-hidden="true" className={cn("size-4 shrink-0", !checked && "invisible")} />
    </div>
  );
}

export default ModelSwitcher;
