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
 */

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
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
}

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
  onSubmit?: (draft: { title: string; details: string }, signal: AbortSignal) => Promise<FeatureRequest | void>;
  /** Ranks possible duplicates for a draft title. Default: shared words. */
  findSimilar?: (query: string, requests: FeatureRequest[]) => FeatureRequest[];
  /** Title of a request becomes a link or button when set. */
  onOpenRequest?: (id: string) => void;
  /** Signed-out: votes and the composer are disabled, with this message. */
  signedOutMessage?: string;
  className?: string;
}

export const STATUS: Record<RequestStatus, { label: string; tone: BadgeTone }> = {
  review: { label: "Under review", tone: "neutral" },
  planned: { label: "Planned", tone: "info" },
  progress: { label: "Building", tone: "warning" },
  shipped: { label: "Shipped", tone: "success" },
};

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
    return () => {
      v.forEach((c) => c.abort());
      post.current?.abort();
    };
  }, []);

  const signedOut = signedOutMessage !== undefined;
  const byId = new Map(items.map((r) => [r.id, r]));
  const rows = order.map((id) => byId.get(id)).filter((r): r is FeatureRequest => !!r);
  const total = items.reduce((n, r) => n + r.votes, 0);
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
    const fresh: FeatureRequest = { id, title: t, details: d || undefined, votes: 1, voted: true, status: "review", comments: 0, createdAt: "9999-12-31", trend: 1 };
    const next = [fresh, ...itemsRef.current];
    itemsRef.current = next;
    setItems(next);
    setOrder((o) => [id, ...o]);
    setDraft("");
    setDetails("");
    setFormError("");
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
    onSubmit({ title: t, details: d }, c.signal).then(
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
                className="min-w-0 flex-1"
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
          {rows.length} {rows.length === 1 ? "idea" : "ideas"} · <Odometer value={total} format={(n) => Math.round(n).toLocaleString("en-US")} /> votes
        </span>
      </div>

      {rows.length ? (
        <ul ref={listRef} aria-label={`Ideas, sorted by ${sort}`} className="relative px-2 pb-2 sm:px-3 sm:pb-3">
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
                  {r.comments !== undefined ? (
                    <span className="inline-flex items-center gap-1">
                      <Bubble />
                      {r.comments}
                      <span className="sr-only">{r.comments === 1 ? "comment" : "comments"}</span>
                    </span>
                  ) : null}
                </div>
              </div>
              {voteButton(r)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-5 pt-2 pb-6 text-center text-sm text-muted-foreground">No ideas yet. Be the first to suggest one.</p>
      )}
      <p className="sr-only" aria-live="polite">
        {live}
      </p>
    </section>
  );
}

export default FeatureVoting;
