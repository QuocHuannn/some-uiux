"use client";
/** @registry name="feature-voting" type="ui" title="Feature Voting" description="A public ideas board: people vote on requests and the counts roll in place, Top, New and Trending glide the rows into their new order, and the box for a new idea lists close matches while you type so people vote instead of posting the same thing twice. Status chips, optimistic votes and posts that roll back on failure, a signed-out mode." */

/*
 * Feature Voting. The order of rows is state, recomputed only when the sort changes or an idea is posted, so a vote
 * never moves the row under the pointer; useFlip glides rows when the order does change. Votes are optimistic: the
 * row flips at once, `onVote` runs with its own AbortController (a newer vote on the same row aborts the older one),
 * and a rejection puts the row back and says so. The composer scores existing titles by shared words while you type
 * and offers up to three of them, each with its own vote button. Posting adds the idea on top with your vote; a
 * rejected post removes it and gives the draft back. Callbacks run in handlers or promise callbacks, never inside a
 * state updater.
 *
 * Optional board extras: `statusFilter` adds a row of status filters with live counts, `areas` lets a new idea pick
 * its area, and a request with a `thread` opens its comments in place with a reply field (optimistic, like votes).
 */

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle, Odometer, useFlip } from "@/lib/some-uiux/motion";
import { Badge, type BadgeTone } from "../badge";
import { Button } from "../button";
import { Input } from "../input";
import { SegmentedControl } from "../segmented-control";

export type RequestStatus = "review" | "planned" | "progress" | "shipped";

export interface FeatureRequest {
  id: string;
  title: string;
  details?: string;
  votes: number;
  /** Whether the current person has voted. */
  voted?: boolean;
  status: RequestStatus;
  /** A product area label, e.g. "Mobile". */
  area?: string;
  comments?: number;
  /** ISO date; New sorts by it. */
  createdAt: string;
  /** Votes in the last seven days; Trending sorts by it. */
  trend?: number;
  /** The comments themselves. When set, the count opens them in place with a reply field, and its length is the count. */
  thread?: FeatureReply[];
}

export interface FeatureReply {
  id: string;
  /** Who wrote it, as shown. */
  by: string;
  body: string;
  /** When, as shown: "2 days ago". */
  when: string;
  /** Written by your staff: gets a Team tag. */
  staff?: boolean;
}

export type StatusFilter = "all" | RequestStatus;

export type VotingSort = "top" | "new" | "trending";

export interface FeatureVotingProps {
  title?: string;
  description?: string;
  defaultRequests: FeatureRequest[];
  defaultSort?: VotingSort;
  onSortChange?: (sort: VotingSort) => void;
  /** Saves a vote. Reject to roll it back. The signal aborts when the same row is voted on again. */
  onVote?: (id: string, voted: boolean, signal: AbortSignal) => Promise<void>;
  /** Saves a new idea. Resolve with the saved request (its id replaces the temporary one), or reject to roll back. */
  onSubmit?: (draft: { title: string; details: string; area?: string }, signal: AbortSignal) => Promise<FeatureRequest | void>;
  /** Ranks possible duplicates for a draft title. Default: shared words. */
  findSimilar?: (query: string, requests: FeatureRequest[]) => FeatureRequest[];
  /** Title of a request becomes a link or button when set. */
  onOpenRequest?: (id: string) => void;
  /** Signed-out: votes and the composer are disabled, with this message. */
  signedOutMessage?: string;
  /** Adds a row of status filters (All, then each status) with live counts. */
  statusFilter?: boolean;
  /** Areas a new idea can be filed under, picked in the composer. The first is preselected. */
  areas?: string[];
  /** Saves a reply on a request with a `thread`. The comment shows at once; resolve with the saved one or reject to take it back. */
  onReply?: (requestId: string, body: string, signal: AbortSignal) => Promise<FeatureReply | void>;
  /** Author name on new comments. Default "You". */
  currentUser?: string;
  className?: string;
}

export const STATUS: Record<RequestStatus, { label: string; tone: BadgeTone }> = {
  review: { label: "Under review", tone: "neutral" },
  planned: { label: "Planned", tone: "info" },
  progress: { label: "Building", tone: "warning" },
  shipped: { label: "Shipped", tone: "success" },
};

/** The dot colour of each status, matching its badge. */
const STATUS_DOT: Record<RequestStatus, string> = { review: "bg-muted-foreground", planned: "bg-sky-500", progress: "bg-amber-500", shipped: "bg-emerald-500" };

const STOP = new Set(["the", "and", "for", "with", "from", "into", "add", "allow", "let", "can", "support", "option", "ability", "able", "when", "your", "our", "you"]);

/** Lowercased content words, singular-ish. */
export function words(s: string): string[] {
  return (s.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => (w.length > 4 ? w.replace(/(ies|es|s)$/, (m) => (m === "ies" ? "y" : "")) : w));
}

/** Default duplicate finder: requests sharing at least one content word (or a prefix of 4+ letters), most shared first. */
export function similarRequests(query: string, requests: FeatureRequest[], limit = 3): FeatureRequest[] {
  const q = words(query);
  if (!q.length) return [];
  return requests
    .map((r) => {
      const t = words(`${r.title} ${r.area ?? ""}`);
      const score = q.reduce((n, w) => n + (t.some((x) => x === w || (w.length >= 4 && (x.startsWith(w) || w.startsWith(x)) && x.length >= 4)) ? 1 : 0), 0);
      return { r, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.r.votes - a.r.votes)
    .slice(0, limit)
    .map((x) => x.r);
}

export function sortRequests(list: FeatureRequest[], sort: VotingSort): string[] {
  const by: Record<VotingSort, (a: FeatureRequest, b: FeatureRequest) => number> = {
    top: (a, b) => b.votes - a.votes,
    new: (a, b) => b.createdAt.localeCompare(a.createdAt),
    trending: (a, b) => (b.trend ?? 0) - (a.trend ?? 0) || b.votes - a.votes,
  };
  return [...list].sort(by[sort]).map((r) => r.id);
}

const Chevron = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3.5">
    <path d="M4 10l4-4 4 4" />
  </svg>
);
const Bubble = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden className="size-3.5">
    <path d="M3 3.5h10v7H7l-3 2.5v-2.5H3v-7Z" />
  </svg>
);

const MAX_TITLE = 100;

export function FeatureVoting({
  title = "Ideas",
  description = "Vote for what should come next, or suggest something new.",
  defaultRequests,
  defaultSort = "top",
  onSortChange,
  onVote,
  onSubmit,
  findSimilar = similarRequests,
  onOpenRequest,
  signedOutMessage,
  statusFilter = false,
  areas,
  onReply,
  currentUser = "You",
  className,
}: FeatureVotingProps) {
  const uid = useId();
  const [items, setItems] = useState(defaultRequests);
  const [sort, setSort] = useState<VotingSort>(defaultSort);
  const [order, setOrder] = useState(() => sortRequests(defaultRequests, defaultSort));
  const [draft, setDraft] = useState("");
  const [details, setDetails] = useState("");
  const [posting, setPosting] = useState(false);
  const [formError, setFormError] = useState("");
  const [live, setLive] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [area, setArea] = useState(areas?.[0] ?? "");
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [replyErrors, setReplyErrors] = useState<Record<string, string>>({});
  const filterRef = useRef<HTMLDivElement>(null);
  const threadToggles = useRef(new Map<string, HTMLButtonElement>());
  const comments = useRef(new Set<AbortController>());
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef(items);
  const votes = useRef(new Map<string, AbortController>());
  const post = useRef<AbortController | null>(null);
  const tempId = useRef(0);
  useFlip(listRef);
  useEffect(() => {
    itemsRef.current = items;
  });
  useEffect(() => {
    const v = votes.current;
    const cs = comments.current;
    return () => {
      v.forEach((c) => c.abort());
      cs.forEach((c) => c.abort());
      post.current?.abort();
    };
  }, []);

  const signedOut = signedOutMessage !== undefined;
  const byId = new Map(items.map((r) => [r.id, r]));
  const all = order.map((id) => byId.get(id)).filter((r): r is FeatureRequest => !!r);
  const rows = filter === "all" ? all : all.filter((r) => r.status === filter);
  const total = rows.reduce((n, r) => n + r.votes, 0);
  const similar = draft.trim().length >= 3 ? findSimilar(draft, items).slice(0, 3) : [];

  const patch = (id: string, fn: (r: FeatureRequest) => FeatureRequest) => {
    const next = itemsRef.current.map((r) => (r.id === id ? fn(r) : r));
    itemsRef.current = next;
    setItems(next);
  };

  const vote = (id: string) => {
    const r = itemsRef.current.find((x) => x.id === id);
    if (!r || signedOut) return;
    const want = !r.voted;
    patch(id, (x) => ({ ...x, voted: want, votes: x.votes + (want ? 1 : -1) }));
    setLive(`${want ? "Voted for" : "Removed your vote from"} ${r.title}.`);
    if (!onVote) return;
    votes.current.get(id)?.abort();
    const c = new AbortController();
    votes.current.set(id, c);
    onVote(id, want, c.signal).then(
      () => {
        if (votes.current.get(id) === c) votes.current.delete(id);
      },
      () => {
        if (c.signal.aborted) return;
        votes.current.delete(id);
        patch(id, (x) => (x.voted === want ? { ...x, voted: !want, votes: x.votes + (want ? -1 : 1) } : x));
        setLive(`Your vote on ${r.title} was not saved. Try again.`);
      },
    );
  };

  const changeSort = (s: string) => {
    const next = s as VotingSort;
    setSort(next);
    setOrder(sortRequests(itemsRef.current, next));
    onSortChange?.(next);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const t = draft.trim().replace(/\s+/g, " ");
    if (posting || signedOut) return;
    if (t.length < 6) {
      setFormError("Give the idea a short title, at least six characters.");
      inputRef.current?.focus();
      return;
    }
    const d = details.trim();
    tempId.current += 1;
    const id = `${uid}-new-${tempId.current}`;
    const chosenArea = areas?.length ? (areas.includes(area) ? area : areas[0]) : undefined;
    const fresh: FeatureRequest = { id, title: t, details: d || undefined, votes: 1, voted: true, status: "review", area: chosenArea, comments: 0, createdAt: "9999-12-31", trend: 1, ...(onReply || items.some((r) => r.thread) ? { thread: [] } : {}) };
    const next = [fresh, ...itemsRef.current];
    itemsRef.current = next;
    setItems(next);
    setOrder((o) => [id, ...o]);
    setDraft("");
    setDetails("");
    setFormError("");
    // A new idea is Under review: a filter that would hide it goes back to All so the post is visible.
    if (filter !== "all" && filter !== "review") setFilter("all");
    // Post idea disables itself on an empty draft; keep focus in the composer instead of dropping it.
    inputRef.current?.focus();
    if (!onSubmit) {
      setLive(`Posted “${t}” with your vote.`);
      return;
    }
    setPosting(true);
    setLive("Posting your idea.");
    const c = new AbortController();
    post.current = c;
    onSubmit({ title: t, details: d, ...(chosenArea ? { area: chosenArea } : {}) }, c.signal).then(
      (saved) => {
        if (c.signal.aborted) return;
        setPosting(false);
        if (saved) {
          const swapped = itemsRef.current.map((r) => (r.id === id ? { ...saved, voted: true } : r));
          itemsRef.current = swapped;
          setItems(swapped);
          setOrder((o) => o.map((x) => (x === id ? saved.id : x)));
        }
        setLive(`Posted “${t}” with your vote.`);
      },
      (err: unknown) => {
        if (c.signal.aborted) return;
        setPosting(false);
        const rest = itemsRef.current.filter((r) => r.id !== id);
        itemsRef.current = rest;
        setItems(rest);
        setOrder((o) => o.filter((x) => x !== id));
        setDraft(t);
        setDetails(d);
        const msg = err instanceof Error && err.message ? err.message : "Your idea was not posted.";
        setFormError(`${msg} Your text is still here.`);
        setLive(`Not posted. ${msg}`);
        inputRef.current?.focus();
      },
    );
  };

  const toggleThread = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const closeThread = (id: string) => {
    setOpen((s) => {
      const n = new Set(s);
      n.delete(id);
      return n;
    });
    threadToggles.current.get(id)?.focus();
  };

  const reply = (e: FormEvent, r: FeatureRequest) => {
    e.preventDefault();
    const text = (replies[r.id] ?? "").trim();
    if (!text || signedOut) return;
    tempId.current += 1;
    const temp: FeatureReply = { id: `${uid}-c-${tempId.current}`, by: currentUser, body: text, when: "just now" };
    patch(r.id, (x) => ({ ...x, thread: [...(x.thread ?? []), temp], comments: (x.thread?.length ?? x.comments ?? 0) + 1 }));
    setReplies((m) => ({ ...m, [r.id]: "" }));
    setReplyErrors((m) => ({ ...m, [r.id]: "" }));
    // Comment disables itself on an empty field: keep focus in the field it belongs to.
    document.getElementById(`${uid}-re-${r.id}`)?.focus();
    setLive(`Comment added to ${r.title}.`);
    if (!onReply) return;
    const c = new AbortController();
    comments.current.add(c);
    onReply(r.id, text, c.signal).then(
      (saved) => {
        comments.current.delete(c);
        if (c.signal.aborted || !saved) return;
        patch(r.id, (x) => ({ ...x, thread: x.thread?.map((m) => (m.id === temp.id ? saved : m)) }));
      },
      (err: unknown) => {
        comments.current.delete(c);
        if (c.signal.aborted) return;
        patch(r.id, (x) => ({ ...x, thread: x.thread?.filter((m) => m.id !== temp.id), comments: Math.max(0, (x.comments ?? 1) - 1) }));
        // Put the text back in front of anything typed since, so two failed replies both survive.
        setReplies((m) => ({ ...m, [r.id]: m[r.id] ? `${text} ${m[r.id]}` : text }));
        const msg = err instanceof Error && err.message ? err.message : "Your comment was not posted.";
        setReplyErrors((m) => ({ ...m, [r.id]: `${msg} Your text is back in the field.` }));
        setLive(`Comment not posted. ${msg}`);
      },
    );
  };

  const FILTERS: StatusFilter[] = ["all", "review", "planned", "progress", "shipped"];
  const filterKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = FILTERS.length;
    const to = { ArrowRight: (i + 1) % n, ArrowDown: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setFilter(FILTERS[to]!);
    const btn = filterRef.current?.querySelectorAll<HTMLButtonElement>("[role=radio]")[to];
    btn?.focus();
    btn?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const titleOf = (r: FeatureRequest): ReactNode =>
    onOpenRequest ? (
      <button type="button" onClick={() => onOpenRequest(r.id)} className={cn("rounded-sm text-left hover:underline", focusRing)}>
        {r.title}
      </button>
    ) : (
      r.title
    );

  const voteButton = (r: FeatureRequest, compact?: boolean) => (
    <button
      type="button"
      onClick={() => vote(r.id)}
      disabled={signedOut}
      aria-pressed={!!r.voted}
      aria-label={`Vote for ${r.title}, ${r.votes} ${r.votes === 1 ? "vote" : "votes"}`}
      title={signedOut ? signedOutMessage : undefined}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-1 rounded-full border text-xs font-semibold tabular-nums transition-[background-color,border-color,color,transform] duration-150 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100",
        focusRing,
        compact ? "h-7 min-w-14 px-2" : "h-8 min-w-16 px-2.5",
        r.voted ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:bg-muted",
      )}
    >
      <Chevron />
      <Odometer value={r.votes} format={(n) => Math.round(n).toLocaleString("en-US")} />
    </button>
  );

  return (
    <section aria-labelledby={`${uid}-t`} className={cn("w-full max-w-[680px] min-w-0 rounded-2xl border border-border bg-card text-card-foreground shadow-sm", className)}>
      <MotionStyle />
      <header className="p-4 pb-3 sm:p-5 sm:pb-3">
        <h3 id={`${uid}-t`} className="text-base font-semibold">
          {title}
        </h3>
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      </header>

      <div className="px-4 sm:px-5">
        {signedOut ? (
          <p className="rounded-xl border border-dashed border-border px-3 py-2.5 text-sm text-muted-foreground">{signedOutMessage}</p>
        ) : (
          <form onSubmit={submit} className="rounded-xl border border-border bg-background p-2">
            <label htmlFor={`${uid}-in`} className="sr-only">
              Suggest an idea
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                ref={inputRef}
                id={`${uid}-in`}
                value={draft}
                maxLength={MAX_TITLE}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (formError) setFormError("");
                }}
                placeholder="Suggest an idea…"
                autoComplete="off"
                invalid={!!formError}
                aria-describedby={formError ? `${uid}-err` : similar.length ? `${uid}-sim` : undefined}
                className="min-w-0 sm:flex-1"
              />
              <Button type="submit" loading={posting} disabled={!draft.trim()}>
                Post idea
              </Button>
            </div>
            <Fold open={draft.trim().length > 0 || !!formError}>
              <div className="grid gap-2 pt-2">
                <label htmlFor={`${uid}-det`} className="sr-only">
                  Details (optional)
                </label>
                <textarea
                  id={`${uid}-det`}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  rows={2}
                  maxLength={600}
                  placeholder="What would it help you do? (optional)"
                  className={cn("w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground", focusRing)}
                />
                {areas?.length ? (
                  <div role="radiogroup" aria-label="Area" className="flex flex-wrap items-center gap-1.5 px-1">
                    <span aria-hidden className="mr-0.5 text-xs text-muted-foreground">
                      Area
                    </span>
                    {areas.map((a) => {
                      // An area dropped from the prop falls back to the first, so the group always has a tab stop.
                      const on = (areas.includes(area) ? area : areas[0]) === a;
                      return (
                        <button
                          key={a}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          tabIndex={on ? 0 : -1}
                          onClick={() => setArea(a)}
                          onKeyDown={(e) => {
                            const i = areas.indexOf(a);
                            const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1 }[e.key];
                            if (to === undefined) return;
                            e.preventDefault();
                            const next = areas[(to + areas.length) % areas.length]!;
                            setArea(next);
                            (e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("[role=radio]")[(to + areas.length) % areas.length])?.focus();
                          }}
                          className={cn("h-7 rounded-full border px-2.5 text-xs transition-colors duration-150 motion-reduce:transition-none", on ? "border-foreground bg-foreground text-background" : "border-border bg-background text-foreground hover:bg-muted", focusRing)}
                        >
                          {a}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-2 px-1 text-xs">
                  {formError ? (
                    <p id={`${uid}-err`} className="text-destructive">
                      {formError}
                    </p>
                  ) : (
                    <span />
                  )}
                  <span className="shrink-0 text-muted-foreground tabular-nums" aria-hidden>
                    {draft.length}/{MAX_TITLE}
                  </span>
                </div>
                {similar.length ? (
                  <div id={`${uid}-sim`} className="rounded-lg bg-muted/60 p-2">
                    <p className="px-1 pb-1.5 text-xs font-medium text-muted-foreground">
                      Already asked? Vote instead of posting a duplicate. <span className="sr-only">{similar.length} similar ideas below the field.</span>
                    </p>
                    <ul className="grid gap-1">
                      {similar.map((r) => (
                        <li key={r.id} className="flex items-center gap-2 rounded-md bg-background px-2 py-1.5">
                          <span className="min-w-0 flex-1 truncate text-sm" title={r.title}>
                            {r.title}
                          </span>
                          {voteButton(r, true)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </Fold>
          </form>
        )}
      </div>

      {statusFilter ? (
        <div className="relative px-4 pt-4 sm:px-5">
          <div ref={filterRef} role="radiogroup" aria-label="Filter by status" className="-mx-1 flex gap-1 overflow-x-auto px-1 py-0.5 pr-6 [scrollbar-width:none] max-sm:[mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)]">
            {FILTERS.map((f, i) => {
              const on = filter === f;
              const count = f === "all" ? items.length : items.filter((r) => r.status === f).length;
              return (
                <button
                  key={f}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  tabIndex={on ? 0 : -1}
                  onClick={() => setFilter(f)}
                  onKeyDown={(e) => filterKey(e, i)}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] whitespace-nowrap transition-colors duration-150 motion-reduce:transition-none",
                    on ? "border-border bg-muted font-medium text-foreground" : "border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                    focusRing,
                  )}
                >
                  {f !== "all" && <span aria-hidden className={cn("size-1.5 rounded-full", STATUS_DOT[f])} />}
                  <span>{f === "all" ? "All" : STATUS[f].label}</span>
                  <span className="text-muted-foreground tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 pb-2 sm:px-5">
        <SegmentedControl
          aria-label="Sort ideas"
          value={sort}
          onValueChange={changeSort}
          options={[
            { value: "top", label: "Top" },
            { value: "new", label: "New" },
            { value: "trending", label: "Trending" },
          ]}
        />
        <span className="text-xs text-muted-foreground tabular-nums">
          {rows.length} {rows.length === 1 ? "idea" : "ideas"}
          {filter !== "all" ? ` ${STATUS[filter].label.toLowerCase()}` : ""} · <Odometer value={total} format={(n) => Math.round(n).toLocaleString("en-US")} /> votes
        </span>
      </div>

      {rows.length ? (
        <ul ref={listRef} aria-label={`Ideas, sorted by ${sort}${filter !== "all" ? `, ${STATUS[filter].label.toLowerCase()} only` : ""}`} className="relative px-2 pb-2 sm:px-3 sm:pb-3">
          {rows.map((r) => (
            <li key={r.id} data-su-flip={r.id} className={cn("flex items-start gap-3 border-t border-border bg-card px-2 py-3 first:border-t-0 sm:px-2.5", r.id.startsWith(`${uid}-new-`) && "animate-[su-feature-voting-in_240ms_ease-out] motion-reduce:animate-none")}>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium break-words">{titleOf(r)}</p>
                {r.details ? <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground break-words">{r.details}</p> : null}
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
                  <Badge tone={STATUS[r.status].tone} dot size="sm">
                    {STATUS[r.status].label}
                  </Badge>
                  {r.area ? <span>{r.area}</span> : null}
                  {r.thread ? (
                    <button
                      type="button"
                      ref={(el) => {
                        if (el) threadToggles.current.set(r.id, el);
                        else threadToggles.current.delete(r.id);
                      }}
                      aria-expanded={open.has(r.id)}
                      aria-controls={`${uid}-th-${r.id}`}
                      aria-label={`${r.thread.length} ${r.thread.length === 1 ? "comment" : "comments"} on ${r.title}`}
                      onClick={() => toggleThread(r.id)}
                      className={cn("-mx-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 hover:bg-muted hover:text-foreground", open.has(r.id) && "text-foreground", focusRing)}
                    >
                      <Bubble />
                      {r.thread.length}
                    </button>
                  ) : r.comments !== undefined ? (
                    <span className="inline-flex items-center gap-1">
                      <Bubble />
                      {r.comments}
                      <span className="sr-only">{r.comments === 1 ? "comment" : "comments"}</span>
                    </span>
                  ) : null}
                </div>
                {r.thread ? (
                  <Fold open={open.has(r.id)}>
                    <div
                      id={`${uid}-th-${r.id}`}
                      className="pt-3"
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          e.preventDefault();
                          closeThread(r.id);
                        }
                      }}
                    >
                      {r.thread.length ? (
                        <ul aria-label={`Comments on ${r.title}`} className="grid gap-2.5 border-l-2 border-border pl-3">
                          {r.thread.map((m) => (
                            <li key={m.id} className={cn("text-[13px]", m.id.startsWith(`${uid}-c-`) && "animate-[su-feature-voting-in_240ms_ease-out] motion-reduce:animate-none")}>
                              <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
                                <span className="font-medium text-foreground">{m.by}</span>
                                {m.staff ? (
                                  <Badge tone="info" size="sm">
                                    Team
                                  </Badge>
                                ) : null}
                                <span aria-hidden>·</span>
                                <span>{m.when}</span>
                              </p>
                              <p className="mt-0.5 break-words text-foreground/90">{m.body}</p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-muted-foreground">No comments yet.</p>
                      )}
                      {signedOut ? null : (
                        <form onSubmit={(e) => reply(e, r)} className="mt-2.5 flex flex-col gap-1.5">
                          <div className="flex gap-2">
                            <label htmlFor={`${uid}-re-${r.id}`} className="sr-only">
                              Reply to {r.title}
                            </label>
                            <Input
                              id={`${uid}-re-${r.id}`}
                              size="sm"
                              value={replies[r.id] ?? ""}
                              maxLength={500}
                              placeholder="Add a comment…"
                              autoComplete="off"
                              invalid={!!replyErrors[r.id]}
                              aria-describedby={replyErrors[r.id] ? `${uid}-re-err-${r.id}` : undefined}
                              onChange={(e) => {
                                const v = e.target.value;
                                setReplies((m) => ({ ...m, [r.id]: v }));
                              }}
                              className="min-w-0 flex-1"
                            />
                            <Button type="submit" size="sm" variant="secondary" disabled={!(replies[r.id] ?? "").trim()}>
                              Comment
                            </Button>
                          </div>
                          {replyErrors[r.id] ? (
                            <p id={`${uid}-re-err-${r.id}`} className="text-xs text-destructive">
                              {replyErrors[r.id]}
                            </p>
                          ) : null}
                        </form>
                      )}
                    </div>
                  </Fold>
                ) : null}
              </div>
              {voteButton(r)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-5 pt-2 pb-6 text-center text-sm text-muted-foreground">
          {filter !== "all" && items.length ? `Nothing ${STATUS[filter].label.toLowerCase()} right now.` : "No ideas yet. Be the first to suggest one."}
        </p>
      )}
      <p className="sr-only" aria-live="polite">
        {live}
      </p>
    </section>
  );
}

export default FeatureVoting;
