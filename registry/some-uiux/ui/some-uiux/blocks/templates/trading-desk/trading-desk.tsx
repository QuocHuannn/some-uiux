"use client";
/** @registry name="template-trading-desk" type="block" title="Trading Desk" description="A brokerage screen on the App Shell with simulated live prices: a watchlist you reorder, a candle chart with volume, two moving averages, five ranges, a crosshair you move by pointer or keys and keyboard zoom, an order ticket for market and limit orders that checks cash and shares, working orders that fill when the price crosses or can be canceled, and holdings, orders and history pages with a position sheet. Pause the feed from the header." */

/**
 * TradingDeskTemplate: a paper-trading screen. Prices tick every `tickInterval` ms from a seeded walk while the screen
 * is visible and the feed is on; the last candle, the watchlist, the account value and any working limit order follow
 * each tick. Nothing is sent anywhere: pass `onPlaceOrder` / `onCancelOrder` to connect a broker, and replace the
 * symbols and `buildCandles` with your market data.
 *
 * The trade page lays out by its own width: watchlist, chart and ticket side by side from 1100px of page, the
 * watchlist as a strip above the chart from 760px, and everything stacked below that.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { AppShell } from "../../app-shell/app-shell";
import type { SidebarNode } from "../../sidebar/sidebar-utils";
import { Badge } from "../../../badge";
import { Button } from "../../../button";
import { SegmentedControl } from "../../../segmented-control";
import { Sheet } from "../../../sheet";
import { ToastProvider, useToast } from "../../../toast";
import { TickNumber } from "@/lib/some-uiux/motion";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MA_COLORS, PriceChart } from "./trading-desk-chart";
import {
  RANGES,
  SAMPLE_CASH,
  SAMPLE_EVENTS,
  SAMPLE_ORDERS,
  SAMPLE_POSITIONS,
  SAMPLE_SYMBOLS,
  SAMPLE_WATCHLIST,
  buildCandles,
  formatPct,
  formatUsd,
  nextTick,
  signed,
  type DeskEvent,
  type DeskOrder,
  type DeskSymbol,
  type OrderSide,
  type OrderStatus,
  type OrderType,
  type Position,
  type RangeId,
} from "./trading-desk-data";

export * from "./trading-desk-data";
export { PriceChart } from "./trading-desk-chart";

export type DeskPage = "trade" | "holdings" | "orders" | "history";

export interface OrderRequest {
  side: OrderSide;
  type: OrderType;
  ticker: string;
  shares: number;
  /** Limit price, or the price shown when a market order was sent. */
  price: number;
}

export interface TradingDeskTemplateProps {
  symbols?: DeskSymbol[];
  watchlist?: string[];
  positions?: Position[];
  cash?: number;
  orders?: DeskOrder[];
  events?: DeskEvent[];
  account?: string;
  defaultTicker?: string;
  defaultRange?: RangeId;
  defaultPage?: DeskPage;
  /** Simulated ticks. Default true; people can still pause and resume from the header. */
  live?: boolean;
  tickInterval?: number;
  /** Awaited before an order is placed; a rejection leaves it unplaced and says so under the button. */
  onPlaceOrder?: (order: OrderRequest) => void | Promise<void>;
  onCancelOrder?: (order: DeskOrder) => void | Promise<void>;
  layout?: "page" | "fill";
  embedded?: boolean;
  labelPrefix?: string;
  className?: string;
}

const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("shrink-0", className)}>
    <path d={d} />
  </svg>
);
const G = {
  trade: "M2.5 13.5h11M4 11V8M7 11V4.5M10 11V6.5M13 11V3",
  holdings: "M2.5 5 8 2.5 13.5 5v6L8 13.5 2.5 11zM2.5 5 8 7.5 13.5 5M8 7.5v6",
  orders: "M3 3h10v10H3zM5.5 6h5M5.5 8.5h5M5.5 11h3",
  history: "M8 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM8 5.5V8.5l2 1.5",
  up: "M8 12.5V3.5M4 7.5l4-4 4 4",
  down: "M8 3.5v9M4 8.5l4 4 4-4",
  pause: "M5.5 3.5v9M10.5 3.5v9",
  play: "M5 3.5v9l7.5-4.5z",
  close: "M4 4l8 8M12 4l-8 8",
};

const STATUS_TONE: Record<OrderStatus, "info" | "success" | "neutral"> = { working: "info", filled: "success", canceled: "neutral" };
const STATUS_WORD: Record<OrderStatus, string> = { working: "Working", filled: "Filled", canceled: "Canceled" };

let made = 0;
const newId = (p: string) => `${p}-new-${++made}`;
const round = (n: number) => Math.round(n * 100) / 100;

/** "+1.23%" with an arrow glyph, so direction never rests on colour. */
function Change({ value, pct, className }: { value?: number; pct: number; className?: string }) {
  const up = pct >= 0;
  return (
    <span className={cn("inline-flex items-center gap-0.5 tabular-nums", up ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400", className)}>
      {glyph(up ? G.up : G.down, "size-3")}
      {value !== undefined && <span>{signed(value)}</span>}
      <span>{value !== undefined ? `(${formatPct(pct)})` : formatPct(pct)}</span>
    </span>
  );
}

export function TradingDeskTemplate(props: TradingDeskTemplateProps) {
  return (
    <ToastProvider>
      <TradingDesk {...props} />
    </ToastProvider>
  );
}

function TradingDesk({
  symbols = SAMPLE_SYMBOLS,
  watchlist: initialList = SAMPLE_WATCHLIST,
  positions: initialPositions = SAMPLE_POSITIONS,
  cash: initialCash = SAMPLE_CASH,
  orders: initialOrders = SAMPLE_ORDERS,
  events: initialEvents = SAMPLE_EVENTS,
  account = "Personal account",
  defaultTicker,
  defaultRange = "6M",
  defaultPage = "trade",
  live: liveProp = true,
  tickInterval = 1200,
  onPlaceOrder,
  onCancelOrder,
  layout = "fill",
  embedded,
  labelPrefix,
  className,
}: TradingDeskTemplateProps) {
  const toast = useToast();
  const uid = useId();
  const [prices, setPrices] = useState<Record<string, number>>(() => Object.fromEntries(symbols.map((s) => [s.ticker, s.price])));
  const [live, setLive] = useState(liveProp);
  const [onScreen, setOnScreen] = useState(true);
  const [list, setList] = useState(initialList.filter((t) => symbols.some((s) => s.ticker === t)));
  const [ticker, setTicker] = useState(defaultTicker ?? initialList[0] ?? symbols[0]?.ticker ?? "");
  const [range, setRange] = useState<RangeId>(defaultRange);
  const [averages, setAverages] = useState({ ma20: true, ma50: true });
  const [positions, setPositions] = useState(initialPositions);
  const [cash, setCash] = useState(initialCash);
  const [orders, setOrders] = useState(initialOrders);
  const [events, setEvents] = useState(initialEvents);
  const [page, setPage] = useState<DeskPage>(defaultPage);
  const [side, setSide] = useState<OrderSide>("buy");
  const [type, setType] = useState<OrderType>("market");
  const [shares, setShares] = useState("10");
  const [limit, setLimit] = useState("");
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<string | null>(null);
  const [sort, setSort] = useState<{ key: "ticker" | "value" | "gain"; dir: 1 | -1 }>({ key: "value", dir: -1 });
  const [orderFilter, setOrderFilter] = useState<"all" | OrderStatus>("all");
  const [announce, setAnnounce] = useState("");
  const [chartRead, setChartRead] = useState("");

  const rootRef = useRef<HTMLDivElement>(null);
  const tradeRef = useRef<HTMLDivElement>(null);
  // Columns of the trade page, from its own width: watchlist | chart | ticket, a strip above chart | ticket, or stacked.
  const [cols, setCols] = useState<1 | 2 | 3>(3);
  useEffect(() => {
    const el = tradeRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = e?.contentRect.width ?? 0;
      setCols(w >= 1100 ? 3 : w >= 760 ? 2 : 1);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [page]);
  const watchRef = useRef<HTMLUListElement>(null);
  const tick = useRef(0);
  const state = useRef({ prices, orders, positions, cash });
  const focusAfter = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    state.current = { prices, orders, positions, cash };
  });
  useEffect(() => {
    const css = focusAfter.current;
    if (!css) return;
    focusAfter.current = null;
    rootRef.current?.querySelector<HTMLElement>(css)?.focus();
  });
  useEffect(() => () => clearTimeout(timer.current ?? undefined), []);
  const toastRef = useRef(toast);
  useEffect(() => {
    toastRef.current = toast;
  });

  const say = (t: string) => setAnnounce((a) => (a === t ? `${t}\u00a0` : t));
  const sym = (t: string) => symbols.find((s) => s.ticker === t);
  const held = (t: string) => positions.find((p) => p.ticker === t)?.shares ?? 0;

  /** Book a fill: cash, the position's shares and average cost, the order and an event. */
  const fill = useCallback((o: { side: OrderSide; ticker: string; shares: number; price: number }) => {
    const total = round(o.shares * o.price);
    setCash((c) => round(c + (o.side === "buy" ? -total : total)));
    setPositions((ps) => {
      const p = ps.find((x) => x.ticker === o.ticker);
      if (o.side === "buy") return p ? ps.map((x) => (x === p ? { ...x, shares: x.shares + o.shares, cost: round((x.cost * x.shares + total) / (x.shares + o.shares)) } : x)) : [...ps, { ticker: o.ticker, shares: o.shares, cost: o.price }];
      const left = (p?.shares ?? 0) - o.shares;
      return left > 0 ? ps.map((x) => (x === p ? { ...x, shares: left } : x)) : ps.filter((x) => x !== p);
    });
    setEvents((es) => [{ id: newId("e"), text: `${o.side === "buy" ? "Bought" : "Sold"} ${o.shares} ${o.ticker} at ${formatUsd(o.price)}`, amount: o.side === "buy" ? -total : total, at: "Just now" }, ...es]);
  }, []);

  /* ── Live feed: only while on, on screen and the tab is visible ── */
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(!!e?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!live || !onScreen) return;
    const id = setInterval(() => {
      if (document.hidden) return;
      tick.current += 1;
      const n = tick.current;
      const next = Object.fromEntries(symbols.map((s) => [s.ticker, nextTick(s, state.current.prices[s.ticker] ?? s.price, n)]));
      setPrices(next);
      // Working limit orders fill when the price crosses them.
      for (const o of state.current.orders) {
        if (o.status !== "working") continue;
        const p = next[o.ticker]!;
        const crosses = o.side === "buy" ? p <= o.price : p >= o.price;
        const canSell = o.side === "sell" ? (state.current.positions.find((x) => x.ticker === o.ticker)?.shares ?? 0) >= o.shares : state.current.cash >= o.shares * o.price;
        if (!crosses || !canSell) continue;
        setOrders((os) => os.map((x) => (x.id === o.id ? { ...x, status: "filled", at: "Just now" } : x)));
        state.current.orders = state.current.orders.map((x) => (x.id === o.id ? { ...x, status: "filled" } : x));
        fill(o);
        toastRef.current({ title: `Limit ${o.side} of ${o.shares} ${o.ticker} filled at ${formatUsd(o.price)}`, tone: "success" });
      }
    }, tickInterval);
    return () => clearInterval(id);
  }, [live, onScreen, tickInterval, symbols, fill]);

  /* ── Derived ── */
  const current = sym(ticker);
  const price = prices[ticker] ?? current?.price ?? 0;
  const baseCandles = useMemo(() => (current ? buildCandles(current, range) : []), [current, range]);
  const candles = useMemo(() => {
    if (!baseCandles.length) return baseCandles;
    const last = baseCandles[baseCandles.length - 1]!;
    return [...baseCandles.slice(0, -1), { ...last, close: price, high: Math.max(last.high, price), low: Math.min(last.low, price) }];
  }, [baseCandles, price]);
  const dayChange = current ? price - current.previousClose : 0;
  const value = positions.reduce((s, p) => s + p.shares * (prices[p.ticker] ?? 0), 0);
  const total = round(cash + value);
  const dayPnl = positions.reduce((s, p) => s + p.shares * ((prices[p.ticker] ?? 0) - (sym(p.ticker)?.previousClose ?? 0)), 0);
  const working = orders.filter((o) => o.status === "working");

  /* ── Ticket ── */
  const qty = Number(shares);
  const limitPrice = Number(limit.replace(",", "."));
  const orderPrice = type === "limit" ? limitPrice : price;
  const estimate = Number.isFinite(qty) && Number.isFinite(orderPrice) ? round(qty * orderPrice) : 0;
  const check = (): string | null => {
    if (!Number.isInteger(qty) || qty < 1) return "Enter a whole number of shares.";
    if (type === "limit" && (!Number.isFinite(limitPrice) || limitPrice <= 0)) return "Enter a limit price.";
    if (side === "buy" && estimate > cash) return `That costs ${formatUsd(estimate)}; you have ${formatUsd(cash)} to spend.`;
    if (side === "sell" && qty > held(ticker)) return held(ticker) ? `You hold ${held(ticker)} ${ticker}.` : `You hold no ${ticker}.`;
    return null;
  };
  const place = async () => {
    if (pending) return;
    const why = check();
    setProblem(why);
    if (why) return;
    const req: OrderRequest = { side, type, ticker, shares: qty, price: round(orderPrice) };
    setPending(true);
    try {
      await (onPlaceOrder ? onPlaceOrder(req) : new Promise<void>((resolve) => (timer.current = setTimeout(resolve, 450))));
    } catch {
      setPending(false);
      setProblem("The order was not placed. Try again.");
      return;
    }
    setPending(false);
    const now = state.current.prices[ticker] ?? price;
    const marketable = type === "market" || (side === "buy" ? now <= req.price : now >= req.price);
    const fillAt = type === "market" ? now : req.price;
    // Prices and holdings kept ticking while the order was on its way: check the fill against them, not the ticket.
    if (marketable) {
      const cashNow = state.current.cash;
      const heldNow = state.current.positions.find((p) => p.ticker === ticker)?.shares ?? 0;
      const late = side === "buy" ? (round(qty * fillAt) > cashNow ? `At ${formatUsd(fillAt)} that costs ${formatUsd(round(qty * fillAt))}; you have ${formatUsd(cashNow)} to spend.` : null) : qty > heldNow ? (heldNow ? `You hold ${heldNow} ${ticker}.` : `You hold no ${ticker}.`) : null;
      if (late) {
        setProblem(late);
        return;
      }
    }
    const order: DeskOrder = { id: newId("o"), side, type, ticker, shares: qty, price: round(marketable ? fillAt : req.price), status: marketable ? "filled" : "working", at: "Just now" };
    setOrders((os) => [order, ...os]);
    if (marketable) fill({ side, ticker, shares: qty, price: order.price });
    else setEvents((es) => [{ id: newId("e"), text: `Placed a limit ${side} of ${qty} ${ticker} at ${formatUsd(req.price)}`, at: "Just now" }, ...es]);
    const title = marketable ? `${side === "buy" ? "Bought" : "Sold"} ${qty} ${ticker} at ${formatUsd(order.price)}` : `Limit ${side} of ${qty} ${ticker} at ${formatUsd(req.price)} is working`;
    say(title);
    toast({ title, tone: "success", description: onPlaceOrder ? undefined : "Paper trade: nothing left the page." });
  };
  const cancel = async (o: DeskOrder, from: "ticket" | "page") => {
    const list = from === "ticket" ? working : shownOrders;
    const at = list.findIndex((x) => x.id === o.id);
    const next = list.slice(at + 1).find((x) => x.status === "working") ?? list.slice(0, at).reverse().find((x) => x.status === "working");
    try {
      await onCancelOrder?.(o);
    } catch {
      say(`Could not cancel the ${o.side} of ${o.ticker}.`);
      return;
    }
    setOrders((os) => os.map((x) => (x.id === o.id ? { ...x, status: "canceled" } : x)));
    setEvents((es) => [{ id: newId("e"), text: `Canceled ${o.side} of ${o.shares} ${o.ticker}`, at: "Just now" }, ...es]);
    focusAfter.current = next ? `[data-cancel="${next.id}"]` : from === "ticket" ? "[data-place]" : "[data-order-filter] [aria-checked=true]";
    say(`Canceled the limit ${o.side} of ${o.shares} ${o.ticker}.`);
  };

  /* ── Watchlist keys ── */
  const chart = (t: string) => {
    setTicker(t);
    setProblem(null);
    setLimit("");
  };
  const onWatchKey = (e: ReactKeyboardEvent<HTMLButtonElement>, t: string) => {
    const at = list.indexOf(t);
    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown" || e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      e.preventDefault();
      const to = Math.max(0, Math.min(list.length - 1, at + (e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 1)));
      if (to === at) return;
      const next = list.filter((x) => x !== t);
      next.splice(to, 0, t);
      setList(next);
      focusAfter.current = `[data-watch="${t}"]`;
      say(`${t} moved to ${to + 1} of ${list.length}.`);
      return;
    }
    const to = e.key === "ArrowDown" || e.key === "ArrowRight" ? at + 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? at - 1 : e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const t2 = list[Math.max(0, Math.min(list.length - 1, to))];
    if (t2) watchRef.current?.querySelector<HTMLElement>(`[data-watch="${t2}"]`)?.focus();
  };

  /* ── Pages ── */
  const nav: SidebarNode[] = [
    { id: "trade", label: "Trade", href: "#/trade", icon: glyph(G.trade) },
    { id: "holdings", label: "Holdings", href: "#/holdings", icon: glyph(G.holdings), count: positions.length },
    { id: "orders", label: "Orders", href: "#/orders", icon: glyph(G.orders), count: working.length },
    { id: "history", label: "History", href: "#/history", icon: glyph(G.history) },
  ];
  const pageLabel = { trade: "Trade", holdings: "Holdings", orders: "Orders", history: "History" }[page];

  const watch = (
    <section aria-labelledby={`${uid}-wl`} className={cn("min-w-0", cols === 3 && "h-full border-r border-border")}>
      <h2 id={`${uid}-wl`} className="px-3 pt-3 pb-1.5 text-[12px] font-medium text-muted-foreground">
        Watchlist
      </h2>
      <ul ref={watchRef} className={cn("flex gap-1 px-2 pb-2", cols === 3 ? "flex-col" : "overflow-x-auto")}>
        {list.map((t) => {
          const s = sym(t)!;
          const p = prices[t] ?? s.price;
          const pct = (p - s.previousClose) / s.previousClose;
          const cur = t === ticker;
          return (
            <li key={t} className={cols === 3 ? undefined : "shrink-0"}>
              <button
                type="button"
                data-watch={t}
                tabIndex={cur ? 0 : -1}
                aria-current={cur || undefined}
                aria-label={`${t}, ${s.name}, ${formatUsd(p)}, ${formatPct(pct)} today`}
                aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
                onClick={() => chart(t)}
                onKeyDown={(e) => onWatchKey(e, t)}
                className={cn("grid w-full min-w-[8.5rem] grid-cols-[1fr_auto] gap-x-2 rounded-[9px] px-2.5 py-1.5 text-left outline-none focus-visible:outline-2 focus-visible:outline-ring", cur ? "bg-muted" : "hover:bg-muted/60")}
              >
                <span className="text-[12.5px] font-semibold">{t}</span>
                <span className="text-right text-[12.5px] tabular-nums">{p.toFixed(2)}</span>
                <span className="truncate text-[11px] text-muted-foreground">{s.name}</span>
                <Change pct={pct} className="justify-end text-[11px]" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );

  const ticket = (
    <section aria-labelledby={`${uid}-tk`} className="min-w-0 space-y-3 p-3">
      <div className="flex items-baseline justify-between">
        <h2 id={`${uid}-tk`} className="text-[13px] font-semibold">
          Order {ticker}
        </h2>
        <span className="text-[11.5px] text-muted-foreground tabular-nums">{held(ticker) ? `You hold ${held(ticker)}` : "None held"}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <SegmentedControl size="sm" aria-label="Side" value={side} onValueChange={(v) => (setSide(v as OrderSide), setProblem(null))} tone="accent" options={[{ value: "buy", label: "Buy" }, { value: "sell", label: "Sell" }]} />
        <SegmentedControl size="sm" aria-label="Order type" value={type} onValueChange={(v) => (setType(v as OrderType), setProblem(null), v === "limit" && !limit && setLimit(price.toFixed(2)))} options={[{ value: "market", label: "Market" }, { value: "limit", label: "Limit" }]} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-[12px] text-muted-foreground">
          Shares
          <input type="text" inputMode="numeric" value={shares} onChange={(e) => (setShares(e.target.value.replace(/[^\d]/g, "")), setProblem(null))} onKeyDown={(e) => { if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); setShares(String(Math.max(1, (Number(shares) || 0) + (e.key === "ArrowUp" ? 1 : -1)))); } }} aria-invalid={problem?.includes("shares") || problem?.includes("hold") || undefined} className="mt-1 h-8 w-full rounded-[9px] border border-border bg-background px-2.5 text-right text-[13px] text-foreground tabular-nums outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring" />
        </label>
        <label className="text-[12px] text-muted-foreground">
          {type === "limit" ? "Limit price" : "Last price"}
          <input type="text" inputMode="decimal" value={type === "limit" ? limit : price.toFixed(2)} readOnly={type === "market"} onChange={(e) => (setLimit(e.target.value), setProblem(null))} aria-invalid={problem?.includes("limit") || undefined} className={cn("mt-1 h-8 w-full rounded-[9px] border border-border px-2.5 text-right text-[13px] text-foreground tabular-nums outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring", type === "market" ? "bg-muted/60" : "bg-background")} />
        </label>
      </div>
      <dl className="space-y-1 text-[12.5px]">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">{side === "buy" ? "Order total" : "You receive about"}</dt>
          <dd className="tabular-nums">{formatUsd(estimate)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Cash to spend</dt>
          <dd className="tabular-nums">
            <TickNumber value={cash} format={formatUsd} />
          </dd>
        </div>
      </dl>
      <Button data-place="" className="w-full" loading={pending} onClick={place} aria-describedby={problem ? `${uid}-problem` : undefined}>
        {side === "buy" ? "Buy" : "Sell"} {Number.isInteger(qty) && qty > 0 ? `${qty} share${qty === 1 ? "" : "s"}` : "shares"}
      </Button>
      <div className="min-h-4 text-[12px]">
        <p id={`${uid}-problem`} role="alert" className="text-red-600 empty:hidden dark:text-red-400">
          {problem}
        </p>
        {!problem && <p className="text-muted-foreground">Practice account: no money moves.</p>}
      </div>
      <section aria-labelledby={`${uid}-wo`}>
        <h3 id={`${uid}-wo`} className="flex justify-between text-[12px] font-medium text-muted-foreground">
          Working orders <span className="tabular-nums">{working.length}</span>
        </h3>
        {working.length ? (
          <ul className="mt-1.5 space-y-1">
            {working.map((o) => (
              <li key={o.id} className="flex items-center gap-2 rounded-[9px] bg-muted/50 px-2.5 py-1.5 text-[12.5px]">
                <span className="min-w-0 flex-1">
                  <span className={cn("font-medium", o.side === "buy" ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>{o.side === "buy" ? "Buy" : "Sell"}</span> {o.shares} {o.ticker}
                  <span className="block text-[11.5px] text-muted-foreground tabular-nums">
                    Limit {formatUsd(o.price)} · {o.at}
                  </span>
                </span>
                <Button data-cancel={o.id} variant="ghost" size="xs" icon={glyph(G.close, "size-3.5")} aria-label={`Cancel ${o.side} of ${o.shares} ${o.ticker} at ${formatUsd(o.price)}`} onClick={() => cancel(o, "ticket")} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1.5 text-[12px] text-muted-foreground">No working orders.</p>
        )}
      </section>
    </section>
  );

  const tradePage = (
    <div ref={tradeRef} className={cn("min-h-0 min-w-0 flex-1 overscroll-contain", cols === 1 ? "overflow-y-auto" : "overflow-hidden")}>
      <div className={cn("grid", cols === 3 ? "h-full grid-cols-[13rem_minmax(0,1fr)_18rem]" : cols === 2 ? "h-full grid-cols-[minmax(0,1fr)_18rem] grid-rows-[auto_minmax(0,1fr)]" : "grid-cols-[minmax(0,1fr)]")}>
        <div className={cn("min-w-0", cols === 3 ? "overflow-y-auto" : cols === 2 && "col-span-2 border-b border-border/70")}>{watch}</div>
        <section aria-labelledby={`${uid}-q`} className={cn("flex min-w-0 flex-col p-3", cols === 1 ? "h-[28rem] border-y border-border/70" : "min-h-0")}>
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <div className="min-w-0">
              <h1 id={`${uid}-q`} className="text-[13px] text-muted-foreground">
                <span className="font-semibold text-foreground">{ticker}</span> {current?.name} · {current?.sector}
              </h1>
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-[24px] font-semibold tracking-tight">
                  <TickNumber value={price} format={formatUsd} ms={300} />
                </span>
                <Change value={dayChange} pct={current ? dayChange / current.previousClose : 0} className="text-[12.5px]" />
                <span className="text-[12px] text-muted-foreground">today</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SegmentedControl size="sm" aria-label="Range" value={range} onValueChange={(v) => setRange(v as RangeId)} options={RANGES.map((r) => ({ value: r.id, label: r.label }))} />
              {(["ma20", "ma50"] as const).map((m) => (
                <button key={m} type="button" aria-pressed={averages[m]} onClick={() => setAverages((a) => ({ ...a, [m]: !a[m] }))} className={cn("inline-flex h-7 items-center gap-1.5 rounded-[8px] border px-2 text-[12px]", averages[m] ? "border-border bg-card" : "border-transparent text-muted-foreground", focusRing)}>
                  <span className="h-0.5 w-3 rounded-full" style={{ background: averages[m] ? MA_COLORS[m] : "currentColor" }} aria-hidden="true" />
                  {m === "ma20" ? "20-day avg" : "50-day avg"}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-2 min-h-0 flex-1">
            <PriceChart candles={candles} ticker={ticker} rangeLabel={RANGES.find((r) => r.id === range)?.label ?? range} averages={averages} onRead={setChartRead} />
          </div>
          <p className="sr-only" aria-live="polite">
            {chartRead}
          </p>
        </section>
        <div className={cn("min-w-0", cols > 1 && "min-h-0 overflow-y-auto border-l border-border")}>{ticket}</div>
      </div>
    </div>
  );

  const rows = [...positions].map((p) => {
    const last = prices[p.ticker] ?? 0;
    return { ...p, last, value: p.shares * last, gain: p.shares * (last - p.cost), name: sym(p.ticker)?.name ?? p.ticker };
  });
  rows.sort((a, b) => (sort.key === "ticker" ? a.ticker.localeCompare(b.ticker) : a[sort.key] - b[sort.key]) * sort.dir);
  const th = (key: "ticker" | "value" | "gain", label: string, right = false) => (
    <th scope="col" aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : undefined} className={cn("border-b border-border pb-2 font-normal", right && "text-right")}>
      <button type="button" onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : key === "ticker" ? 1 : -1 }))} className={cn("inline-flex items-center gap-1 rounded-[5px] hover:text-foreground", focusRing)}>
        {label}
        {sort.key === key && glyph(sort.dir === 1 ? G.up : G.down, "size-3")}
      </button>
    </th>
  );
  const drawerRow = rows.find((r) => r.ticker === drawer);
  const holdingsPage = (
    <div className="@container min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
      <h1 className="text-[16px] font-semibold">Holdings</h1>
      <dl className="mt-3 grid grid-cols-2 gap-3 @min-[640px]:grid-cols-4">
        {[
          ["Account value", <TickNumber key="v" value={total} format={formatUsd} />],
          ["Invested", <TickNumber key="i" value={value} format={formatUsd} />],
          ["Cash", <TickNumber key="c" value={cash} format={formatUsd} />],
          ["Today", <Change key="d" value={dayPnl} pct={value ? dayPnl / (value - dayPnl) : 0} />],
        ].map(([k, v]) => (
          <div key={String(k)} className="rounded-[12px] border border-border bg-card px-3 py-2.5">
            <dt className="text-[11.5px] text-muted-foreground">{k}</dt>
            <dd className="mt-0.5 text-[15px] font-semibold tracking-tight">{v}</dd>
          </div>
        ))}
      </dl>
      {rows.length ? (
        <table className="mt-5 w-full border-separate border-spacing-0 text-[13px]">
          <caption className="sr-only">Holdings, sorted by {sort.key}</caption>
          <thead>
            <tr className="text-left text-[11.5px] text-muted-foreground">
              {th("ticker", "Symbol")}
              <th scope="col" className="border-b border-border pb-2 text-right font-normal @max-[480px]:hidden">
                Shares
              </th>
              <th scope="col" className="border-b border-border pb-2 text-right font-normal @max-[640px]:hidden">
                Avg cost
              </th>
              {th("value", "Value", true)}
              {th("gain", "Gain", true)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.ticker} className="hover:bg-muted/50">
                <td className="border-b border-border/60 py-2 pr-2">
                  <button type="button" data-holding={r.ticker} onClick={() => setDrawer(r.ticker)} aria-haspopup="dialog" className={cn("rounded-[6px] text-left", focusRing)}>
                    <span className="block font-semibold">{r.ticker}</span>
                    <span className="block text-[11.5px] text-muted-foreground">{r.name}</span>
                  </button>
                </td>
                <td className="border-b border-border/60 py-2 text-right tabular-nums @max-[480px]:hidden">{r.shares}</td>
                <td className="border-b border-border/60 py-2 text-right tabular-nums @max-[640px]:hidden">{formatUsd(r.cost)}</td>
                <td className="border-b border-border/60 py-2 text-right tabular-nums">{formatUsd(r.value)}</td>
                <td className="border-b border-border/60 py-2 text-right">
                  <Change value={r.gain} pct={r.cost ? (r.last - r.cost) / r.cost : 0} className="justify-end text-[12px] @max-[480px]:[&>span:last-child]:hidden" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="mt-6 text-[13px] text-muted-foreground">No holdings yet. Buy something on the Trade page.</p>
      )}
    </div>
  );

  const shownOrders = orders.filter((o) => orderFilter === "all" || o.status === orderFilter);
  const ordersPage = (
    <section aria-labelledby={`${uid}-op`} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 id={`${uid}-op`} className="text-[16px] font-semibold">
          Orders
        </h1>
        <div data-order-filter="">
          <SegmentedControl size="sm" aria-label="Show" value={orderFilter} onValueChange={(v) => setOrderFilter(v as typeof orderFilter)} options={[{ value: "all", label: "All" }, ...(["working", "filled", "canceled"] as const).map((s) => ({ value: s, label: STATUS_WORD[s] }))]} />
        </div>
      </div>
      {shownOrders.length ? (
        <ul className="mt-4 divide-y divide-border/70 rounded-[14px] border border-border bg-card">
          {shownOrders.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-[13px]">
              <span className="min-w-0 flex-1 basis-40">
                <span className="font-medium">
                  {o.side === "buy" ? "Buy" : "Sell"} {o.shares} {o.ticker}
                </span>
                <span className="block text-[11.5px] text-muted-foreground tabular-nums">
                  {o.type === "limit" ? "Limit" : "Market"} {formatUsd(o.price)} · {o.at}
                </span>
              </span>
              <Badge size="sm" tone={STATUS_TONE[o.status]} dot>
                {STATUS_WORD[o.status]}
              </Badge>
              {o.status === "working" && (
                <Button data-cancel={o.id} variant="secondary" size="xs" onClick={() => cancel(o, "page")}>
                  Cancel
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-[13px] text-muted-foreground">No orders here.</p>
      )}
    </section>
  );

  const historyPage = (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
      <h1 className="text-[16px] font-semibold">History</h1>
      <ol className="mt-4 divide-y divide-border/70 rounded-[14px] border border-border bg-card">
        {events.map((e) => (
          <li key={e.id} className="flex items-baseline justify-between gap-3 px-4 py-2.5 text-[13px]">
            <span className="min-w-0">
              {e.text}
              <span className="block text-[11.5px] text-muted-foreground">{e.at}</span>
            </span>
            {e.amount !== undefined && <span className={cn("shrink-0 tabular-nums", e.amount >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-foreground")}>{signed(e.amount)}</span>}
          </li>
        ))}
      </ol>
    </div>
  );

  return (
    <div ref={rootRef} className={cn(layout === "fill" ? "h-full min-h-0 [container-type:size]" : "min-h-dvh", className)}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        workspaces={[{ id: "acct", name: account, description: "Paper trading" }]}
        workspace="acct"
        nav={nav}
        active={page}
        onSelect={(n) => setPage(n.id as DeskPage)}
        breadcrumb={[{ label: account }, { label: page === "trade" ? `Trade ${ticker}` : pageLabel }]}
        actions={
          <Button variant="secondary" size="sm" aria-pressed={live} icon={glyph(live ? G.pause : G.play, "size-3.5")} onClick={() => (setLive((v) => !v), say(live ? "Prices paused." : "Prices live."))}>
            <span className="max-[440px]:sr-only">{live ? "Live prices" : "Paused"}</span>
          </Button>
        }
        sidebarFooter={
          <div>
            <p className="text-[12px] text-muted-foreground">Account value</p>
            <p className="text-[18px] font-semibold tracking-tight">
              <TickNumber value={total} format={formatUsd} ms={300} />
            </p>
            <Change value={dayPnl} pct={total - dayPnl ? dayPnl / (total - dayPnl) : 0} className="text-[11.5px]" />
          </div>
        }
      >
        <div className={cn("flex min-h-0 min-w-0", layout === "fill" ? "h-[calc(100cqh-3.5rem)]" : "h-[calc(100dvh-3.5rem)]")}>{page === "trade" ? tradePage : page === "holdings" ? holdingsPage : page === "orders" ? ordersPage : historyPage}</div>
      </AppShell>
      <Sheet
        open={!!drawerRow}
        onOpenChange={(o) => !o && setDrawer(null)}
        title={drawerRow ? `${drawerRow.ticker} position` : "Position"}
        description={drawerRow?.name}
        footer={
          drawerRow ? (
            <Button
              size="sm"
              onClick={() => {
                chart(drawerRow.ticker);
                setDrawer(null);
                setPage("trade");
                focusAfter.current = "[data-place]";
              }}
            >
              Trade {drawerRow.ticker}
            </Button>
          ) : undefined
        }
      >
        {drawerRow && (
          <dl className="space-y-2 py-2 text-[13px]">
            {[
              ["Shares", String(drawerRow.shares)],
              ["Average cost", formatUsd(drawerRow.cost)],
              ["Last price", formatUsd(drawerRow.last)],
              ["Market value", formatUsd(drawerRow.value)],
              ["Cost basis", formatUsd(drawerRow.cost * drawerRow.shares)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="tabular-nums">{v}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Gain</dt>
              <dd>
                <Change value={drawerRow.gain} pct={drawerRow.cost ? (drawerRow.last - drawerRow.cost) / drawerRow.cost : 0} />
              </dd>
            </div>
          </dl>
        )}
      </Sheet>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
