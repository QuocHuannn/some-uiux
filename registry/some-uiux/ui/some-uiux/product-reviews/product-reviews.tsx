"use client";
/** @registry name="product-reviews" type="block" title="Product Reviews" description="The reviews part of a product page: the average with a bar per score that filters the list, customers' photos in a viewer, sorting, a helpful vote that takes itself back when it fails, answers from the shop, and a form with stars, words and photos. A sent review waits at the top as being checked; one that did not get through keeps every word." */

/**
 * ProductReviews: give it the reviews and it filters, sorts and pages them itself. The bars, the photo filter and the
 * order work together, and the line above the list says what is showing.
 *
 * `onSubmit` turns on the form. While it runs the form is busy; when it resolves the review stands at the top, marked as
 * being checked, seen by its author only and not counted in the average; when it rejects the form stays open with
 * everything in it. A form closed half way keeps its draft until the page goes away.
 */

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { cn, dateText, focusRing } from "@/lib/some-uiux/utils";
import { Alert } from "../alert";
import { Avatar } from "../avatar";
import { Badge } from "../badge";
import { Button } from "../button";
import { Dialog } from "../dialog";
import { Empty } from "../empty";
import { FormField } from "../form-field/form-field";
import { Input } from "../input";
import { Lightbox, type LightboxImage } from "../lightbox/lightbox";
import { Pagination } from "../pagination";
import { Rating, RatingBreakdown } from "../rating/rating";
import { Select } from "../select";
import { Textarea } from "../textarea";
import { averageOf, countScores, filterReviews, sortReviews, type Review, type ReviewDraft, type ReviewPhoto, type ReviewSort } from "./product-reviews-utils";

export * from "./product-reviews-utils";

/** Every visible and spoken string. `{n}`, `{total}`, `{score}`, `{name}` are filled in. */
export const PRODUCT_REVIEWS_MESSAGES = {
  title: "Reviews",
  write: "Write a review",
  bars: "Show reviews by score",
  photosTitle: "Photos from customers",
  openPhoto: "Open photo {n}: {alt}",
  morePhotos: "{n} more",
  sort: "Sort reviews",
  helpful: "Most helpful",
  newest: "Newest",
  highest: "Highest score",
  lowest: "Lowest score",
  withPhotos: "With photos",
  showing: "{n} of {total} reviews",
  showingAll: "{total} reviews",
  oneReview: "1 review",
  /** Under the average. `counts` can hold more scores than there are reviews. */
  ratings: "{n} ratings",
  oneRating: "1 rating",
  /** After the numbers beside the pages: "1–5 of 12 reviews". */
  noun: "reviews",
  clear: "Show all",
  none: "No reviews like that yet",
  noneHint: "Nobody has written one that fits both filters.",
  empty: "No reviews yet",
  emptyHint: "Be the first to say how it holds up at home.",
  verified: "Bought it here",
  more: "Read more",
  less: "Show less",
  helpfulAsk: "Helpful",
  helpfulFor: "Helpful, {n}, review by {name}",
  helpfulFailed: "Your vote didn’t go through. Try again.",
  checking: "Being checked",
  checkingHint: "Only you can see this until it is published.",
  formTitle: "Write a review",
  score: "Your score",
  scoreError: "Pick from one to five stars.",
  words: ["Poor", "Not great", "Fine", "Good", "Excellent"] as readonly string[],
  headline: "Headline",
  body: "Your review",
  bodyHint: "What was good, what was not, and who would you give it to?",
  bodyError: "Write at least {n} characters, so it helps someone.",
  name: "Name to show",
  nameError: "Add a name. A first name is enough.",
  photos: "Photos",
  photosHint: "Up to {n}. JPG, PNG or WebP, 10 MB each at most.",
  addPhoto: "Add photos",
  removePhoto: "Remove {name}",
  photoTooBig: "{name} is over 10 MB, so it was left out.",
  photoType: "{name} is not a photo this page can show, so it was left out.",
  photoMany: "Only the first {n} photos were kept.",
  send: "Send review",
  sending: "Sending",
  cancel: "Cancel",
  failed: "Your review didn’t get through",
  failedHint: "Nothing is lost. Check your connection and send it again.",
  thanks: "Thank you. Your review is being checked.",
};
export type ProductReviewsMessages = typeof PRODUCT_REVIEWS_MESSAGES;

export interface ProductReviewsProps {
  reviews: readonly Review[];
  /** Names the section for screen readers: "Reviews of the Halo lamp". Default the title. */
  label?: string;
  /** Ratings per score, ones first, when you also collect scores without words. Default counted from the reviews. */
  counts?: readonly number[];
  /** Sends a review. Reject to keep the form open. Left out, there is no form. */
  onSubmit?: (draft: ReviewDraft) => Promise<unknown>;
  /** Saves a helpful vote. Reject to take it back. Left out, the count is only shown. */
  onHelpful?: (review: Review, helpful: boolean) => Promise<unknown> | void;
  defaultSort?: ReviewSort;
  /** Default 5. */
  pageSize?: number;
  /** Fewest characters in a review. Default 20. */
  minLength?: number;
  /** Most photos with a review; 0 leaves them out. Default 4. */
  maxPhotos?: number;
  /** Fills in the name, for someone who is signed in. */
  author?: string;
  locale?: string;
  messages?: Partial<ProductReviewsMessages>;
  className?: string;
}

const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m));
const SORTS: ReviewSort[] = ["helpful", "newest", "highest", "lowest"];
const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const MB10 = 10 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const STRIP = 6;

interface Shot extends LightboxImage {
  review: string;
}
const shotsOf = (r: Review): Shot[] => (r.photos ?? []).map((p, i) => ({ id: `${r.id}-${i}`, review: r.id, src: p.src, alt: p.alt, width: p.width, height: p.height, description: r.author }));

const dayText = (date: string, locale: string) => dateText(new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }), new Date(date));

/** What the button of one review shows, once it has been pressed. */
interface Vote {
  on: boolean;
  failed?: boolean;
}

/* ── One review ── */

function ReviewCard({ review, pending, t, locale, onPhoto, vote, onVote }: { review: Review; pending?: boolean; t: ProductReviewsMessages; locale: string; onPhoto: (id: string) => void; vote?: Vote; onVote?: (review: Review, on: boolean) => void }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  const body = useRef<HTMLParagraphElement>(null);

  // "Read more" only where the text is cut off, which depends on the width.
  useEffect(() => {
    const el = body.current;
    if (!el || open) return;
    const measure = () => setLong(el.scrollHeight > el.clientHeight + 2);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, review.body]);

  const voted = vote?.on ?? !!review.voted;
  const helpful = Math.max(0, (review.helpful ?? 0) - (review.voted ? 1 : 0) + (voted ? 1 : 0));

  return (
    <article aria-labelledby={`${id}-by`} data-sent={pending || undefined} tabIndex={pending ? -1 : undefined} className={cn("grid gap-3 py-6", focusRing, pending && "rounded-xl border border-dashed border-border bg-[color-mix(in_srgb,var(--muted)_35%,transparent)] px-4 py-5 @lg:px-5")}>
      <header className="flex items-start gap-3">
        <Avatar label={review.author} src={review.avatar} size="md" shape="circle" decorative loading="lazy" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span id={`${id}-by`} className="text-[14px] font-medium break-words">
              {review.author}
            </span>
            {pending ? (
              <Badge tone="warning" size="sm" dot>
                {t.checking}
              </Badge>
            ) : (
              review.verified && (
                <span className="inline-flex items-center gap-1 text-[12.5px] text-muted-foreground">
                  <svg {...S} className="size-3.5 text-emerald-700 dark:text-emerald-400">
                    <circle cx="8" cy="8" r="6" />
                    <path d="m5.5 8.2 1.8 1.8 3.2-3.6" />
                  </svg>
                  {t.verified}
                </span>
              )
            )}
          </div>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">
            <time dateTime={review.date}>{dayText(review.date, locale)}</time>
            {review.variant && ` · ${review.variant}`}
          </p>
        </div>
        <Rating readOnly size="sm" value={review.score} className="mt-1 flex-none" />
      </header>
      <div className="@lg:ps-11">
        {review.title && <h4 className="text-[14.5px] font-semibold tracking-[-0.005em] break-words">{review.title}</h4>}
        <p ref={body} id={`${id}-body`} className={cn("mt-1 max-w-[68ch] text-[14px] leading-relaxed break-words whitespace-pre-line", !open && "line-clamp-5")}>
          {/* Folded, the paragraphs close up, so the cut never falls on an empty line. */}
          {open ? review.body : review.body.replace(/\n\s*\n/g, "\n")}
        </p>
        {(long || open) && (
          <Button variant="quiet" size="sm" aria-expanded={open} aria-controls={`${id}-body`} className="mt-1 underline decoration-border underline-offset-4" onClick={() => setOpen((o) => !o)}>
            {open ? t.less : t.more}
          </Button>
        )}
        {!!review.photos?.length && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {review.photos.map((p, i) => (
              <li key={i}>
                <PhotoButton photo={p} label={fill(t.openPhoto, { n: i + 1, alt: p.alt })} onClick={() => onPhoto(`${review.id}-${i}`)} className="size-20" />
              </li>
            ))}
          </ul>
        )}
        {review.reply && (
          <div className="mt-4 border-s-2 border-border ps-4">
            <p className="text-[13px] font-medium">
              {review.reply.from}
              {review.reply.date && <span className="font-normal text-muted-foreground"> · {dayText(review.reply.date, locale)}</span>}
            </p>
            <p className="mt-1 max-w-[64ch] text-[13.5px] leading-relaxed text-muted-foreground">{review.reply.body}</p>
          </div>
        )}
        {pending ? (
          <p className="mt-3 text-[12.5px] text-muted-foreground">{t.checkingHint}</p>
        ) : onVote ? (
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
            <Button variant={voted ? "secondary" : "ghost"} size="sm" aria-pressed={voted} aria-label={fill(t.helpfulFor, { name: review.author, n: helpful })} onClick={() => onVote(review, !voted)} className={cn(!voted && "-ms-3")} icon={<Thumb filled={voted} />}>
              {t.helpfulAsk}
              {helpful > 0 && <span className="ms-1.5 tabular-nums">{helpful}</span>}
            </Button>
            <span role="status" className="text-[12.5px] text-red-700 empty:hidden dark:text-red-300">
              {vote?.failed ? t.helpfulFailed : ""}
            </span>
          </div>
        ) : null}
      </div>
    </article>
  );
}

const Thumb = ({ filled }: { filled: boolean }) => (
  <svg {...S} fill={filled ? "currentColor" : "none"}>
    <path d="M5.25 7 7.6 2.4a1.4 1.4 0 0 1 1.9 1.5L9.1 6.25h3.1a1.4 1.4 0 0 1 1.36 1.73l-.95 3.9a1.6 1.6 0 0 1-1.55 1.22H5.25zM5.25 7v6.1H3.4A.9.9 0 0 1 2.5 12.2V7.9A.9.9 0 0 1 3.4 7z" />
  </svg>
);

function PhotoButton({ photo, label, onClick, className, more }: { photo: ReviewPhoto; label: string; onClick: () => void; className?: string; more?: string }) {
  return (
    <button type="button" aria-haspopup="dialog" aria-label={label} onClick={onClick} className={cn("group relative block overflow-hidden rounded-[min(10px,calc(var(--radius,1rem)*99))] border border-border bg-muted", focusRing, className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the kit is framework-neutral; a Next app can pass an optimized URL */}
      <img src={photo.src} alt="" width={photo.width} height={photo.height} loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) group-hover:scale-[1.03] motion-reduce:transform-none" />
      {more && <span className="absolute inset-0 grid place-items-center bg-black/60 text-[13px] font-medium text-white">{more}</span>}
    </button>
  );
}

/* ── The form ── */

interface Picked {
  file: File;
  url: string;
}
interface Draft {
  score: number;
  title: string;
  body: string;
  author: string;
  photos: Picked[];
}

function ReviewForm({ open, onOpenChange, draft, setDraft, onSend, t, minLength, maxPhotos }: { open: boolean; onOpenChange: (open: boolean) => void; draft: Draft; setDraft: (patch: Partial<Draft>) => void; onSend: () => Promise<void>; t: ProductReviewsMessages; minLength: number; maxPhotos: number }) {
  const id = useId();
  const [tried, setTried] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "failed">("idle");
  const [left, setLeft] = useState<string[]>([]);
  const form = useRef<HTMLFormElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const errors = {
    score: draft.score ? null : t.scoreError,
    body: [...draft.body.trim()].length >= minLength ? null : fill(t.bodyError, { n: minLength }),
    author: draft.author.trim() ? null : t.nameError,
  };

  const add = (list: FileList | null) => {
    const said: string[] = [];
    const good: Picked[] = [];
    for (const file of list ?? []) {
      if (!TYPES.includes(file.type)) said.push(fill(t.photoType, { name: file.name }));
      else if (file.size > MB10) said.push(fill(t.photoTooBig, { name: file.name }));
      else if (draft.photos.length + good.length >= maxPhotos) {
        said.push(fill(t.photoMany, { n: maxPhotos }));
        break;
      } else good.push({ file, url: URL.createObjectURL(file) });
    }
    setLeft(said);
    if (good.length) setDraft({ photos: [...draft.photos, ...good] });
  };

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (state === "sending") return;
    setTried(true);
    const first = errors.score ? "[role=radiogroup] input" : errors.body ? "textarea" : errors.author ? `[id="${id}-author"]` : null;
    if (first) {
      form.current?.querySelector<HTMLElement>(first)?.focus();
      return;
    }
    // The fields wait while it is out. One of them holding the focus would drop it on the page behind.
    if (form.current?.contains(document.activeElement)) form.current.focus({ preventScroll: true });
    setState("sending");
    try {
      await onSend();
      setState("idle");
      setTried(false);
      setLeft([]);
    } catch {
      setState("failed");
      // The message stands above the fields, and a phone may have scrolled past it.
      form.current?.parentElement?.scrollTo({ top: 0 });
    }
  };

  const sending = state === "sending";
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // A review on its way is not abandoned half sent.
        if (!sending) onOpenChange(next);
      }}
      title={t.formTitle}
      sheet
      footer={
        <>
          <Button variant="ghost" disabled={sending} onClick={() => onOpenChange(false)}>
            {t.cancel}
          </Button>
          <Button type="submit" form={`${id}-form`} loading={sending}>
            {sending ? t.sending : t.send}
          </Button>
        </>
      }
    >
      <form ref={form} id={`${id}-form`} noValidate onSubmit={send} data-autofocus="" tabIndex={-1} className="grid gap-4 py-1 outline-none">
        {state === "failed" && (
          <Alert tone="danger" title={t.failed}>
            {t.failedHint}
          </Alert>
        )}
        <div className="grid gap-1.5">
          <span id={`${id}-score`} className="text-[13px] font-medium">
            {t.score}
          </span>
          <Rating size="lg" value={draft.score} onValueChange={(score) => setDraft({ score })} labels={[...t.words]} showLabel aria-labelledby={`${id}-score`} aria-describedby={tried && errors.score ? `${id}-score-error` : undefined} required disabled={sending} />
          {tried && errors.score && (
            <p id={`${id}-score-error`} className="text-[12.5px] text-red-700 dark:text-red-300">
              {errors.score}
            </p>
          )}
        </div>
        <FormField label={t.headline} optional>
          <Input value={draft.title} maxLength={90} disabled={sending} onChange={(e) => setDraft({ title: e.target.value })} />
        </FormField>
        <FormField label={t.body} hint={t.bodyHint} error={tried ? errors.body : undefined}>
          <Textarea value={draft.body} minRows={4} maxRows={9} autosize disabled={sending} onChange={(e) => setDraft({ body: e.target.value })} />
        </FormField>
        <FormField label={t.name} id={`${id}-author`} error={tried ? errors.author : undefined}>
          <Input value={draft.author} autoComplete="given-name" maxLength={60} disabled={sending} onChange={(e) => setDraft({ author: e.target.value })} />
        </FormField>
        {maxPhotos > 0 && (
          <div role="group" aria-labelledby={`${id}-photos`} className="grid gap-1.5">
            <span id={`${id}-photos`} className="text-[13px] font-medium">
              {t.photos}
            </span>
            <div className="flex flex-wrap gap-2">
              {draft.photos.map((p, i) => (
                <span key={p.url} className="relative size-18 overflow-hidden rounded-[min(10px,calc(var(--radius,1rem)*99))] border border-border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a local object URL of the picked file */}
                  <img src={p.url} alt="" className="size-full object-cover" />
                  <button
                    type="button"
                    disabled={sending}
                    aria-label={fill(t.removePhoto, { name: p.file.name })}
                    onClick={() => {
                      URL.revokeObjectURL(p.url);
                      setDraft({ photos: draft.photos.filter((x) => x !== p) });
                      setLeft([]);
                      // The button goes with its photo: the next one, or the add button, takes the focus.
                      requestAnimationFrame(() => (form.current?.querySelectorAll<HTMLElement>("[data-remove-photo]")[Math.min(i, draft.photos.length - 2)] ?? form.current?.querySelector<HTMLElement>("[data-add-photo]"))?.focus());
                    }}
                    data-remove-photo=""
                    className={cn("absolute end-1 top-1 grid size-6 cursor-pointer place-items-center rounded-full bg-black/65 text-white hover:bg-black/80 pointer-coarse:size-8", focusRing)}
                  >
                    <svg {...S} className="size-3.5">
                      <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
                    </svg>
                  </button>
                </span>
              ))}
              {draft.photos.length < maxPhotos && (
                <button type="button" data-add-photo="" disabled={sending} aria-label={t.addPhoto} aria-describedby={`${id}-photos-hint`} onClick={() => files.current?.click()} className={cn("grid size-18 cursor-pointer place-items-center rounded-[min(10px,calc(var(--radius,1rem)*99))] border border-dashed border-[color-mix(in_srgb,var(--foreground)_25%,transparent)] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50", focusRing)}>
                  <svg {...S} className="size-5">
                    <path d="M8 3.5v9M3.5 8h9" />
                  </svg>
                </button>
              )}
              <input
                ref={files}
                type="file"
                accept={TYPES.join(",")}
                multiple
                hidden
                onChange={(e) => {
                  add(e.target.files);
                  // So the same file can be picked again after it was removed.
                  e.target.value = "";
                }}
              />
            </div>
            <p id={`${id}-photos-hint`} className="text-[12.5px] text-muted-foreground">
              {fill(t.photosHint, { n: maxPhotos })}
            </p>
            <p role="status" className="grid text-[12.5px] break-words text-amber-800 empty:hidden dark:text-amber-300">
              {left.map((line, i) => (
                <span key={i}>{line}</span>
              ))}
            </p>
          </div>
        )}
      </form>
    </Dialog>
  );
}

/* ── The section ── */

/** Today on the writer's own calendar: in UTC it may still be yesterday. */
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const blank = (author = ""): Draft => ({ score: 0, title: "", body: "", author, photos: [] });

export function ProductReviews({ reviews, label, counts: countsProp, onSubmit, onHelpful, defaultSort = "helpful", pageSize = 5, minLength = 20, maxPhotos = 4, author, locale = "en-US", messages, className }: ProductReviewsProps) {
  const t = { ...PRODUCT_REVIEWS_MESSAGES, ...messages };
  const id = useId();
  const [score, setScore] = useState<number | null>(null);
  const [photosOnly, setPhotosOnly] = useState(false);
  const [sort, setSort] = useState<ReviewSort>(defaultSort);
  const [page, setPage] = useState(1);
  const [shot, setShot] = useState<{ list: Shot[]; index: number } | null>(null);
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => blank(author));
  const [sent, setSent] = useState<Review[]>([]);
  const [said, setSaid] = useState("");
  const [votes, setVotes] = useState<Record<string, Vote>>({});
  // Per review: what the shop has, how many votes are out, and what was last asked for.
  const ballots = useRef(new Map<string, { saved: boolean; at: number; turn: number; out: number; want: boolean }>());
  const top = useRef<HTMLDivElement>(null);
  const tally = useRef<HTMLParagraphElement>(null);

  // Object URLs live as long as the section: the sent review shows them too.
  const urls = useRef(new Set<string>());
  useEffect(() => {
    draft.photos.forEach((p) => urls.current.add(p.url));
  }, [draft.photos]);
  useEffect(() => {
    const all = urls.current;
    return () => all.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const counts = countsProp ?? countScores(reviews);
  const { total, text } = averageOf(counts);
  const found = sortReviews(filterReviews(reviews, { score, photos: photosOnly }), sort);
  const pages = Math.max(1, Math.ceil(found.length / pageSize));
  const at = Math.min(page, pages);
  const shown = found.slice((at - 1) * pageSize, at * pageSize);
  const shots = reviews.flatMap(shotsOf);
  const filtered = score !== null || photosOnly;

  /** Counts at once. When the last answer is in, the button shows what was really saved, whichever of them failed. */
  const castVote = async (review: Review, on: boolean) => {
    const b = ballots.current.get(review.id) ?? { saved: !!review.voted, at: 0, turn: 0, out: 0, want: on };
    ballots.current.set(review.id, b);
    const turn = ++b.turn;
    b.out++;
    b.want = on;
    setVotes((v) => ({ ...v, [review.id]: { on } }));
    try {
      await onHelpful?.(review, on);
      if (turn > b.at) {
        b.at = turn;
        b.saved = on;
      }
    } catch {
      // Settled below.
    }
    if (--b.out === 0 && b.saved !== b.want) setVotes((v) => ({ ...v, [review.id]: { on: b.saved, failed: true } }));
  };

  // The button that opened the form can be gone by now (the first review replaces the empty frame), so the focus goes to
  // the review itself. Runs after the dialog has closed and handed its own focus back.
  useEffect(() => {
    if (!sent.length) return;
    const card = top.current?.querySelector<HTMLElement>("[data-sent]");
    card?.focus({ preventScroll: true });
    card?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [sent.length]);

  const send = async () => {
    await onSubmit?.({ score: draft.score, title: draft.title.trim(), body: draft.body.trim(), author: draft.author.trim(), photos: draft.photos.map((p) => p.file) });
    const review: Review = { id: `sent-${sent.length + 1}`, author: draft.author.trim(), score: draft.score, title: draft.title.trim() || undefined, body: draft.body.trim(), date: today(), photos: draft.photos.map((p) => ({ src: p.url, alt: p.file.name })) };
    setSent((s) => [review, ...s]);
    setDraft(blank(author));
    setWriting(false);
    setSaid(t.thanks);
  };
  const openShot = (list: Shot[], shotId: string) => setShot({ list, index: Math.max(0, list.findIndex((s) => s.id === shotId)) });
  const writeButton = onSubmit && (
    <Button variant="secondary" onClick={() => setWriting(true)}>
      {t.write}
    </Button>
  );

  return (
    <section aria-label={label} aria-labelledby={label ? undefined : `${id}-title`} data-slot="product-reviews" className={cn("@container w-full min-w-0", className)}>
      <div className="flex items-center justify-between gap-4">
        <h3 id={`${id}-title`} className="text-[20px] font-semibold tracking-[-0.015em]">
          {t.title}
        </h3>
        {(total > 0 || sent.length > 0) && writeButton}
      </div>

      {total > 0 && (
        <div className="mt-5 grid items-center gap-6 @3xl:grid-cols-[minmax(0,1fr)_auto] @3xl:gap-10">
          <RatingBreakdown
            counts={counts}
            label={t.bars}
            formatAverage={() => text}
            formatCount={(n) => n.toLocaleString(locale)}
            formatTotal={(n) => (n === 1 ? t.oneRating : fill(t.ratings, { n: n.toLocaleString(locale) }))}
            selected={score}
            onScoreSelect={(next) => {
              setScore(next);
              setPage(1);
            }}
          />
          {shots.length > 0 && (
            <div className="min-w-0">
              <p className="text-[13px] font-medium">{t.photosTitle}</p>
              <ul className="mt-2 grid grid-cols-6 gap-2 @3xl:grid-cols-3">
                {shots.slice(0, STRIP).map((s, i) => {
                  const rest = i === STRIP - 1 ? shots.length - STRIP : 0;
                  return (
                    <li key={s.id}>
                      <PhotoButton photo={s} label={fill(t.openPhoto, { n: i + 1, alt: s.alt }) + (rest > 0 ? `, ${fill(t.morePhotos, { n: rest })}` : "")} onClick={() => openShot(shots, s.id)} className="aspect-square w-full @3xl:w-20" more={rest > 0 ? `+${rest}` : undefined} />
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      <div ref={top} className="scroll-mt-20">
        {reviews.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-border pt-4">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <p ref={tally} role="status" tabIndex={-1} className="rounded-sm text-[13px] text-muted-foreground tabular-nums outline-none">
                {filtered ? fill(t.showing, { n: found.length, total: reviews.length }) : reviews.length === 1 ? t.oneReview : fill(t.showingAll, { total: reviews.length })}
              </p>
              {filtered && (
                <Button
                  variant="quiet"
                  size="sm"
                  className="underline decoration-border underline-offset-4"
                  onClick={() => {
                    setScore(null);
                    setPhotosOnly(false);
                    setPage(1);
                    // This button goes away with the filters.
                    tally.current?.focus();
                  }}
                >
                  {t.clear}
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              {shots.length > 0 && (
                <Button
                  variant={photosOnly ? "primary" : "secondary"}
                  size="sm"
                  aria-pressed={photosOnly}
                  onClick={() => {
                    setPhotosOnly((p) => !p);
                    setPage(1);
                  }}
                >
                  {t.withPhotos}
                </Button>
              )}
              <Select
                size="sm"
                aria-label={t.sort}
                className="w-36 flex-none"
                value={sort}
                options={SORTS.map((value) => ({ value, label: t[value] }))}
                onChange={(e) => {
                  setSort(e.target.value as ReviewSort);
                  setPage(1);
                }}
              />
            </div>
          </div>
        )}
        {sent.length > 0 && (
          <div className="mt-5 grid gap-3">
            {sent.map((r) => (
              <ReviewCard key={r.id} review={r} pending t={t} locale={locale} onPhoto={(shotId) => openShot(shotsOf(r), shotId)} />
            ))}
          </div>
        )}
        {shown.length > 0 && (
          <ul className="divide-y divide-border">
            {shown.map((r) => (
              <li key={r.id}>
                <ReviewCard review={r} t={t} locale={locale} vote={votes[r.id]} onVote={onHelpful && castVote} onPhoto={(shotId) => openShot(shotsOf(r), shotId)} />
              </li>
            ))}
          </ul>
        )}
      </div>
      {!shown.length && reviews.length > 0 && <Empty size="sm" className="mt-4" title={t.none} description={score !== null && photosOnly ? t.noneHint : undefined} />}
      {!reviews.length && !sent.length && <Empty bordered className="mt-5" title={t.empty} description={onSubmit ? t.emptyHint : undefined} actions={writeButton} />}
      {pages > 1 && (
        <Pagination
          className="border-t border-border pt-4"
          page={at}
          total={found.length}
          pageSize={pageSize}
          noun={t.noun}
          size="sm"
          onPageChange={(p) => {
            setPage(p);
            top.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
          }}
        />
      )}

      <span role="status" className="sr-only">
        {said}
      </span>
      <Lightbox images={shot?.list ?? []} index={shot?.index ?? null} onIndexChange={(index) => setShot((s) => (s && index !== null ? { ...s, index } : null))} gestures />
      {onSubmit && <ReviewForm open={writing} onOpenChange={setWriting} draft={draft} setDraft={(patch) => setDraft((d) => ({ ...d, ...patch }))} onSend={send} t={t} minLength={minLength} maxPhotos={maxPhotos} />}
    </section>
  );
}

export default ProductReviews;
