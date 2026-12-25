"use client";
/**
 * SpendAlert: one budget alert in one card. The month's spend and its projection fill a bar, the alert line is set by
 * dragging a thumb on that same bar (or with the keys), the alert goes to email, team chat or a pager, the card decides
 * what happens at the budget, and a preview shows the message the alert will post. Save and Try the alert take your
 * handlers with an AbortSignal; without them both are simulated and say so.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { BellRing, Bot, CircleAlert, CircleCheck, Mail, MessagesSquare, OctagonAlert, TriangleAlert } from "lucide-react";
import { cn, focusRing, orSample } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText, useChangeCount } from "@/lib/some-uiux/motion";
import { EASE } from "@/lib/some-uiux/motion-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { useInView, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import {
  DEFAULT_CONFIG,
  budgetError,
  channelList,
  clampThreshold,
  crossingDay,
  money,
  nextMark,
  parseBudget,
  plainNumber,
  projectSpend,
  sameConfig,
  snapToMark,
  statusOf,
  type SpendAlertChannel,
  type SpendAlertConfig,
  type SpendAlertPeriod,
  type SpendAlertStatus,
} from "./spend-alert-utils";

export * from "./spend-alert-utils";

export interface SpendAlertProps {
  /** Card heading. Default "Budget alert". */
  title?: string;
  /** What the budget covers, in the subtitle and the message. */
  project?: string;
  /** What is metered. */
  meter?: string;
  /** Spend so far this period. */
  spent?: number;
  /** Spend expected at the end of the period. Default: today's daily average carried to the last day. */
  projected?: number;
  period?: SpendAlertPeriod;
  /** ISO 4217 code. Default "EUR". */
  currency?: string;
  /** Locale for numbers and money, the same on server and browser. Default "en-GB". */
  locale?: string;
  /** The saved settings; missing fields use the defaults. */
  initial?: Partial<SpendAlertConfig>;
  /** Marks on the bar, in percent of the budget. The thumb sticks to them within 2% and PageUp/PageDown jump between them. */
  marks?: number[];
  /** Where each channel delivers. The pager only pages at 100%. */
  recipients?: Partial<Record<SpendAlertChannel, string>>;
  /** Sender name in the preview. Default "Budget bot". */
  sender?: string;
  /** Footer line while nothing has changed, e.g. who saved last. */
  savedNote?: ReactNode;
  /** Every edit, with the whole draft. */
  onEdit?: (config: SpendAlertConfig) => void;
  /** Saves the draft. Reject to keep it and show the message. Left out, saving is simulated. */
  onSave?: (config: SpendAlertConfig, signal: AbortSignal) => Promise<void>;
  /** Sends a test alert to the channels that are on. Left out, it is simulated. */
  onTest?: (config: SpendAlertConfig, signal: AbortSignal) => Promise<void>;
  className?: string;
}

const SAMPLE_PERIOD: SpendAlertPeriod = { month: "March", day: 19, length: 31, renews: "1 April" };
const SAMPLE_RECIPIENTS: Record<SpendAlertChannel, string> = { email: "studio-ops@halftone.example", chat: "#render-farm", pager: "Render on-call" };

const STATUS: Record<SpendAlertStatus, { icon: ReactNode; tone: string }> = {
  calm: { icon: <CircleCheck className="size-3.5" />, tone: "text-emerald-700 dark:text-emerald-400" },
  soon: { icon: <TriangleAlert className="size-3.5" />, tone: "text-amber-700 dark:text-amber-400" },
  alerting: { icon: <BellRing className="size-3.5" />, tone: "text-amber-700 dark:text-amber-400" },
  over: { icon: <OctagonAlert className="size-3.5" />, tone: "text-red-600 dark:text-red-400" },
};

const CHANNELS: { id: SpendAlertChannel; name: string; icon: ReactNode }[] = [
  { id: "email", name: "Email", icon: <Mail className="size-4" strokeWidth={1.75} /> },
  { id: "chat", name: "Team chat", icon: <MessagesSquare className="size-4" strokeWidth={1.75} /> },
  { id: "pager", name: "Pager", icon: <BellRing className="size-4" strokeWidth={1.75} /> },
];

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

type Job = { state: "idle" | "busy" | "ok" | "error"; message?: string };

export function SpendAlert(props: SpendAlertProps) {
  // The sample budget shows when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { project: "Halftone Studio", meter: "Render minutes", spent: 1874.4, projected: undefined, period: SAMPLE_PERIOD, initial: DEFAULT_CONFIG, recipients: SAMPLE_RECIPIENTS, savedNote: "Ines Okafor saved this on 12 Mar" });
  return <SpendAlertView key={data === props ? "data" : "sample"} data={data} />;
}

function SpendAlertView({ data }: { data: SpendAlertProps }) {
  const {
    title = "Budget alert",
    project,
    meter,
    spent,
    projected: projectedProp,
    period,
    currency = "EUR",
    locale = "en-GB",
    initial,
    marks = [50, 75, 90, 100],
    recipients = {},
    sender = "Budget bot",
    savedNote,
    onEdit,
    onSave,
    onTest,
    className,
  } = data;
  const ids = { budget: useId(), budgetHelp: useId(), slider: useId(), limit: useId() };
  const [saved, setSaved] = useState<SpendAlertConfig>(() => ({ ...DEFAULT_CONFIG, budget: 0, ...initial, channels: { ...DEFAULT_CONFIG.channels, ...initial?.channels } }));
  const [draft, setDraft] = useState<SpendAlertConfig>(saved);
  const [budgetText, setBudgetText] = useState(() => (saved.budget ? plainNumber(saved.budget, locale) : ""));
  const [save, setSave] = useState<Job>({ state: "idle" });
  const [test, setTest] = useState<Job>({ state: "idle" });
  const [tests, setTests] = useState(0);
  const [announce, setAnnounce] = useState("");
  const [dragging, setDragging] = useState(false);
  const saveCtrl = useRef<AbortController | null>(null);
  const testCtrl = useRef<AbortController | null>(null);
  const budgetInput = useRef<HTMLInputElement>(null);
  const card = useRef<HTMLElement>(null);
  const fills = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(card, "0px");
  const revealed = useRef(false);

  useEffect(() => () => (saveCtrl.current?.abort(), testCtrl.current?.abort()), []);

  const typedBudget = parseBudget(budgetText);
  // No budget yet: an empty field with a hint, not an error, and nothing worked out from it.
  const unset = !budgetText.trim() && !saved.budget;
  const error = unset ? null : budgetError(typedBudget);
  const budget = error || unset ? saved.budget : (typedBudget as number);
  const config: SpendAlertConfig = { ...draft, budget };
  const projected = projectedProp ?? (spent !== undefined && period ? projectSpend(spent, period) : undefined);
  const known = spent !== undefined && budget > 0;
  const line = (budget * config.threshold) / 100;
  const status = known ? statusOf(spent, projected ?? spent, config) : "calm";
  const cross = known && period ? crossingDay(spent, line, period) : null;
  const m = (n: number, cents = false) => money(n, currency, locale, cents);
  const mon = period?.month.slice(0, 3);
  const pace = projected === undefined ? null : `${m(projected)}${period ? ` by ${period.length} ${mon}` : ""}`;
  const dirty = !sameConfig(config, saved) || Boolean(error);
  const daysLeft = period ? Math.max(0, period.length - period.day + 1) : 0;
  const share = (n: number) => Math.min(1, Math.max(0, budget > 0 ? n / budget : 0));

  // First sight sweeps both fills in from zero; later edits are CSS transitions.
  useLayoutEffect(() => {
    if (revealed.current || !inView) return;
    revealed.current = true;
    if (reduced) return;
    fills.current?.querySelectorAll<HTMLElement>("[data-fill]").forEach((el) => {
      if (typeof el.animate === "function") el.animate([{ transform: "scaleX(0)" }, { transform: el.style.transform }], { duration: 720, easing: EASE.out });
    });
  }, [inView, reduced]);

  const edit = (next: SpendAlertConfig) => {
    setDraft(next);
    if (save.state === "ok" || save.state === "error") setSave({ state: "idle" });
    onEdit?.(next);
  };
  const setThreshold = (v: number) => {
    const t = clampThreshold(v);
    if (t !== draft.threshold) edit({ ...config, threshold: t });
  };

  /* ── Threshold slider ── */

  const rail = useRef<HTMLDivElement>(null);
  const fromPointer = (clientX: number) => {
    const box = rail.current?.getBoundingClientRect();
    if (!box || box.width === 0) return draft.threshold;
    return snapToMark(((clientX - box.left) / box.width) * 100, marks);
  };
  const onRailDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    setThreshold(fromPointer(e.clientX));
    e.currentTarget.querySelector<HTMLElement>('[role="slider"]')?.focus({ preventScroll: true });
  };
  const onRailMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging) setThreshold(fromPointer(e.clientX));
  };
  const onRailUp = () => setDragging(false);
  const onSliderKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const t = draft.threshold;
    const step = e.shiftKey ? 10 : 1;
    const map: Record<string, number> = { ArrowRight: t + step, ArrowUp: t + step, ArrowLeft: t - step, ArrowDown: t - step, Home: 10, End: 100, PageUp: nextMark(t, marks, 1), PageDown: nextMark(t, marks, -1) };
    if (!(e.key in map)) return;
    e.preventDefault();
    setThreshold(map[e.key]);
  };

  /* ── Budget field ── */

  const onBudgetKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    const step = (e.shiftKey ? 1000 : 100) * (e.key === "ArrowUp" ? 1 : -1);
    const next = Math.max(100, Math.min(10_000_000, (typedBudget ?? saved.budget) + step));
    setBudgetText(plainNumber(next, locale));
    edit({ ...config, budget: next });
  };
  const onBudgetChange = (text: string) => {
    setBudgetText(text);
    const n = parseBudget(text);
    if (!budgetError(n)) edit({ ...draft, budget: n as number });
    else if (save.state !== "idle") setSave({ state: "idle" });
  };

  /* ── Save and test ── */

  const doSave = async () => {
    if (error) {
      setAnnounce(error);
      return budgetInput.current?.focus();
    }
    if (!dirty || save.state === "busy") return;
    saveCtrl.current?.abort();
    const ctrl = new AbortController();
    saveCtrl.current = ctrl;
    setSave({ state: "busy" });
    try {
      if (onSave) await onSave(config, ctrl.signal);
      else await sleep(700, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setSaved(config);
      setBudgetText(plainNumber(config.budget, locale));
      setSave({ state: "ok", message: onSave ? "Saved just now" : "Simulated: nothing was saved" });
      setAnnounce(onSave ? "Alert settings saved." : "Simulated save: nothing was stored.");
    } catch (e) {
      if (ctrl.signal.aborted) return;
      const message = e instanceof Error && e.message ? e.message : "Could not save. Try again.";
      setSave({ state: "error", message });
      setAnnounce(message);
    }
  };

  const anyChannel = config.channels.email || config.channels.chat || config.channels.pager;
  const doTest = async () => {
    if (!anyChannel) return setAnnounce("Turn on a channel to send a test.");
    if (test.state === "busy") return;
    testCtrl.current?.abort();
    const ctrl = new AbortController();
    testCtrl.current = ctrl;
    setTest({ state: "busy" });
    try {
      if (onTest) await onTest(config, ctrl.signal);
      else await sleep(800, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setTests((n) => n + 1);
      const text = onTest ? `Test sent to ${channelList(config.channels)}.` : `Simulated: nothing was sent to ${channelList(config.channels)}.`;
      setTest({ state: "ok", message: text });
      setAnnounce(text);
    } catch (e) {
      if (ctrl.signal.aborted) return;
      const message = e instanceof Error && e.message ? e.message : "The test did not go out. Try again.";
      setTest({ state: "error", message });
      setAnnounce(message);
    }
  };

  const statusText =
    status === "calm" ? "Below the alert line" : status === "soon" ? (cross ? `Alert around ${cross} ${mon}` : "Alert likely this month") : status === "alerting" ? `Past ${config.threshold}%` : "Over budget";
  const footer =
    save.state === "busy"
      ? { text: "Saving…", tone: "text-muted-foreground" }
      : save.state === "error"
        ? { text: save.message, tone: "text-red-600 dark:text-red-400" }
        : test.state === "error"
          ? { text: test.message, tone: "text-red-600 dark:text-red-400" }
          : dirty
            ? { text: "Changes not saved yet", tone: "text-foreground" }
            : save.state === "ok"
              ? { text: save.message, tone: "text-emerald-700 dark:text-emerald-400" }
              : test.state === "ok"
                ? { text: test.message, tone: "text-muted-foreground" }
                : { text: savedNote, tone: "text-muted-foreground" };
  const budgetHelp = error
    ? { text: error, tone: "text-red-600 dark:text-red-400" }
    : unset
      ? { text: "Set a budget to be told before it runs out", tone: "text-muted-foreground" }
    : spent !== undefined && spent >= budget
      ? { text: `Already ${m(spent - budget)} past this budget`, tone: "text-amber-700 dark:text-amber-400" }
      : { text: period ? `${daysLeft} ${daysLeft === 1 ? "day" : "days"} of ${period.month} to go; the count resets ${period.renews}` : "", tone: "text-muted-foreground" };
  const washes = useChangeCount(tests);
  const via = (channel: string, to?: string) => (to ? `${channel} · ${to}` : channel);

  return (
    <section ref={card} aria-label={title} className={cn("@container w-full max-w-[580px] rounded-2xl border border-border bg-card text-card-foreground shadow-sm", className)}>
      <MotionStyle />
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3.5 @[440px]:px-5">
        <div className="min-w-0">
          <h2 className="truncate text-[15px] font-semibold">{title}</h2>
          <p className="truncate text-[12.5px] text-muted-foreground">{[[project, meter].filter(Boolean).join(" · "), period?.month].filter(Boolean).join(", ")}</p>
        </div>
        {known && <span className={cn("mt-0.5 grid flex-none text-[12.5px] font-medium", STATUS[status].tone)}>
          <SwapText value={statusText} className="col-start-1 row-start-1">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              {STATUS[status].icon}
              {statusText}
            </span>
          </SwapText>
        </span>}
      </div>

      {/* Spend and budget */}
      <div className="grid gap-4 px-4 pt-4 @[440px]:grid-cols-[minmax(0,1fr)_auto] @[440px]:items-end @[440px]:px-5">
        <div className="min-w-0">
          <p className="text-[12px] text-muted-foreground">Spent so far</p>
          <p className="text-[26px] leading-tight font-semibold tracking-[-0.02em] tabular-nums">{spent === undefined ? <span className="text-muted-foreground">-</span> : m(spent, true)}</p>
        </div>
        <div className="grid gap-1 @[440px]:justify-items-end">
          <label htmlFor={ids.budget} className="text-[12px] text-muted-foreground">
            Monthly budget, {currency}
          </label>
          <span
            className={cn(
              "flex h-9 w-full items-center gap-1.5 rounded-[10px] border bg-background px-3 text-[14px] focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30 @[440px]:w-44",
              error ? "border-red-600/60 dark:border-red-400/60" : "border-border",
            )}
          >
            <input
              ref={budgetInput}
              id={ids.budget}
              inputMode="numeric"
              autoComplete="off"
              value={budgetText}
              onChange={(e) => onBudgetChange(e.target.value)}
              onKeyDown={onBudgetKey}
              onBlur={() => !error && setBudgetText(plainNumber(budget, locale))}
              aria-invalid={Boolean(error) || undefined}
              aria-describedby={ids.budgetHelp}
              className="min-w-0 flex-1 bg-transparent font-medium tabular-nums outline-none"
            />
            <span aria-hidden="true" className="text-[12px] whitespace-nowrap text-muted-foreground">
              a month
            </span>
          </span>
        </div>
        <p id={ids.budgetHelp} className={cn("grid text-[12px] @[440px]:col-span-2 @[440px]:-mt-2 @[440px]:text-right", budgetHelp.tone)}>
          <SwapText value={budgetHelp.text} className="col-start-1 row-start-1 truncate">
            {budgetHelp.text}
          </SwapText>
        </p>
      </div>

      {/* The bar and the alert line */}
      <div className="px-4 pt-3 pb-4 @[440px]:px-5">
        <div className="flex items-baseline justify-between gap-3 text-[13px]">
          <span id={ids.slider} className="font-medium">
            Alert when spend reaches
          </span>
          <span className="tabular-nums">
            <span className="font-semibold">{config.threshold}%</span>
            {budget > 0 && <span className="text-muted-foreground"> · {m(line)}</span>}
          </span>
        </div>
        <div
          ref={rail}
          onPointerDown={onRailDown}
          onPointerMove={onRailMove}
          onPointerUp={onRailUp}
          onPointerCancel={onRailUp}
          className="relative mt-2 h-7 cursor-pointer touch-pan-y select-none"
        >
          <div ref={fills} className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-full bg-muted">
            <div
              data-fill
              className={cn(
                "absolute inset-0 origin-left transition-transform duration-(--su-dur) ease-(--su-ease-out)",
                (projected ?? 0) > budget ? "bg-[repeating-linear-gradient(135deg,color-mix(in_srgb,var(--foreground)_28%,transparent)_0_3px,color-mix(in_srgb,var(--foreground)_14%,transparent)_3px_6px)]" : "bg-foreground/22",
              )}
              style={{ transform: `scaleX(${share(projected ?? 0)})` }}
            />
            <div
              data-fill
              className={cn("absolute inset-0 origin-left transition-transform duration-(--su-dur) ease-(--su-ease-out)", status === "over" ? "bg-red-600 dark:bg-red-500" : "bg-foreground")}
              style={{ transform: `scaleX(${share(spent ?? 0)})` }}
            />
          </div>
          {/* A full-width layer slid by its own width moves the thumb with a transform. The clip around it, 16px wider
              than the rail on each side, keeps the slid layer from widening the page while the thumb and its ring show. */}
          <div className="pointer-events-none absolute inset-y-0 -inset-x-4 overflow-hidden">
            <div
              className={cn("absolute inset-y-0 right-4 left-4", !dragging && "transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none")}
              style={{ transform: `translateX(${config.threshold}%)` }}
            >
              <span aria-hidden="true" className="absolute top-0.5 bottom-0.5 left-0 w-0.5 -translate-x-1/2 rounded-full bg-amber-600 dark:bg-amber-400" />
              <div
                role="slider"
                tabIndex={0}
                aria-labelledby={ids.slider}
                aria-valuemin={10}
                aria-valuemax={100}
                aria-valuenow={config.threshold}
                aria-valuetext={budget > 0 ? `${config.threshold}%, ${m(line)}` : `${config.threshold}%`}
                onKeyDown={onSliderKey}
                className={cn(
                  "pointer-events-auto absolute top-1/2 left-0 size-4.5 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-amber-600 bg-card shadow-sm active:cursor-grabbing dark:border-amber-400",
                  focusRing,
                )}
              />
            </div>
          </div>
        </div>
        <div className="relative h-4 text-[11.5px] text-muted-foreground tabular-nums">
          {marks.map((mk) => {
            // On a narrow card a label with a neighbour close above it steps aside, unless it is the one chosen.
            const crowded = mk !== config.threshold && marks.some((o) => o !== mk && Math.abs(o - mk) < 12 && (o > mk || o === config.threshold));
            return (
              <span
                key={mk}
                className={cn(
                  "absolute top-0 -translate-x-1/2 transition-colors",
                  mk === config.threshold && "font-semibold text-foreground",
                  mk >= 100 && "-translate-x-full",
                  crowded && "hidden @[440px]:inline",
                )}
                style={{ left: `${mk}%` }}
              >
                {mk}%
              </span>
            );
          })}
        </div>
        {known && <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
          <span className="tabular-nums text-foreground">{spent <= budget ? `${m(budget - spent, true)} left` : `${m(spent - budget, true)} past the budget`}</span>
          <span className="ml-auto inline-flex items-center gap-1.5">
            <span aria-hidden="true" className={cn("size-2 rounded-[2px]", status === "over" ? "bg-red-600 dark:bg-red-500" : "bg-foreground")} />
            So far
          </span>
          {pace && <span className="inline-flex items-center gap-1.5" title={pace}>
            <span aria-hidden="true" className="size-2 rounded-[2px] bg-foreground/25" />
            At this pace
          </span>}
        </div>}
      </div>

      {/* Channels */}
      <div className="border-t border-border px-4 py-4 @[440px]:px-5">
        <p className="text-[13px] font-medium">Send the alert to</p>
        <div className="mt-2.5 grid gap-2 @[440px]:grid-cols-3">
          {CHANNELS.map((c) => {
            const on = config.channels[c.id];
            return (
              <button
                key={c.id}
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={c.id === "pager" ? `${c.name}, pages ${recipients.pager ?? "someone"} once the budget is used up` : [c.name, recipients[c.id]].filter(Boolean).join(", ")}
                onClick={() => edit({ ...config, channels: { ...config.channels, [c.id]: !on } })}
                className={cn(
                  "group relative flex min-w-0 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-[border-color,background-color] duration-(--su-dur-fast) ease-(--su-ease-out) @[440px]:flex-col @[440px]:items-start @[440px]:gap-1.5",
                  on ? "border-foreground/60 bg-muted/50" : "border-border hover:bg-muted/40",
                  focusRing,
                )}
              >
                <span aria-hidden="true" className={cn("grid size-7 flex-none place-items-center rounded-lg transition-colors", on ? "bg-foreground text-background" : "bg-muted text-muted-foreground")}>
                  {c.icon}
                </span>
                <span className="min-w-0 flex-1 @[440px]:w-full">
                  <span className="block text-[13px] font-medium">{c.name}</span>
                  <span className="line-clamp-2 text-[12px] text-muted-foreground [overflow-wrap:anywhere]">
                    {c.id === "pager" ? `Pages ${recipients.pager ? `${recipients.pager} ` : ""}when it runs out` : recipients[c.id]}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "relative h-4 w-7 flex-none rounded-full transition-colors duration-(--su-dur-fast) @[440px]:absolute @[440px]:top-2.5 @[440px]:right-2.5",
                    on ? "bg-foreground" : "bg-muted-foreground/30",
                  )}
                >
                  <span className={cn("absolute top-0.5 left-0.5 size-3 rounded-full bg-background shadow-sm transition-transform duration-(--su-dur-fast) ease-(--su-ease-out)", on && "translate-x-3")} />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* At the budget */}
      <div className="grid gap-2 border-t border-border px-4 py-4 @[440px]:grid-cols-[minmax(0,1fr)_auto] @[440px]:items-center @[440px]:px-5">
        <div className="min-w-0">
          <p id={ids.limit} className="text-[13px] font-medium">
            When spend reaches the budget
          </p>
          <p className="grid text-[12px] text-muted-foreground">
            <SwapText value={config.onLimit} className="col-start-1 row-start-1">
              {config.onLimit === "pause" ? `New jobs wait until ${period?.renews ?? "the next period"} or a higher budget.` : "Work keeps running and the overage is billed."}
            </SwapText>
          </p>
        </div>
        <SegmentedControl
          aria-label="When spend reaches the budget"
          size="sm"
          value={config.onLimit}
          onValueChange={(v) => edit({ ...config, onLimit: v as SpendAlertConfig["onLimit"] })}
          options={[
            { value: "continue", label: "Keep running" },
            { value: "pause", label: "Pause new jobs" },
          ]}
        />
      </div>

      {/* Preview */}
      <div className="border-t border-border px-4 py-4 @[440px]:px-5">
        <div className="flex items-center justify-between gap-3">
          <p className="flex-none text-[13px] font-medium whitespace-nowrap">What the alert says</p>
          <p className="min-w-0 truncate text-[12px] text-muted-foreground">{config.channels.chat ? via("Team chat", recipients.chat) : config.channels.email ? via("Email", recipients.email) : config.channels.pager ? via("Pager", recipients.pager) : "Nothing turned on"}</p>
        </div>
        <div key={washes} className={cn("mt-2.5 rounded-xl border border-border bg-background/60 p-3", washes > 0 && "su-m-flash")}>
          <Preview
            key={config.channels.chat ? "chat" : config.channels.email ? "email" : config.channels.pager ? "pager" : "none"}
            kind={config.channels.chat ? "chat" : config.channels.email ? "email" : config.channels.pager ? "pager" : "none"}
            reduced={reduced}
            sender={sender}
            project={project}
            threshold={config.threshold}
            month={period?.month}
            usedText={budget > 0 ? `${m(line)} of ${m(budget)}` : null}
            paceText={pace}
            share={config.threshold / 100}
            also={config.channels.chat && config.channels.email ? `${recipients.email ?? "Email"} gets the same note${recipients.email ? " by email" : ""}` : null}
            pager={config.channels.pager ? `${recipients.pager ?? "The pager"} is paged if spend reaches 100%` : null}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="flex flex-col gap-3 border-t border-border px-4 py-3.5 @[440px]:flex-row @[440px]:items-center @[440px]:justify-between @[440px]:px-5">
        <p className={cn("grid min-w-0 text-[12.5px]", footer.tone)}>
          <SwapText value={String(footer.text)} className="col-start-1 row-start-1 truncate">
            {footer.text}
          </SwapText>
        </p>
        <div className="grid flex-none grid-cols-2 gap-2 @[440px]:flex">
          <Button variant="secondary" size="sm" loading={test.state === "busy"} aria-disabled={!anyChannel || undefined} onClick={() => void doTest()} className="aria-disabled:opacity-50">
            Try the alert
          </Button>
          <Button size="sm" loading={save.state === "busy"} aria-disabled={(!dirty || Boolean(error) || !budget) && save.state !== "busy" ? true : undefined} onClick={() => void doSave()} className="aria-disabled:opacity-50">
            Save
          </Button>
        </div>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>
    </section>
  );
}

function Preview({
  kind,
  reduced,
  sender,
  project,
  threshold,
  month,
  usedText,
  paceText,
  share,
  also,
  pager,
}: {
  kind: "chat" | "email" | "pager" | "none";
  reduced: boolean;
  sender: string;
  project?: string;
  threshold: number;
  month?: string;
  usedText: string | null;
  paceText: string | null;
  share: number;
  also: string | null;
  pager: string | null;
}) {
  const box = useRef<HTMLDivElement>(null);
  // Switching channels crossfades the preview in place.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || reduced || typeof el.animate !== "function") return;
    const a = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: EASE.out });
    return () => a.cancel();
  }, [reduced]);

  const headline = `${project || "Spend"} has reached ${threshold}% of ${project ? "its" : "the"} ${month ? `${month} ` : ""}budget`;
  return (
    <div ref={box} className="min-h-[104px]">
      {kind === "chat" && (
        <div className="flex gap-2.5">
          <span aria-hidden="true" className="grid size-8 flex-none place-items-center rounded-lg bg-primary text-primary-foreground">
            <Bot className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[12.5px]">
              <span className="truncate font-semibold">{sender}</span>
              <span className="rounded bg-muted px-1 text-[10.5px] font-medium text-muted-foreground">bot</span>
              <span className="text-muted-foreground">now</span>
            </p>
            <p className="mt-0.5 text-[13px]">{headline}.</p>
            <div className="mt-2 grid gap-1.5 rounded-lg bg-muted/60 p-2.5">
              <span className="relative h-1.5 overflow-hidden rounded-full bg-background">
                <span className="absolute inset-0 origin-left rounded-full bg-amber-600 dark:bg-amber-400" style={{ transform: `scaleX(${share})` }} />
              </span>
              <span className="flex flex-wrap justify-between gap-x-3 text-[12px] tabular-nums">
                {usedText && <span>
                  <span className="text-muted-foreground">Spent </span>
                  {usedText}
                </span>}
                {paceText && <span>
                  <span className="text-muted-foreground">Pace </span>
                  {paceText}
                </span>}
              </span>
            </div>
            {(also || pager) && <p className="mt-1.5 text-[11.5px] text-muted-foreground [overflow-wrap:anywhere]">{[also, pager].filter(Boolean).join(" · ")}</p>}
          </div>
        </div>
      )}
      {kind === "email" && (
        <div className="grid gap-1 text-[13px]">
          <p className="text-[12px] text-muted-foreground [overflow-wrap:anywhere]">
            From {sender} · Subject: <span className="text-foreground">Budget alert{project && ` for ${project}`}</span>
          </p>
          <p className="mt-1">{headline}.</p>
          {(usedText || paceText) && <p className="text-muted-foreground tabular-nums">{[usedText && `Spent ${usedText}.`, paceText && `At this pace: ${paceText}.`].filter(Boolean).join(" ")}</p>}
          {pager && <p className="text-[11.5px] text-muted-foreground [overflow-wrap:anywhere]">{pager}</p>}
        </div>
      )}
      {kind === "pager" && (
        <div className="flex items-start gap-2.5 text-[13px]">
          <BellRing aria-hidden="true" className="mt-0.5 size-4 flex-none text-muted-foreground" />
          <p>
            Only the pager is on, and it pages once spend reaches the whole budget. Below 100% nothing is sent.
          </p>
        </div>
      )}
      {kind === "none" && (
        <div className="flex h-full min-h-[104px] items-center justify-center gap-2 text-[13px] text-muted-foreground">
          <CircleAlert aria-hidden="true" className="size-4" />
          Nothing will be sent. Turn on a channel above.
        </div>
      )}
    </div>
  );
}
