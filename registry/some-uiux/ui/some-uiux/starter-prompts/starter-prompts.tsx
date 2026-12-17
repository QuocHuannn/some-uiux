"use client";
/** @registry name="starter-prompts" type="ui" title="Starter Prompts" description="The first screen of an AI chat: a greeting, ideas in tabs that a person can page through, and a message box the ideas fill. It sends, can be stopped, and says when a send failed." */

/**
 * StarterPrompts: what a new chat shows until someone writes.
 *
 * - Ideas are grouped in tabs (All first, empty groups hidden). A fixed number of slots shows at once, so the page never
 *   jumps; "More ideas" pages through the group and wraps, each slot fading its new content in, staggered.
 * - Picking an idea puts its full prompt in the message box and focuses it at the end of the text.
 * - Enter sends, Shift+Enter breaks the line, Escape stops a send in flight. A failed send keeps the text and shows the
 *   reason with Try again; the send button turns into Stop while busy (the same button, so focus stays).
 * - Without onSend the send is simulated and says so.
 *
 * Slots keep their element across tabs and pages, so a focused idea stays focused while its content changes.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { SegmentedControl } from "../segmented-control";

export interface StarterPrompt {
  id: string;
  /** The id of its group (tab). */
  group: string;
  /** Short, verb first: what the idea does. */
  title: string;
  /** One quiet line under the title. */
  detail?: string;
  /** The full message put in the box when picked. */
  prompt: string;
  /** A tool the idea reads from, shown as a small tag ("Orders"). */
  reads?: string;
}

export interface StarterGroup {
  id: string;
  label: string;
  /** A 16px glyph shown in the idea's tile. */
  icon?: ReactNode;
}

export interface StarterPromptsProps {
  /** The heading. */
  greeting: ReactNode;
  /** One line under the heading. */
  description?: ReactNode;
  prompts: StarterPrompt[];
  /** Tabs in order. "All" is added in front; groups without ideas are hidden. */
  groups: StarterGroup[];
  /** The tab open first. Default "all". */
  defaultGroup?: string;
  /** Ideas on screen at once. Default 3. */
  count?: number;
  /** Placeholder slots in the same size while ideas load. */
  loading?: boolean;
  /** The message box text, controlled. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Called after a picked idea has filled the message box. */
  onPick?: (prompt: StarterPrompt) => void;
  /**
   * Delivers the text. A rejected promise shows its reason with Try again; `signal` aborts on Stop, Escape or unmount.
   * `idea` is set while the text is still exactly a picked idea's prompt. Leave it out for a simulated send.
   */
  onSend?: (text: string, options: { idea?: StarterPrompt; signal: AbortSignal }) => Promise<unknown> | undefined;
  /** Message box placeholder. Default "Write a request, or start from an idea". */
  placeholder?: string;
  /** Name of the first tab. Default "All". */
  allLabel?: string;
  className?: string;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Cycle = () => (
  <svg {...S}>
    <path d="M13 6.5A5 5 0 0 0 3.6 5M3 9.5A5 5 0 0 0 12.4 11" />
    <path d="M3.25 2.5v2.75H6M12.75 13.5v-2.75H10" />
  </svg>
);
const Send = () => (
  <svg {...S} strokeWidth={1.8}>
    <path d="M8 13V3.5M3.75 7.5 8 3.25l4.25 4.25" />
  </svg>
);
const StopGlyph = () => (
  <svg viewBox="0 0 16 16" aria-hidden>
    <rect x="4.25" y="4.25" width="7.5" height="7.5" rx="1.75" fill="currentColor" />
  </svg>
);
const Bulb = () => (
  <svg {...S}>
    <path d="M6 12.25h4M6.5 14.25h3M5.25 9.5A4.25 4.25 0 1 1 10.75 9.5c-.6.5-.9 1.1-.9 1.75H6.15c0-.65-.3-1.25-.9-1.75Z" />
  </svg>
);
const Check = () => (
  <svg {...S} className="size-3.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const Alert = () => (
  <svg {...S} className="size-3.5">
    <circle cx="8" cy="8" r="6" />
    <path d="M8 4.75v3.75M8 11v.25" />
  </svg>
);

type SendState = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; simulated: boolean } | { kind: "error"; message: string };

const ALL = "all";

/** A greeting, ideas in tabs and a message box they fill. */
export function StarterPrompts({
  greeting,
  description,
  prompts,
  groups,
  defaultGroup = ALL,
  count = 3,
  loading = false,
  value,
  defaultValue = "",
  onValueChange,
  onPick,
  onSend,
  placeholder = "Write a request, or start from an idea",
  allLabel = "All",
  className,
}: StarterPromptsProps) {
  const id = useId();
  const [own, setOwn] = useState(defaultValue);
  const text = value ?? own;
  const setText = (v: string) => {
    if (value === undefined) setOwn(v);
    onValueChange?.(v);
  };
  const shown = groups.filter((g) => prompts.some((p) => p.group === g.id));
  const tabs = [{ id: ALL, label: allLabel }, ...shown];
  const [groupPick, setGroup] = useState(defaultGroup);
  // A group that lost its ideas (or never had any) falls back to All.
  const group = tabs.some((t) => t.id === groupPick) ? groupPick : ALL;
  const pool = group === ALL ? prompts : prompts.filter((p) => p.group === group);
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(pool.length / count));
  const at = page % pages;
  const slots = Array.from({ length: count }, (_, i) => pool[at * count + i] ?? (pool.length > count ? pool[(at * count + i) % pool.length] : undefined));
  // Bumped by a tab change or More ideas so every slot fades its new content in.
  const [turn, setTurn] = useState(0);
  const [picked, setPicked] = useState<StarterPrompt | null>(null);
  const [send, setSend] = useState<SendState>({ kind: "idle" });
  const [said, setSaid] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  // The box text as of the last render, read when a send settles: an idea picked meanwhile must survive it.
  const latest = useRef(text);
  useEffect(() => {
    latest.current = text;
  });
  const abort = useRef<AbortController | null>(null);
  const timer = useRef(0);
  const busy = send.kind === "sending";
  const groupOf = (gid: string) => groups.find((g) => g.id === gid);

  useEffect(
    () => () => {
      abort.current?.abort();
      window.clearTimeout(timer.current);
    },
    [],
  );

  const chooseGroup = (g: string) => {
    setGroup(g);
    setPage(0);
    setTurn((n) => n + 1);
  };
  const more = () => {
    setPage((p) => p + 1);
    setTurn((n) => n + 1);
    setSaid(`More ideas, set ${((at + 1) % pages) + 1} of ${pages}`);
  };
  const pick = (p: StarterPrompt) => {
    setText(p.prompt);
    setPicked(p);
    if (send.kind !== "sending") setSend({ kind: "idle" });
    setSaid(`Message box filled with “${p.title}”`);
    onPick?.(p);
    // Focus the box with the caret after the text, once React has written it.
    requestAnimationFrame(() => {
      const el = area.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  };

  const submit = async () => {
    const message = text.trim();
    if (!message || busy) return;
    const ctrl = new AbortController();
    abort.current = ctrl;
    setSend({ kind: "sending" });
    setSaid("Sending");
    const prompt = picked && picked.prompt.trim() === message ? picked : null;
    try {
      if (onSend) await onSend(message, { idea: prompt ?? undefined, signal: ctrl.signal });
      else
        await new Promise<void>((resolve, reject) => {
          timer.current = window.setTimeout(resolve, 1300);
          ctrl.signal.addEventListener("abort", () => {
            window.clearTimeout(timer.current);
            reject(new DOMException("Stopped", "AbortError"));
          });
        });
      if (ctrl.signal.aborted) return;
      setSend({ kind: "sent", simulated: !onSend });
      setSaid(onSend ? "Sent" : "Sent. This is a sample: nothing left the page");
      // Clear only what was sent; text written or picked while sending stays.
      if (latest.current.trim() === message) {
        setText("");
        setPicked(null);
      }
    } catch (err) {
      if (ctrl.signal.aborted) return;
      const reason = err instanceof Error && err.message ? err.message : "The message could not be sent.";
      setSend({ kind: "error", message: reason });
      setSaid(`Not sent. ${reason}`);
    } finally {
      if (abort.current === ctrl) abort.current = null;
    }
  };
  const stop = () => {
    abort.current?.abort();
    abort.current = null;
    setSend({ kind: "idle" });
    setSaid("Stopped. Your text is still in the box");
  };
  const retry = () => {
    // Try again leaves; the message box takes focus.
    area.current?.focus();
    void submit();
  };

  const status =
    send.kind === "sent" ? (
      <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
        <Check />
        {send.simulated ? "Sent (sample, nothing left the page)" : "Sent"}
      </span>
    ) : send.kind === "error" ? (
      <span className="inline-flex min-w-0 items-center gap-1.5 text-red-600 dark:text-red-400">
        <Alert />
        <span className="min-w-0 truncate">{send.message}</span>
      </span>
    ) : send.kind === "sending" ? (
      <span>Sending… Esc stops</span>
    ) : (
      <span className="hidden @[420px]:inline">Enter sends · Shift+Enter for a new line</span>
    );

  return (
    <section
      aria-labelledby={`${id}-h`}
      data-slot="starter-prompts"
      className={cn("@container w-full max-w-3xl rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xs @[480px]:p-6", className)}
    >
      <header className="grid justify-items-center gap-1.5 text-center">
        <span className="grid size-9 place-items-center rounded-full bg-muted text-muted-foreground [&_svg]:size-[18px]">
          <Bulb />
        </span>
        <h2 id={`${id}-h`} className="text-balance text-[19px] font-semibold tracking-[-0.01em] @[480px]:text-[22px]">
          {greeting}
        </h2>
        {description && <p className="max-w-md text-pretty text-[13.5px] text-muted-foreground">{description}</p>}
      </header>

      <div className="mt-5 flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          {/* Narrow: the tabs scroll inside, their ends fading out so a cut-off tab reads as more to scroll. */}
          <div className="-mx-1 overflow-x-auto px-1 py-0.5 [scrollbar-width:none] @max-[520px]:[mask-image:linear-gradient(to_right,transparent,black_10px,black_calc(100%-14px),transparent)]">
            {loading ? (
              <div className="h-8 w-56 animate-pulse rounded-[10px] bg-muted motion-reduce:animate-none" aria-hidden />
            ) : (
              <SegmentedControl
                role="tablist"
                aria-label="Idea groups"
                size="sm"
                className="w-max"
                value={group}
                onValueChange={chooseGroup}
                options={tabs.map((t) => ({ value: t.id, label: t.label, id: `${id}-tab-${t.id}`, controls: `${id}-panel` }))}
              />
            )}
          </div>
        </div>
        <Button variant="ghost" size="sm" icon={<Cycle />} onClick={more} disabled={loading || pool.length <= count} aria-label="More ideas" className="@[440px]:hidden" />
        <Button variant="ghost" size="sm" icon={<Cycle />} onClick={more} disabled={loading || pool.length <= count} className="hidden @[440px]:inline-flex">
          More ideas
        </Button>
      </div>

      <div
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={loading ? undefined : `${id}-tab-${group}`}
        aria-label={loading ? "Loading ideas" : undefined}
        aria-busy={loading || undefined}
        className="mt-3 grid gap-2 @[560px]:grid-cols-3"
      >
        {slots.map((p, i) =>
          loading ? (
            <div key={i} aria-hidden className="grid h-[104px] content-start gap-2 rounded-xl border border-border p-3">
              <span className="size-7 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
              <span className="h-3 w-3/4 animate-pulse rounded bg-muted motion-reduce:animate-none" />
              <span className="h-3 w-1/2 animate-pulse rounded bg-muted motion-reduce:animate-none" />
            </div>
          ) : p ? (
            <button
              key={i}
              type="button"
              onClick={() => pick(p)}
              aria-label={`${p.title}${p.reads ? `, reads ${p.reads}` : ""}, ${groupOf(p.group)?.label ?? ""}`}
              className={cn(
                "group grid min-h-[104px] content-start rounded-xl border border-border bg-background p-3 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/60 dark:bg-transparent dark:hover:bg-muted/50",
                focusRing,
              )}
            >
              <span key={turn} className="grid content-start gap-2 [animation:su-starter-in_220ms_var(--su-ease-out,ease-out)_both] motion-reduce:animate-none" style={{ animationDelay: `${i * 40}ms` }}>
                <span className="flex items-center justify-between gap-2">
                  <span className="grid size-7 place-items-center rounded-lg bg-muted text-muted-foreground [&_svg]:size-4">{groupOf(p.group)?.icon ?? <Bulb />}</span>
                  {p.reads && <span className="truncate rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">Reads {p.reads}</span>}
                </span>
                <span className="text-[13.5px] leading-snug font-medium text-foreground">{p.title}</span>
                {p.detail && <span className="line-clamp-2 text-[12.5px] leading-snug text-muted-foreground">{p.detail}</span>}
              </span>
            </button>
          ) : (
            <div key={i} aria-hidden className="hidden min-h-[104px] rounded-xl border border-dashed border-border @[560px]:block" />
          ),
        )}
        {!loading && pool.length === 0 && <p className="col-span-full py-6 text-center text-[13px] text-muted-foreground">No ideas yet. Write your own below.</p>}
      </div>

      <form
        className={cn("mt-4 rounded-xl border border-border bg-background focus-within:border-ring dark:bg-[color-mix(in_srgb,var(--muted)_35%,var(--card))]", busy && "opacity-95")}
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        // Escape stops a send from anywhere in the box, the Stop button included.
        onKeyDown={(e) => {
          if (e.key === "Escape" && busy) {
            e.preventDefault();
            stop();
          }
        }}
      >
        <label htmlFor={`${id}-box`} className="sr-only">
          Message
        </label>
        <textarea
          ref={area}
          id={`${id}-box`}
          value={text}
          rows={3}
          readOnly={busy}
          placeholder={placeholder}
          onChange={(e) => {
            setText(e.target.value);
            if (send.kind === "sent") setSend({ kind: "idle" });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void submit();
            }
          }}
          className="block max-h-48 min-h-[76px] w-full resize-none bg-transparent px-3.5 pt-3 text-[14px] leading-relaxed text-foreground outline-none placeholder:text-muted-foreground"
        />
        <div className="flex min-h-11 items-center justify-between gap-2 px-2.5 pb-2.5 pl-3.5 text-[12px] text-muted-foreground">
          <span className="min-w-0 truncate">{status}</span>
          <span className="flex flex-none items-center gap-1.5">
            {send.kind === "error" && (
              <Button type="button" variant="secondary" size="sm" onClick={retry}>
                Try again
              </Button>
            )}
            <Button
              // Always type="button": the click flips Send and Stop, and a submit type restored mid-click would send again.
              type="button"
              size="sm"
              variant={busy ? "secondary" : "primary"}
              icon={busy ? <StopGlyph /> : <Send />}
              aria-label={busy ? "Stop" : "Send"}
              aria-disabled={!busy && !text.trim() ? true : undefined}
              onClick={busy ? stop : () => void submit()}
              className="rounded-full aria-disabled:opacity-50"
            />
          </span>
        </div>
      </form>
      <p role="status" className="sr-only">
        {said}
      </p>
    </section>
  );
}

export default StarterPrompts;
