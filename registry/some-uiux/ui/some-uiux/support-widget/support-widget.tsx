"use client";
/**
 * Support Widget: one help entry point for an app. A Help pill in the corner opens a panel with three views that slide
 * in the direction you travel: Home (search the guides as you type, guides suggested for this page, topics), a guide
 * (the article, a "did this help" question, a way to the team) and a chat with the team (starter questions, a typing
 * indicator, replies, retry for a message that failed).
 *
 * The widget positions itself in the bottom-right corner of its nearest positioned ancestor; give that ancestor
 * `position: fixed` in an app. The chat keeps going while the panel is closed: a reply that lands then shows a count on
 * the pill. Requests take an AbortSignal and are aborted on unmount.
 */

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { useExit } from "@/components/ui/some-uiux/use-floating";
import { Avatar } from "../avatar";
import { Button } from "../button";
import { sampleReply, SAMPLE_GUIDES, SAMPLE_SUGGESTED, SAMPLE_TEAM, searchGuides, type HelpGuide, type SupportAgent } from "./support-widget-data";

export type { GuideBlock, HelpGuide, SupportAgent } from "./support-widget-data";
export { searchGuides } from "./support-widget-data";

export interface SupportWidgetProps {
  guides?: HelpGuide[];
  /** Guide ids listed on Home before anything is typed. */
  suggested?: string[];
  team?: SupportAgent[];
  /** Under the team in the header, such as "Usually replies within 10 minutes". */
  replyTime?: string;
  /** Questions offered in an empty chat. */
  starters?: string[];
  /** Sends a chat message. Resolve with the team's reply to show it, or with nothing; reject to offer Retry. Without it your own help center has no chat. */
  onSend?: (message: string, signal: AbortSignal) => Promise<string | void>;
  /** "Did this help?" answers. */
  onFeedback?: (guideId: string, helpful: boolean) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

type View = { name: "home" } | { name: "guide"; id: string; from: "home" } | { name: "chat"; from: "home" | "guide"; guideId?: string };
type Msg = { id: string; from: "you" | "team"; text: string; state?: "failed" };

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Buoy = () => (
  <svg {...S} className="size-4">
    <circle cx="8" cy="8" r="5.75" />
    <circle cx="8" cy="8" r="2.5" />
    <path d="m4 4 2.2 2.2M12 4 9.8 6.2M4 12l2.2-2.2M12 12 9.8 9.8" />
  </svg>
);
const Close = () => (
  <svg {...S} className="size-4">
    <path d="m4 4 8 8M12 4l-8 8" />
  </svg>
);
const Back = () => (
  <svg {...S} className="size-4">
    <path d="M9.75 3.75 5.5 8l4.25 4.25" />
  </svg>
);
const Search = () => (
  <svg {...S} className="size-4">
    <circle cx="7.25" cy="7.25" r="4.25" />
    <path d="m10.5 10.5 2.75 2.75" />
  </svg>
);
const Chevron = () => (
  <svg {...S} className="size-4 shrink-0 text-muted-foreground">
    <path d="m6.25 4 4 4-4 4" />
  </svg>
);
const Send = () => (
  <svg {...S}>
    <path d="M13.25 2.75 7 9M13.25 2.75l-4 10.5-2.25-4.25-4.25-2.25Z" />
  </svg>
);

/** The query's words marked in `text`. */
function Marked({ text, query }: { text: string; query: string }): ReactNode {
  const words = query.trim().split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return text;
  const parts = text.split(new RegExp(`(${words.join("|")})`, "gi"));
  return parts.map((p, i) => (i % 2 ? <mark key={i} className="rounded-[3px] bg-primary/15 text-foreground">{p}</mark> : p));
}

function wait(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(t);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

const coarse = () => typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
/** Focuses the message box with the caret after any carried-over text. */
const focusEnd = (el: HTMLTextAreaElement | null) => {
  if (!el) return;
  el.focus();
  el.setSelectionRange(el.value.length, el.value.length);
};

export function SupportWidget(props: SupportWidgetProps) {
  // The sample help center shows when no data is given. Your own team answers only through onSend.
  const data = orSample(props, { guides: SAMPLE_GUIDES, suggested: SAMPLE_SUGGESTED, team: SAMPLE_TEAM, replyTime: "Usually replies within 10 minutes", starters: ["How do I skip next week?", "Can I print the list by aisle?"] });
  return <SupportWidgetView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function SupportWidgetView({ data, sample }: { data: SupportWidgetProps; sample: boolean }) {
  const canChat = sample || !!data.onSend;
  const {
    guides = NONE,
    suggested,
    team = NONE,
    replyTime,
    starters = NONE,
    onSend,
    onFeedback,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    className,
  } = data;
  const uid = useId();
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;
  const { mounted, closing } = useExit(open);
  const [view, setView] = useState<View>({ name: "home" });
  const [dir, setDir] = useState<"fwd" | "back" | null>(null);
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const [helpful, setHelpful] = useState<Record<string, boolean>>({});
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const [unread, setUnread] = useState(0);
  const [say, setSay] = useState("");

  const launcher = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const thanks = useRef<HTMLParagraphElement>(null);
  const log = useRef<HTMLOListElement>(null);
  const rows = useRef(new Map<string, HTMLButtonElement>());
  const openRef = useRef(open);
  const viewRef = useRef(view);
  const pendingFocus = useRef<(() => void) | null>(null);
  const controllers = useRef(new Set<AbortController>());
  const nextId = useRef(0);

  useEffect(() => {
    openRef.current = open;
    viewRef.current = view;
  });
  useEffect(() => {
    const set = controllers.current;
    return () => set.forEach((c) => c.abort());
  }, []);
  // Focus moves after the view it targets has rendered.
  useEffect(() => {
    const f = pendingFocus.current;
    pendingFocus.current = null;
    f?.();
  });
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, typing, view]);

  const lead = team[0]?.name.split(/\s+/)[0] ?? "The team";

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOwnOpen(next);
    onOpenChange?.(next);
    if (next) {
      setUnread(0);
      pendingFocus.current = () => {
        if (viewRef.current.name === "home" && !coarse()) searchRef.current?.focus();
        else if (viewRef.current.name === "chat" && !coarse()) focusEnd(composer.current);
        else panel.current?.focus();
      };
    } else launcher.current?.focus();
  };

  const go = (next: View, d: "fwd" | "back", focus: () => void, words: string) => {
    setView(next);
    setDir(d);
    pendingFocus.current = focus;
    setSay(words);
  };
  const openGuide = (g: HelpGuide) => go({ name: "guide", id: g.id, from: "home" }, "fwd", () => heading.current?.focus(), `Guide: ${g.title}.`);
  const openChat = (from: "home" | "guide", guideId?: string, prefill?: string) => {
    if (prefill) setDraft(prefill);
    // Replies that landed while you were elsewhere in the panel are on screen now.
    setUnread(0);
    go({ name: "chat", from, guideId }, "fwd", () => (coarse() ? panel.current?.focus() : focusEnd(composer.current)), `Chat with ${lead} and the team.`);
  };
  const back = () => {
    const v = viewRef.current;
    if (v.name === "chat" && v.from === "guide" && v.guideId) {
      const g = guides.find((x) => x.id === v.guideId);
      if (g) return go({ name: "guide", id: g.id, from: "home" }, "back", () => heading.current?.focus(), `Guide: ${g.title}.`);
    }
    const id = v.name === "guide" ? v.id : null;
    go({ name: "home" }, "back", () => (id && rows.current.get(id) ? rows.current.get(id)?.focus() : searchRef.current?.focus()), "Help home.");
  };

  const results = query.trim() ? searchGuides(guides, query) : topic ? guides.filter((g) => g.topic === topic) : suggested ? guides.filter((g) => suggested.includes(g.id)) : guides;
  const topics = [...new Set(guides.map((g) => g.topic))];
  const shownActive = Math.min(active, results.length - 1);

  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" && results[0]) {
      e.preventDefault();
      setActive(0);
      rows.current.get(results[0].id)?.focus();
    } else if (e.key === "Enter" && query.trim() && results[0]) {
      e.preventDefault();
      openGuide(results[0]);
    } else if (e.key === "Escape" && query) {
      e.preventDefault();
      e.stopPropagation();
      setQuery("");
      setSay("Search cleared.");
    }
  };
  const onRowKey = (e: KeyboardEvent, i: number) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const to = e.key === "ArrowDown" ? Math.min(results.length - 1, i + 1) : i - 1;
    setActive(to);
    if (to < 0) searchRef.current?.focus();
    else {
      const g = results[to];
      if (g) rows.current.get(g.id)?.focus();
    }
  };

  const send = async (raw: string, replaceId?: string) => {
    const text = raw.trim();
    if (!text) return;
    const id = replaceId ?? `m${nextId.current++}`;
    setMsgs((m) => (replaceId ? m.map((x) => (x.id === id ? { ...x, state: undefined } : x)) : [...m, { id, from: "you", text }]));
    if (!replaceId) setDraft("");
    setTyping(true);
    const c = new AbortController();
    controllers.current.add(c);
    try {
      const reply = onSend ? await onSend(text, c.signal) : (await wait(1500, c.signal), sampleReply(text));
      if (c.signal.aborted) return;
      if (reply) {
        setMsgs((m) => [...m, { id: `m${nextId.current++}`, from: "team", text: reply }]);
        // In the open chat the log announces the reply itself.
        if (!openRef.current || viewRef.current.name !== "chat") {
          setUnread((n) => n + 1);
          setSay(`New reply from ${lead}.`);
        }
      }
    } catch {
      if (c.signal.aborted) return;
      setMsgs((m) => m.map((x) => (x.id === id ? { ...x, state: "failed" } : x)));
      setSay("Your message wasn't sent. Retry is next to it.");
    } finally {
      controllers.current.delete(c);
      if (!c.signal.aborted) setTyping(controllers.current.size > 0);
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void send(draft);
  };

  const onPanelKey = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || e.defaultPrevented || !open) return;
    e.stopPropagation();
    setOpen(false);
  };

  const guide = view.name === "guide" ? guides.find((g) => g.id === view.id) : undefined;
  const youSent = msgs.some((m) => m.from === "you");
  const title = view.name === "chat" ? `Chat with ${lead}` : "Help";

  return (
    <div className={cn("pointer-events-none absolute inset-0 z-10 flex flex-col items-end justify-end gap-3 p-3 sm:p-4", className)} onKeyDown={onPanelKey}>
      <MotionStyle />
      {mounted && (
        <div
          ref={panel}
          id={`${uid}-panel`}
          role="dialog"
          aria-labelledby={`${uid}-title`}
          tabIndex={-1}
          data-state={closing ? "closed" : "open"}
          className={cn(
            "pointer-events-auto flex max-h-[33rem] min-h-0 w-full flex-1 max-w-[22rem] flex-col overflow-hidden rounded-2xl bg-popover text-popover-foreground outline-none",
            "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_24px_48px_-16px_rgb(0_0_0/0.35),0_4px_12px_rgb(0_0_0/0.06)]",
            "origin-bottom-right transition-[opacity,scale,translate] duration-(--su-dur) ease-(--su-ease-out) starting:translate-y-2 starting:scale-95 starting:opacity-0 data-[state=closed]:pointer-events-none data-[state=closed]:translate-y-2 data-[state=closed]:scale-95 data-[state=closed]:opacity-0 data-[state=closed]:duration-(--su-dur-fast) motion-reduce:transition-none",
          )}
        >
          <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
            {view.name !== "home" ? (
              <Button variant="ghost" size="sm" icon={<Back />} aria-label={view.name === "chat" && view.from === "guide" ? "Back to the guide" : "Back to help home"} onClick={back} />
            ) : (
              <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-primary/12 text-primary">
                <Buoy />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <h2 id={`${uid}-title`} className="truncate text-[14px] leading-5 font-semibold">
                {title}
              </h2>
              {replyTime && <p className="truncate text-[12px] leading-4 text-muted-foreground">{replyTime}</p>}
            </div>
            {view.name === "home" && (
              <span className="flex -space-x-1 [--avatar-ring:var(--popover)]" aria-hidden="true">
                {team.slice(0, 3).map((a) => (
                  <Avatar key={a.name} label={a.name} src={a.avatar} size="sm" shape="circle" ring decorative />
                ))}
              </span>
            )}
            <Button variant="ghost" size="sm" icon={<Close />} aria-label="Close help" onClick={() => setOpen(false)} />
          </div>

          <div key={`${view.name}-${view.name === "guide" ? view.id : ""}`} className={cn("flex min-h-0 flex-1 flex-col motion-reduce:animate-none", dir === "fwd" && "[animation:su-support-widget-fwd_240ms_var(--su-ease-out)]", dir === "back" && "[animation:su-support-widget-back_240ms_var(--su-ease-out)]")}>
            {view.name === "home" && (
              <>
                <div className="min-h-0 flex-1 overflow-y-auto px-3 pt-3 pb-2">
                  <label className="relative flex items-center">
                    <span className="sr-only">Search the guides</span>
                    <span className="pointer-events-none absolute left-2.5 text-muted-foreground">
                      <Search />
                    </span>
                    <input
                      ref={searchRef}
                      role="searchbox"
                      type="text"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setActive(-1);
                        setTopic(null);
                        const n = e.target.value.trim() ? searchGuides(guides, e.target.value).length : 0;
                        setSay(e.target.value.trim() ? `${n} ${n === 1 ? "guide" : "guides"} found.` : "");
                      }}
                      onKeyDown={onSearchKey}
                      placeholder="Search the guides"
                      aria-controls={results.length ? `${uid}-results` : undefined}
                      autoComplete="off"
                      className={cn("h-9 w-full rounded-[10px] bg-muted/60 pr-3 pl-8 text-[13.5px] shadow-[inset_0_0_0_1px_var(--border)] outline-none placeholder:text-muted-foreground pointer-coarse:h-10", focusRing)}
                    />
                  </label>

                  {!query.trim() && (
                    <div role="group" aria-label="Topics" className="mt-3 flex flex-wrap gap-1.5">
                      {topics.map((t) => (
                        <button
                          key={t}
                          type="button"
                          aria-pressed={topic === t}
                          onClick={() => {
                            setTopic(topic === t ? null : t);
                            setActive(-1);
                          }}
                          className={cn("rounded-full px-2.5 py-1 text-[12.5px] shadow-[0_0_0_1px_var(--border)] transition-colors hover:bg-muted pointer-coarse:py-2", topic === t && "bg-foreground text-background shadow-none hover:bg-foreground/90", focusRing)}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  )}

                  <h3 className="mt-4 mb-1 text-[12px] font-medium text-muted-foreground">{query.trim() ? `${results.length} ${results.length === 1 ? "guide" : "guides"}` : topic ? topic : suggested ? "Suggested for this page" : "Guides"}</h3>
                  {results.length === 0 ? (
                    <div className="rounded-[10px] bg-muted/50 px-3 py-4 text-[13px]">
                      <p className="break-words">{query.trim() ? `No guide mentions “${query.trim()}”.` : "No guides here yet."}</p>
                      {canChat && <button type="button" onClick={() => openChat("home", undefined, query.trim())} className={cn("mt-1 rounded-[4px] font-medium underline decoration-foreground/30 underline-offset-2 hover:decoration-foreground", focusRing)}>
                        Ask the team instead
                      </button>}
                    </div>
                  ) : (
                    <ul id={`${uid}-results`} className="-mx-1">
                      {results.map((g, i) => (
                        <li key={g.id}>
                          <button
                            ref={(el) => {
                              if (el) rows.current.set(g.id, el);
                              else rows.current.delete(g.id);
                            }}
                            type="button"
                            onClick={() => openGuide(g)}
                            onKeyDown={(e) => onRowKey(e, i)}
                            onFocus={() => setActive(i)}
                            className={cn("flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left transition-colors hover:bg-muted/70", shownActive === i && "bg-muted/50", focusRing)}
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block text-[13.5px] leading-5 font-medium break-words">
                                <Marked text={g.title} query={query} />
                              </span>
                              <span className="block text-[12.5px] leading-[18px] text-muted-foreground break-words">
                                <Marked text={g.summary} query={query} />
                              </span>
                            </span>
                            <Chevron />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {canChat && <div className="border-t border-border p-3">
                  <Button variant="secondary" size="lg" className="w-full" onClick={() => openChat("home")}>
                    Message the team
                  </Button>
                </div>}
              </>
            )}

            {view.name === "guide" && guide && (
              <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-4">
                <p className="text-[12px] text-muted-foreground">
                  {guide.topic} · {guide.minutes} min read · Updated {guide.updated}
                </p>
                <h3 ref={heading} tabIndex={-1} className="mt-1 text-[16px] leading-6 font-semibold tracking-tight break-words outline-none">
                  {guide.title}
                </h3>
                <div className="mt-2 flex flex-col gap-2.5 text-[13.5px] leading-[21px]">
                  {guide.body.map((blk, i) =>
                    blk.kind === "text" ? (
                      <p key={i} className="break-words">
                        {blk.text}
                      </p>
                    ) : (
                      <ul key={i} className="flex flex-col gap-1.5 rounded-[10px] bg-muted/50 p-3 text-[13px]">
                        {blk.items.map((t) => (
                          <li key={t} className="flex gap-2 break-words">
                            <span aria-hidden="true" className="mt-[8px] size-1 shrink-0 rounded-full bg-muted-foreground" />
                            {t}
                          </li>
                        ))}
                      </ul>
                    ),
                  )}
                </div>
                <div className="mt-4 border-t border-border pt-3">
                  {helpful[guide.id] === undefined ? (
                    <div role="group" aria-label="Did this answer your question?" className="flex flex-wrap items-center gap-2">
                      <span className="w-full text-[13px]">Did this answer your question?</span>
                      {[true, false].map((yes) => (
                        <Button
                          key={String(yes)}
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setHelpful((h) => ({ ...h, [guide.id]: yes }));
                            onFeedback?.(guide.id, yes);
                            pendingFocus.current = () => thanks.current?.focus();
                          }}
                        >
                          {yes ? "Yes" : "Not really"}
                        </Button>
                      ))}
                    </div>
                  ) : (
                    <p ref={thanks} tabIndex={-1} className="text-[13px] outline-none">
                      {helpful[guide.id] ? "Glad it helped. Thanks for letting us know." : "Thanks, we'll use that to improve this guide."}
                    </p>
                  )}
                  {canChat && <button type="button" onClick={() => openChat("guide", guide.id)} className={cn("mt-3 rounded-[4px] text-[13px] font-medium underline decoration-foreground/30 underline-offset-2 hover:decoration-foreground", focusRing)}>
                    Still stuck? Message the team
                  </button>}
                </div>
              </div>
            )}

            {view.name === "chat" && (
              <>
                <ol ref={log} role="log" aria-label={`Messages with ${lead}`} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 py-3">
                  <li className="flex items-end gap-2">
                    <Avatar label={team[0]?.name ?? "Support"} src={team[0]?.avatar} size="sm" shape="circle" decorative />
                    <span className="max-w-[80%] rounded-[12px] rounded-bl-[4px] bg-muted px-3 py-2 text-[13px] leading-[19px] break-words">
                      <span className="sr-only">{lead}: </span>
                      {sample ? `Hi, I'm ${lead}. Ask anything about your plan, your list or billing and someone from the team will answer here.` : `Hi${team[0] ? `, I'm ${lead}` : ""}. Ask anything and someone from the team will answer here.`}
                    </span>
                  </li>
                  {msgs.map((m) => (
                    <li key={m.id} className={cn("flex items-end gap-2 [animation:su-support-widget-in_200ms_var(--su-ease-out)] motion-reduce:animate-none", m.from === "you" && "flex-col items-end")}>
                      {m.from === "team" && <Avatar label={team[0]?.name ?? "Support"} src={team[0]?.avatar} size="sm" shape="circle" decorative />}
                      <span className={cn("max-w-[80%] rounded-[12px] px-3 py-2 text-[13px] leading-[19px] break-words whitespace-pre-wrap", m.from === "you" ? "rounded-br-[4px] bg-primary text-primary-foreground" : "rounded-bl-[4px] bg-muted")}>
                        <span className="sr-only">{m.from === "you" ? "You: " : `${lead}: `}</span>
                        {m.text}
                      </span>
                      {m.state === "failed" && (
                        <span className={cn("flex items-center gap-2 text-[12px]", STATE_TEXT.failed)}>
                          Not sent
                          <button
                            type="button"
                            onClick={() => {
                              // Retry goes away as it sends; the composer keeps focus in the chat.
                              composer.current?.focus();
                              void send(m.text, m.id);
                            }}
                            className={cn("rounded-[4px] font-medium underline underline-offset-2", focusRing)}
                          >
                            Retry
                          </button>
                        </span>
                      )}
                    </li>
                  ))}
                  {typing && (
                    <li className="flex items-end gap-2">
                      <Avatar label={team[0]?.name ?? "Support"} src={team[0]?.avatar} size="sm" shape="circle" decorative />
                      <span role="status" aria-label={`${lead} is typing`} className="inline-flex items-center gap-1 rounded-[12px] rounded-bl-[4px] bg-muted px-3 py-2.5">
                        {[0, 1, 2].map((d) => (
                          <span key={d} className="size-1.5 rounded-full bg-muted-foreground/70 [animation:su-support-widget-dot_1s_ease-in-out_infinite] motion-reduce:animate-none" style={{ animationDelay: `${d * 140}ms` }} />
                        ))}
                      </span>
                    </li>
                  )}
                </ol>
                {!youSent && starters.length > 0 && (
                  <div role="group" aria-label="Suggested questions" className="flex flex-wrap justify-end gap-1.5 px-3 pb-2">
                    {starters.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          // The starters disappear once you send; focus waits in the composer.
                          composer.current?.focus();
                          void send(s);
                        }}
                        className={cn("max-w-full rounded-full px-2.5 py-1 text-left text-[12.5px] break-words shadow-[0_0_0_1px_var(--border)] transition-colors hover:bg-muted pointer-coarse:py-2", focusRing)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
                <form onSubmit={submit} className="flex items-end gap-2 border-t border-border p-3">
                  <label className="min-w-0 flex-1">
                    <span className="sr-only">Message to the team</span>
                    <textarea
                      ref={composer}
                      value={draft}
                      rows={1}
                      maxLength={1000}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          void send(draft);
                        }
                      }}
                      placeholder={`Write to ${lead}…`}
                      className={cn("block max-h-28 min-h-9 w-full resize-none rounded-[10px] bg-muted/60 px-3 py-2 text-[13.5px] leading-5 shadow-[inset_0_0_0_1px_var(--border)] outline-none [field-sizing:content] placeholder:text-muted-foreground", focusRing)}
                    />
                  </label>
                  <Button type="submit" size="md" icon={<Send />} aria-label="Send message" aria-disabled={!draft.trim() || undefined} className="pointer-coarse:size-10" />
                </form>
              </>
            )}
          </div>
        </div>
      )}

      <button
        ref={launcher}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={mounted ? `${uid}-panel` : undefined}
        aria-label={unread ? `Help, ${unread} new ${unread === 1 ? "reply" : "replies"}` : "Help"}
        onClick={() => setOpen(!open)}
        className={cn(
          "pointer-events-auto relative inline-flex h-11 items-center gap-2 rounded-full bg-primary pr-4 pl-3.5 text-[14px] font-medium text-primary-foreground shadow-[0_8px_24px_-8px_rgb(0_0_0/0.45)] transition-transform active:scale-[.96] motion-reduce:transform-none",
          focusRing,
        )}
      >
        <span key={open ? "x" : "b"} aria-hidden="true" className="grid [animation:su-m-pop_200ms_var(--su-ease-out)] motion-reduce:animate-none">
          {open ? <Close /> : <Buoy />}
        </span>
        Help
        {unread > 0 && (
          <span aria-hidden="true" className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-destructive px-1 text-[11px] leading-5 font-semibold text-white tabular-nums ring-2 ring-background [animation:su-m-pop_220ms_var(--su-ease-out)] motion-reduce:animate-none">
            {unread}
          </span>
        )}
      </button>
      <p className="sr-only" aria-live="polite">
        {say}
      </p>
    </div>
  );
}
