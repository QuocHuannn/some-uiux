"use client";
/** @registry name="template-forum" type="block" title="Forum" description="A forum about one machine, where every solved question says which part it was, so typing a symptom lights the parts that caused it before." */

/**
 * ForumTemplate: marking an answer means saying which part it was, so the solved questions add up to a drawing. Type what
 * the machine does and the drawing shows what it turned out to be for the people who asked before.
 */
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { formatRelative } from "@/components/ui/some-uiux/relative-time/relative-time";
import { AskPage, EMPTY_ASK, type AskDraft } from "./ask";
import { DEMO_COMING, DEMO_ME, DEMO_NOW, DEMO_SEEN, PILVI } from "./forum-data";
import { aboutPart, apply, lastAt, list, plural, readQuery, reported, search, tally, times, unread, type Change, type Forum, type Found, type Post, type Thread, type Word } from "./forum-utils";
import { Machine, MACHINE_CSS, type Drawing } from "./machine";
import { MOPED } from "./moped";
import { DISPLAY, LINK, Marked, ON_WALL, PartLabel, verdict, WRAP, type Ctx } from "./shared";
import { ReportedPage, ThreadPage, type ReplyDraft } from "./thread";
import { followLinks, go, useFocusAfter, useHash, useKept } from "./use-kept";

export { PILVI, DEMO_NOW } from "./forum-data";
export type { Drawing } from "./machine";
export type { Change, Forum, Person, Post, Thread } from "./forum-utils";

export interface ForumTemplateProps {
  /** Everything in the forum. Default: a made-up one about a made-up moped. */
  forum?: Forum;
  /** Or a way to get it: the page shows itself loading, and a retry when this rejects. */
  load?: () => Promise<Forum>;
  /** The machine with a tag for every part. Default the moped. */
  drawing?: Drawing;
  /** Who is reading. Default the first person. A person with `mod` can hide posts and close threads. */
  me?: string;
  /** Saves a change. Reject with an Error to keep things as they were and show the message. */
  onSave?: (change: Change) => Promise<void>;
  /** Called with a way to add posts by others as they arrive; return what stops it. */
  listen?: (add: (thread: string, post: Post) => void) => () => void;
  /** Until when somebody has read each thread, by thread id. Kept in the browser from then on. */
  seen?: Record<string, string>;
  /** Where drafts and what was read are kept in this browser. null keeps nothing. */
  storageKey?: string | null;
  /** ISO time to stand still at, for tests and screenshots. */
  now?: string;
  theme?: "auto" | "light" | "dark";
  className?: string;
}

/* A garage wall in petrol green, a white moped with a red tank, and the yellow of a warning lamp for the culprit only.
   At night the wall goes dark and the paint catches the light. */
const LIGHT: PaletteVars = {
  "--background": "#fafcfb",
  "--foreground": "#0e211f",
  "--card": "#ffffff",
  "--card-foreground": "#0e211f",
  "--popover": "#ffffff",
  "--popover-foreground": "#0e211f",
  "--muted": "#e3ebe8",
  "--muted-foreground": "#4b5f5b",
  "--border": "rgb(14 33 31 / 0.15)",
  "--input": "rgb(14 33 31 / 0.32)",
  "--secondary": "#e3ebe8",
  "--secondary-foreground": "#0e211f",
  "--accent": "#e3ebe8",
  "--accent-foreground": "#0e211f",
  "--primary": "#0d655a",
  "--primary-foreground": "#ffffff",
  "--destructive": "#a82a1a",
  "--ring": "#0d655a",
  "--su-accent": "#0d655a",
  "--su-accent-foreground": "#ffffff",
  "--alarm": "#a82a1a",
  "--wall": "#0f7467",
  "--wall-ink": "#ffffff",
  "--wall-soft": "#d3ebe6",
  "--floor": "#0a5b51",
  "--shadow": "#06463e",
  "--ghost": "#5fb0a4",
  "--ghost-soft": "#2c897c",
  "--field": "#ffffff",
  "--field-ink": "#0e211f",
  "--body": "#f6f4ec",
  "--line": "#0b2b27",
  "--seat": "#e2432f",
  "--metal": "#c3ccca",
  "--dark": "#51605e",
  "--tyre": "#152a28",
  "--rim": "#aab6b3",
  "--glass": "#fff6c8",
  "--tag": "#ffffff",
  "--tag-ink": "#0b2b27",
  "--lit": "#ffd21f",
  "--lit-ink": "#231b00",
  "--found": "#fff0ad",
  "--answer": "#fff8dc",
};
const DARK: PaletteVars = {
  "--background": "#0b1413",
  "--foreground": "#e9f1ee",
  "--card": "#132120",
  "--card-foreground": "#e9f1ee",
  "--popover": "#182a28",
  "--popover-foreground": "#e9f1ee",
  "--muted": "#1b2d2b",
  "--muted-foreground": "#a3b8b3",
  "--border": "rgb(233 241 238 / 0.16)",
  "--input": "rgb(233 241 238 / 0.32)",
  "--secondary": "#1f3432",
  "--secondary-foreground": "#e9f1ee",
  "--accent": "#1f3432",
  "--accent-foreground": "#e9f1ee",
  "--primary": "#6fd3c3",
  "--primary-foreground": "#04231f",
  "--destructive": "#ff9d8c",
  "--ring": "#6fd3c3",
  "--su-accent": "#6fd3c3",
  "--su-accent-foreground": "#04231f",
  "--alarm": "#ffa392",
  "--wall": "#0e2b28",
  "--wall-ink": "#eef6f3",
  "--wall-soft": "#a9c6c0",
  "--floor": "#091d1b",
  "--shadow": "#050f0e",
  "--ghost": "#3f756d",
  "--ghost-soft": "#24504a",
  "--field": "#f1f5f3",
  "--field-ink": "#0e211f",
  "--body": "#e9e6da",
  "--line": "#04100f",
  "--seat": "#d8402d",
  "--metal": "#a9b6b3",
  "--dark": "#4a5a57",
  "--tyre": "#24403c",
  "--rim": "#7f918d",
  "--glass": "#ffe98a",
  "--tag": "#d9e5e1",
  "--tag-ink": "#04100f",
  "--lit": "#ffd21f",
  "--lit-ink": "#231b00",
  "--found": "#5b4b05",
  "--answer": "#29260f",
};
const STYLE = `${paletteCss("garage", LIGHT, DARK)}${MACHINE_CSS}
@keyframes su-garage-in{from{opacity:0;transform:translateY(8px)}}
.su-garage-in{animation:su-garage-in 220ms ease-out}
@media (prefers-reduced-motion:reduce){.su-garage-in{animation:none}}`;

const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export function ForumTemplate({ forum: given, load, drawing = MOPED, me, onSave, listen, seen, storageKey, now: fixed, theme = "auto", className }: ForumTemplateProps) {
  const demo = !given && !load;
  const [forum, setForum] = useState<Forum | null>(given ?? (load ? null : PILVI));
  const [failed, setFailed] = useState(false);
  const [turn, setTurn] = useState(0);
  const ask = useRef(load);
  useEffect(() => {
    if (given || !ask.current) return;
    let stale = false;
    ask.current().then(
      (f) => !stale && setForum(f),
      () => !stale && setFailed(true),
    );
    return () => {
      stale = true;
    };
  }, [turn, given]);

  return (
    <div
      data-palette="garage"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("@container/forum min-h-full overflow-x-clip bg-background text-foreground [--display:var(--su-display,'Avenir_Next_Condensed','Bahnschrift_SemiCondensed','Roboto_Condensed','Arial_Narrow',sans-serif)]", theme === "dark" && "dark", className)}
    >
      <style>{STYLE}</style>
      <MotionStyle />
      {forum ? (
        <Garage first={forum} drawing={drawing} me={me ?? (demo ? DEMO_ME : undefined)} onSave={onSave} listen={listen} demo={demo} seen={seen ?? (demo ? DEMO_SEEN : undefined)} storageKey={storageKey === undefined ? `su-forum-${forum.name}` : storageKey} fixed={fixed ?? (demo ? DEMO_NOW : undefined)} still={!!fixed} />
      ) : (
        <main aria-busy={!failed} aria-label={failed ? undefined : "Opening the forum"} className="min-h-dvh">
          <div className="bg-(--wall) text-(--wall-ink)">
            <div className={cn(WRAP, "py-16")}>
              {failed ? (
                <>
                  <h1 className={cn(DISPLAY, "text-[40px] leading-[1.05]")}>The forum didn’t open.</h1>
                  <p className="mt-3 max-w-[46ch] text-[17px] leading-relaxed">Nothing you wrote is lost. Most likely the signal dropped on the way.</p>
                  <Button
                    size="lg"
                    variant="secondary"
                    className="mt-6"
                    onClick={() => {
                      setFailed(false);
                      setTurn((n) => n + 1);
                    }}
                  >
                    Try again
                  </Button>
                </>
              ) : (
                <>
                  <Skeleton className="h-11 w-72 max-w-full opacity-40" />
                  <Skeleton className="mt-5 h-14 w-full max-w-[34rem] opacity-40" />
                </>
              )}
            </div>
          </div>
          {!failed && (
            <div className={cn(WRAP, "grid gap-6 py-10")}>
              {[0, 1, 2].map((i) => (
                <div key={i}>
                  <Skeleton className="h-6 w-2/3" />
                  <Skeleton className="mt-2 h-4 w-full max-w-[40rem]" />
                </div>
              ))}
            </div>
          )}
        </main>
      )}
    </div>
  );
}

interface Kept {
  ask: AskDraft;
  replies: Record<string, ReplyDraft>;
  seen: Record<string, string>;
}
type Status = "all" | "solved" | "open" | "following";

function Garage({ first, drawing, me: meId, onSave, listen, demo, seen: seenAtFirst, storageKey, fixed, still }: { first: Forum; drawing: Drawing; me?: string; onSave?: ForumTemplateProps["onSave"]; listen?: ForumTemplateProps["listen"]; demo: boolean; seen?: Record<string, string>; storageKey: string | null; fixed?: string; still: boolean }) {
  const [forum, setForum] = useState(first);
  const me = forum.people.find((p) => p.id === meId) ?? forum.people[0]!;
  const kept = useKept<Kept>(storageKey, { ask: EMPTY_ASK, replies: {}, seen: seenAtFirst ?? {} });
  const root = useRef<HTMLDivElement>(null);

  /* The clock: read after mount, and moving, so "just now" does not stay just now. The demo's clock starts at its own moment. */
  const [now, setNow] = useState<number | null>(fixed ? Date.parse(fixed) : null);
  useEffect(() => {
    if (still) return;
    const from = Date.now();
    const base = fixed ? Date.parse(fixed) : from;
    const tick = () => setNow(base + Date.now() - from);
    const soon = requestAnimationFrame(tick);
    const every = setInterval(tick, 15000);
    return () => {
      cancelAnimationFrame(soon);
      clearInterval(every);
    };
  }, [fixed, still]);

  const save = useCallback(
    async (change: Change) => {
      if (onSave) await onSave(change);
      else await pause(350);
      setForum((f) => apply(f, change));
    },
    [onSave],
  );
  const add = useCallback((thread: string, post: Post) => setForum((f) => apply(f, { kind: "reply", thread, post })), []);
  useEffect(() => listen?.(add), [listen, add]);

  const ctx: Ctx = useMemo(
    () => ({
      forum,
      drawing,
      me,
      now,
      save,
      person: (id) => forum.people.find((p) => p.id === id) ?? { id, name: "Somebody who left", place: "" },
      the: (id) => forum.parts.find((p) => p.id === id)?.the ?? "something else",
      when: (iso) => {
        const at = Date.parse(iso);
        const o = { locale: forum.locale, timeZone: forum.timeZone };
        if (now !== null && now - at < 60000) return "just now";
        return now === null || now - at > 6 * 864e5 ? new Intl.DateTimeFormat(o.locale, { day: "numeric", month: "long", year: "numeric", timeZone: o.timeZone }).format(at) : formatRelative(at, now, o);
      },
    }),
    [forum, drawing, me, now, save],
  );

  /* Where in the forum: "", "ask", "reported", "hot-hill" or "hot-hill/hh2". */
  const [route, post] = useHash().split("/") as [string, string | undefined];
  const thread = forum.threads.find((t) => t.id === route);
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>("all");
  const [part, setPart] = useState<string | null>(null);

  /* Replies in the demo turn up while the thread is open. */
  useEffect(() => {
    const coming = demo ? DEMO_COMING[route] : undefined;
    if (!coming) return;
    const timers = coming.map((x) => setTimeout(() => add(route, x.post), x.after * 1000));
    return () => timers.forEach(clearTimeout);
  }, [demo, route, add]);

  /* A new page starts at its top with its heading in focus; going back to the front finds the place that was left. */
  const left = useRef(0);
  const was = useRef(route);
  const [long, setLong] = useState(false);
  useEffect(() => {
    const from = was.current;
    if (from === route) return;
    was.current = route;
    if (post) return;
    // Not returned: scrollTo gives back a promise in newer browsers.
    scrollTo(0, route ? 0 : left.current);
    const find = (what: string) => root.current?.querySelector<HTMLElement>(what);
    (route ? find("h1") : (find(`a[href="#${CSS.escape(from)}"]`) ?? find("main h2")))?.focus({ preventScroll: true });
  }, [route, post]);
  useEffect(() => {
    if (route) return;
    const note = () => (left.current = scrollY);
    addEventListener("scroll", note, { passive: true });
    return () => removeEventListener("scroll", note);
  }, [route]);

  const waiting = me.mod ? reported(forum.threads).length : 0;
  const draft = kept.value.ask;
  const hasDraft = !!(draft.title || draft.when || draft.tried);

  const header = (
    <header className={cn(WRAP, "flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4")}>
      <a href="#" className={cn(DISPLAY, "min-w-0 rounded-[3px] text-[23px] leading-tight [overflow-wrap:anywhere]", focusRing, ON_WALL)}>
        {forum.name}
      </a>
      <nav aria-label="Forum" className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px]">
        {waiting > 0 && (
          <a href="#reported" className={cn(LINK, ON_WALL, "py-1.5 font-semibold")}>
            {waiting} reported
          </a>
        )}
        <a href="#ask" aria-current={route === "ask" ? "page" : undefined} className={cn(LINK, ON_WALL, "py-1.5 font-semibold")}>
          {hasDraft && kept.ready ? "Finish your question" : "Ask a question"}
        </a>
      </nav>
    </header>
  );

  if (route === "ask")
    return (
      <div ref={root} onClick={followLinks}>
        <AskPage
          ctx={ctx}
          header={header}
          draft={draft}
          kept={kept.kept}
          onDraft={(next) => kept.set((k) => ({ ...k, ask: typeof next === "function" ? next(k.ask) : next }))}
          onAsked={(t) => {
            kept.set((k) => ({ ...k, ask: EMPTY_ASK, seen: { ...k.seen, [t.id]: t.posts[0]!.at } }));
            go(t.id);
          }}
        />
      </div>
    );
  if (route === "reported" && me.mod)
    return (
      <div ref={root} onClick={followLinks}>
        <ReportedPage ctx={ctx} header={header} />
      </div>
    );
  if (thread)
    return (
      <div ref={root} onClick={followLinks}>
        <ThreadPage
          key={thread.id}
          ctx={ctx}
          header={header}
          thread={thread}
          at={post}
          seen={kept.value.seen[thread.id]}
          ready={kept.ready}
          kept={kept.kept}
          onSeen={(iso) => kept.set((k) => ((k.seen[thread.id] ?? "") >= iso ? k : { ...k, seen: { ...k.seen, [thread.id]: iso } }))}
          draft={kept.value.replies[thread.id]}
          onDraft={(next) =>
            kept.set((k) => {
              const replies = { ...k.replies };
              if (next) replies[thread.id] = next;
              else delete replies[thread.id];
              return { ...k, replies };
            })
          }
        />
      </div>
    );
  if (route)
    return (
      <div ref={root} onClick={followLinks}>
        <div className="bg-(--wall) text-(--wall-ink)">
          {header}
          <main className={cn(WRAP, "min-h-[60dvh] pt-10 pb-16")}>
            <h1 tabIndex={-1} className={cn(DISPLAY, "text-[40px] leading-[1.05] outline-none")}>
              There’s nothing here.
            </h1>
            <p className="mt-3 max-w-[46ch] text-[17px] leading-relaxed">
              The thread was taken down, or the link lost a piece on its way to you.{" "}
              <a href="#" className={cn(LINK, ON_WALL, "font-semibold")}>
                Search the forum
              </a>
            </p>
          </main>
        </div>
      </div>
    );
  return (
    <div ref={root} onClick={followLinks}>
      <Front
        ctx={ctx}
        header={header}
        text={text}
        onText={(t) => {
          setText(t);
          setPart(null);
        }}
        status={status}
        onStatus={setStatus}
        part={part}
        onPart={setPart}
        seen={kept.value.seen}
        drafts={kept.ready ? kept.value.replies : {}}
        long={long}
        onLong={() => setLong(true)}
        asking={hasDraft}
        onAsk={() => {
          // What was searched for becomes the title, unless a question is already half written.
          if (!hasDraft && text.trim()) kept.set((k) => ({ ...k, ask: { ...k.ask, title: text.trim().replace(/^./, (c) => c.toUpperCase()) } }));
          go("ask");
        }}
      />
    </div>
  );
}

/* ── The front: a symptom, the machine, and what was asked before ── */

function Front({ ctx, header, text, onText, status, onStatus, part, onPart, seen, drafts, long, onLong, asking, onAsk }: { ctx: Ctx; header: ReactNode; text: string; onText: (t: string) => void; status: Status; onStatus: (s: Status) => void; part: string | null; onPart: (p: string | null) => void; seen: Record<string, string>; drafts: Record<string, ReplyDraft>; long: boolean; onLong: () => void; /** A question is half written. */ asking: boolean; onAsk: () => void }) {
  const { forum, drawing, me } = ctx;
  const field = useRef<HTMLInputElement>(null);
  const top = useRef<HTMLHeadingElement>(null);
  const focusAfter = useFocusAfter();
  const query = useDeferredValue(text);
  const words = useMemo(() => readQuery(query, forum.words), [query, forum.words]);
  const { found, some, close } = useMemo(() => search(forum.threads, words), [forum.threads, words]);
  const asked = useMemo(() => found.filter((f) => f.asked).map((f) => f.thread), [found]);
  const counts = useMemo(() => new Map(tally(asked, forum.parts).map((x) => [x.part.id, x.count])), [asked, forum.parts]);
  const all = useMemo(() => tally(forum.threads, forum.parts), [forum]);
  const most = all.filter((x) => x.count === all[0]?.count);
  const faults = forum.threads.filter((t) => !t.talk).length;
  const solved = forum.threads.filter((t) => t.answer).length;
  const searching = words.length > 0;
  /** Something was typed, but only words that every question has. */
  const vague = !searching && /[\p{L}\p{N}]{2}/u.test(query);
  const nearly = status === "all" && !part ? close.slice(0, 5) : [];

  const fits = (t: Thread, s: Status) => s === "all" || (s === "solved" ? !!t.answer : s === "open" ? !t.answer && !t.talk : !!t.followers?.includes(me.id));
  const rows = found.filter((f) => fits(f.thread, status) && (!part || aboutPart(f.thread, part)));
  if (!searching) rows.sort((a, b) => lastAt(b.thread) - lastAt(a.thread));
  const news = forum.threads.filter((t) => t.followers?.includes(me.id)).reduce((n, t) => n + unread(t, me.id, seen[t.id]), 0);
  const picked = part ? forum.parts.find((p) => p.id === part) : undefined;
  const pickedFixed = part ? (counts.get(part) ?? 0) : 0;
  const cap = long || searching || part ? rows.length : 10;
  const rowsRef = useRef<HTMLUListElement>(null);
  const clear = () => {
    onText("");
    onStatus("all");
    field.current?.focus();
  };

  return (
    <>
      <div className="relative overflow-hidden bg-(--wall) text-(--wall-ink)">
        {header}
        <div className={cn(WRAP, "relative grid gap-x-12 @min-[64rem]/forum:grid-cols-[minmax(0,25rem)_minmax(0,1fr)]")}>
          <div className="pt-3 @min-[64rem]/forum:pt-8 @min-[64rem]/forum:pb-20">
            <h1 className={cn(DISPLAY, "text-[44px] leading-[0.98] text-balance @min-[44rem]/forum:text-[64px]")}>
              <label htmlFor="su-forum-q">What is it doing?</label>
            </h1>
            <form role="search" onSubmit={(e) => (e.preventDefault(), rows.length ? focusAfter(() => top.current, "start") : undefined)} className="relative mt-4">
              <input
                ref={field}
                id="su-forum-q"
                type="search"
                autoComplete="off"
                enterKeyHint="search"
                value={text}
                onChange={(e) => onText(e.target.value)}
                aria-describedby="su-forum-say"
                placeholder={forum.examples[0]}
                className={cn("h-14 w-full rounded-[min(10px,calc(var(--radius,1rem)*99))] bg-(--field) ps-4 pe-14 text-[19px] text-(--field-ink) placeholder:text-[#5a6b68] [&::-webkit-search-cancel-button]:hidden", focusRing, "outline-offset-3", ON_WALL)}
              />
              {text && (
                <button type="button" aria-label="Clear the search" onClick={clear} className={cn("absolute end-1.5 top-1.5 grid size-11 cursor-pointer place-items-center rounded-[min(8px,calc(var(--radius,1rem)*99))] text-(--field-ink) hover:bg-black/8", focusRing, "focus-visible:-outline-offset-2 focus-visible:outline-(--field-ink)")}>
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-5">
                    <path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" />
                  </svg>
                </button>
              )}
            </form>
            <p id="su-forum-say" role="status" className="mt-4 min-h-[4.800rem] max-w-[44ch] text-[17px] leading-relaxed text-pretty">
              {searching ? (
                !found.length ? (
                  "Nobody has asked that yet."
                ) : (
                  <>
                    {some && "No question has all of those words. With most of them: "}
                    {verdict(found, ctx)}
                  </>
                )
              ) : vague ? (
                <>That could be any of them. Say what it does, or when: “{forum.examples[0]}”.</>
              ) : (
                <>
                  This forum is about {forum.about}. {solved} of {faults} questions ended with somebody knowing which part it was.{most.length > 0 && most.length < 4 && ` Most often it was ${list(most.map((x) => x.part.the))}.`}
                </>
              )}
            </p>
            {!searching && (
              <ul aria-label="Try" className="mt-2 flex flex-wrap gap-2 pb-2">
                {forum.examples.map((x) => (
                  <li key={x}>
                    <button
                      type="button"
                      onClick={() => {
                        onText(x);
                        field.current?.focus({ preventScroll: true });
                      }}
                      className={cn("min-h-9 cursor-pointer rounded-[min(8px,calc(var(--radius,1rem)*99))] bg-(--floor) px-3 text-[15px] hover:bg-(--shadow) pointer-coarse:min-h-11", focusRing, ON_WALL)}
                    >
                      {x}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="relative mx-auto w-full max-w-[46rem] self-end mb-2 @min-[44rem]/forum:mb-5">
            <div aria-hidden="true" className="absolute inset-x-[-100vw] -bottom-5 bg-(--floor)" style={{ top: `${((drawing.ground ?? drawing.height) / drawing.height) * 100}%` }} />
            <Machine
              drawing={drawing}
              parts={forum.parts}
              counts={counts}
              lit={part ? [part] : searching ? [...counts.keys()] : undefined}
              picked={part ?? undefined}
              onPick={(p) => onPart(p === part ? null : p)}
              label={`${drawing.name}. Pick a part to see its questions`}
            />
          </div>
        </div>
      </div>

      <main className={cn(WRAP, "pt-8 pb-16")}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 ref={top} tabIndex={-1} className={cn(DISPLAY, "min-w-0 scroll-mt-5 text-[27px] leading-tight outline-none [overflow-wrap:anywhere]")}>
            {picked ? `${picked.name}: ${pickedFixed ? `it was this ${times(pickedFixed)}` : "never the culprit"}${searching ? " here" : ""}` : searching ? `${plural(found.length, "thread")} with ${some ? "most of " : ""}“${text.trim()}”` : "Latest"}
          </h2>
          <SegmentedControl
            aria-label="Show"
            value={status}
            onValueChange={(v) => onStatus(v as Status)}
            options={[
              { value: "all", label: "All" },
              { value: "solved", label: "Solved" },
              { value: "open", label: "Open" },
              { value: "following", label: news ? `Following ${news}` : "Following" },
            ]}
          />
        </div>
        {picked && (
          <Button size="sm" variant="secondary" className="mt-3" onClick={() => (onPart(null), focusAfter(() => top.current))}>
            Show every part
          </Button>
        )}
        {rows.length ? (
          <ul ref={rowsRef} className="mt-4">
            {rows.slice(0, cap).map((f) => (
              <Row key={f.thread.id} f={f} ctx={ctx} words={words} fresh={f.thread.followers?.includes(me.id) || seen[f.thread.id] ? unread(f.thread, me.id, seen[f.thread.id]) : 0} draft={!!drafts[f.thread.id]?.text} />
            ))}
          </ul>
        ) : (
          <div className="mt-4 border-t border-border pt-8">
            <p className={cn(DISPLAY, "text-[23px] leading-tight")}>
              {!found.length ? "Then you’re the first." : status === "following" ? "You don’t follow any of these." : status === "open" ? "None of these is still open." : "None of these is solved yet."}
            </p>
            <p className="mt-2 max-w-[52ch] text-[16px] leading-relaxed text-muted-foreground">
              {!found.length
                ? `Try it with fewer words, or say what it does instead of what you think it is. Otherwise ${asking ? "finish the question you’ve already started" : `ask: “${text.trim()}” is already filled in as the title`}.`
                : status === "following"
                  ? "Press Follow in a thread and it turns up here, with a count of what is new."
                  : `${found.length === 1 ? "There is one thread" : `There are ${found.length} threads`} without this filter.`}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {!found.length && (
                <Button size="lg" onClick={onAsk}>
                  {asking ? "Finish your question" : "Ask it"}
                </Button>
              )}
              <Button
                size="lg"
                variant="secondary"
                onClick={() => {
                  if (!found.length) return clear();
                  onStatus("all");
                  onPart(null);
                  focusAfter(() => top.current);
                }}
              >
                {found.length ? "Show them all" : "Clear the search"}
              </Button>
            </div>
          </div>
        )}
        {rows.length > cap && (
          <div className="border-t border-border pt-5">
            <Button
              size="lg"
              variant="secondary"
              onClick={() => {
                onLong();
                focusAfter(() => rowsRef.current?.children[cap]?.querySelector("a"));
              }}
            >
              Show the other {rows.length - cap}
            </Button>
          </div>
        )}
        {searching && nearly.length > 0 && (
          <section aria-labelledby="su-forum-nearly">
            <h2 id="su-forum-nearly" className={cn(DISPLAY, "border-t border-border pt-8 text-[21px] leading-tight")}>
              Nearly the same
            </h2>
            <ul className="mt-3">
              {nearly.map((f) => (
                <Row key={f.thread.id} f={f} ctx={ctx} words={words} fresh={0} draft={!!drafts[f.thread.id]?.text} />
              ))}
            </ul>
          </section>
        )}
        {searching && rows.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border pt-6">
            <p className="max-w-[52ch] text-[16px] leading-relaxed">None of these is what yours does? Then it’s worth asking.</p>
            <Button size="lg" onClick={onAsk}>
              {asking ? "Finish your question" : "Ask about yours"}
            </Button>
          </div>
        )}
      </main>
    </>
  );
}

function Row({ f, ctx, words, fresh, draft }: { f: Found; ctx: Ctx; words: Word[]; fresh: number; draft: boolean }) {
  const t = f.thread;
  const replies = t.posts.length - 1;
  const first = t.posts[0]!;
  return (
    <li className="relative grid gap-x-8 gap-y-1 border-t border-border py-4 @min-[52rem]/forum:grid-cols-[minmax(0,1fr)_11rem_10rem]">
      <div className="min-w-0">
        <h3 className="text-[18px] leading-snug font-semibold text-pretty [overflow-wrap:anywhere]">
          <a href={`#${t.id}`} className={cn("rounded-[3px] after:absolute after:inset-0 hover:underline hover:underline-offset-[3px]", focusRing)}>
            <Marked text={t.title} words={words} />
          </a>
        </h3>
        <p className="mt-1 line-clamp-2 max-w-[70ch] text-[15.500px] leading-relaxed text-muted-foreground">
          {!f.asked && <span className="text-foreground">In a reply: </span>}
          <Marked text={f.line || first.body} words={words} />
        </p>
      </div>
      <p className="text-[15px] leading-relaxed">
        {t.answer ? <PartLabel ctx={ctx} part={t.answer.part} /> : t.talk ? "Just talk" : t.closed ? "Closed" : <span className="font-semibold">Still open</span>}
        {draft && <span className="ms-2 text-(--alarm) @min-[52rem]/forum:ms-0 @min-[52rem]/forum:block">Your reply isn’t sent</span>}
      </p>
      <p className="text-[15px] leading-relaxed text-muted-foreground">
        {ctx.when(new Date(lastAt(t)).toISOString())}
        <span className="@min-[52rem]/forum:hidden">, </span>
        <br className="hidden @min-[52rem]/forum:block" />
        {fresh ? <strong className="font-semibold text-primary">{fresh} new</strong> : replies ? plural(replies, "reply", "replies") : "No replies yet"}
      </p>
    </li>
  );
}
