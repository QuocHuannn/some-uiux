"use client";
/** @registry part-of="template-forum" */
/* One thread: reading it, new replies while you do, quoting, replying, saying what fixed it, and looking after it. */
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { QuotedReply, QuoteReply } from "@/components/ui/some-uiux/quote-reply/quote-reply";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { Select } from "@/components/ui/some-uiux/select";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { flagged, lastAt, list, near, newId, plural, reported, tally, times, trim, type Post, type Quote, type Thread } from "./forum-utils";
import { Machine } from "./machine";
import { DISPLAY, LINK, ON_WALL, PartLabel, WRAP, type Ctx } from "./shared";
import { useFocusAfter } from "./use-kept";

export interface ReplyDraft {
  text: string;
  quotes: Quote[];
}
const NONE: ReplyDraft = { text: "", quotes: [] };
const failure = (e: unknown, otherwise: string) => (e instanceof Error && e.message ? e.message : otherwise);
const lower = (s: string) => s.replace(/^./, (c) => c.toLowerCase());

export interface ThreadPageProps {
  ctx: Ctx;
  header: ReactNode;
  thread: Thread;
  /** The post a link points at. */
  at?: string;
  seen?: string;
  /** Drafts and what was read have been looked up. */
  ready: boolean;
  /** This browser keeps drafts. */
  kept: boolean;
  onSeen: (iso: string) => void;
  draft?: ReplyDraft;
  onDraft: (draft: ReplyDraft | null) => void;
}

export function ThreadPage({ ctx, header, thread: t, at, seen, ready, kept, onSeen, draft = NONE, onDraft }: ThreadPageProps) {
  const { forum, me, person } = ctx;
  const root = useRef<HTMLDivElement>(null);
  const focusAfter = useFocusAfter();
  const [shown, setShown] = useState(() => new Set(t.posts.map((p) => p.id)));
  /** The last thing read before this visit. undefined until it has been looked up. */
  const [since, setSince] = useState<string | null | undefined>(undefined);
  if (ready && since === undefined) setSince(seen ?? null);
  const [panel, setPanel] = useState<{ post: string; kind: "mark" | "report" | "hide" } | null>(null);
  const [note, setNote] = useState("");
  const [flash, setFlash] = useState<string | null>(null);

  const posts = t.posts.filter((p) => shown.has(p.id) || p.by === me.id);
  const held = t.posts.filter((p) => !shown.has(p.id) && p.by !== me.id);
  const asker = t.posts[0]!.by;
  const mayMark = !t.talk && (me.id === asker || !!me.mod);
  const firstNew = since ? posts.find((p) => p.by !== me.id && Date.parse(p.at) > Date.parse(since))?.id : undefined;
  const postEl = (id: string) => root.current?.querySelector<HTMLElement>(`[data-post="${CSS.escape(id)}"]`);
  const newest = posts.reduce((a, p) => (Date.parse(p.at) > Date.parse(a) ? p.at : a), posts[0]!.at);

  const seenRef = useRef(onSeen);
  useEffect(() => {
    seenRef.current = onSeen;
  });
  useEffect(() => {
    if (since !== undefined) seenRef.current(newest);
  }, [since, newest]);

  const goTo = (id: string) => {
    setFlash(id);
    focusAfter(() => postEl(id), "nearest");
  };
  const reveal = () => {
    const first = held[0]?.id;
    setShown(new Set(t.posts.map((p) => p.id)));
    if (first) goTo(first);
  };
  // A link to one post: show it even if it has only just arrived.
  const target = at && t.posts.some((p) => p.id === at) ? at : undefined;
  useEffect(() => {
    if (!target) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address bar decides which post is shown
    setShown((s) => (s.has(target) ? s : new Set([...s, target])));
    setFlash(target);
    focusAfter(() => root.current?.querySelector<HTMLElement>(`[data-post="${CSS.escape(target)}"]`), "nearest");
  }, [target, focusAfter]);

  const text = useRef<HTMLTextAreaElement>(null);
  const quote = (post: Post, words: string) => {
    const q = { post: post.id, text: trim(words) };
    if (!draft.quotes.some((x) => x.post === q.post && x.text === q.text)) onDraft({ ...draft, quotes: [...draft.quotes, q] });
    setNote(`Quoted ${person(post.by).name} in your reply.`);
    focusAfter(() => text.current, "nearest");
  };
  const close = (post: string, kind: string) => {
    setPanel(null);
    focusAfter(() => postEl(post)?.querySelector<HTMLElement>(`[data-open="${kind}"]`) ?? postEl(post));
  };

  const other = forum.threads.filter((x) => x.id !== t.id);
  const also = t.answer ? other.filter((x) => x.answer?.part === t.answer!.part) : t.talk ? [] : near(forum.threads, t, forum.words);
  const answered = t.answer && person(t.posts.find((p) => p.id === t.answer!.post)?.by ?? "");
  const replies = posts.length - 1;
  const follows = !!t.followers?.includes(me.id);

  return (
    <div ref={root}>
      <div className="relative overflow-hidden bg-(--wall) text-(--wall-ink)">
        {header}
        <div className={cn(WRAP, "grid items-end gap-x-12 gap-y-2 @min-[60rem]/forum:grid-cols-[minmax(0,1fr)_24rem]")}>
          <div className="self-center pt-3 pb-6 @min-[60rem]/forum:pb-10">
            <a href="#" className={cn(LINK, ON_WALL, "text-[15px]")}>
              Back to the search
            </a>
            <h1 tabIndex={-1} className={cn(DISPLAY, "mt-3 max-w-[24ch] text-[36px] leading-[1.02] text-balance outline-none [overflow-wrap:anywhere] @min-[44rem]/forum:text-[52px]")}>
              {t.title}
            </h1>
            <div data-verdict="" tabIndex={-1} className="mt-4 text-[17px] leading-relaxed outline-none">
              {t.answer ? (
                <>
                  <span className={cn(DISPLAY, "me-3 text-[23px]")}>It was</span>{" "}
                  <PartLabel ctx={ctx} part={t.answer.part} className="px-2.5 text-[17px]" />
                  <p className="mt-2 text-[15.500px]">
                    {answered!.name} worked it out.{" "}
                    <a href={`#${t.id}/${t.answer.post}`} className={cn(LINK, ON_WALL, "font-semibold")} onClick={() => goTo(t.answer!.post)}>
                      Read the answer
                    </a>
                  </p>
                </>
              ) : t.talk ? (
                <p>Nothing is broken here, so there’s nothing to solve.</p>
              ) : (
                <p className="max-w-[48ch]">
                  Nobody knows yet.
                  {me.id === asker && " When a reply fixes it, press “This fixed it” there and say which part it was. That’s how the next person finds it."}
                </p>
              )}
            </div>
            {t.answer && mayMark && <Unmark ctx={ctx} thread={t} onDone={() => (setNote("The question is open again."), focusAfter(() => root.current?.querySelector<HTMLElement>("[data-verdict]")))} />}
          </div>
          <div className={cn("relative mx-auto w-full max-w-[19rem] pb-1 @min-[60rem]/forum:max-w-none", !t.answer && "hidden @min-[60rem]/forum:block")}>
            <Machine drawing={ctx.drawing} parts={forum.parts} counts={new Map()} lit={t.talk ? undefined : t.answer ? [t.answer.part] : []} />
          </div>
        </div>
      </div>

      <main className={cn(WRAP, "grid gap-x-16 gap-y-12 pt-4 pb-16 @min-[60rem]/forum:grid-cols-[minmax(0,1fr)_17rem]")}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
            <p className="text-[15px] text-muted-foreground">
              {replies ? plural(replies, "reply", "replies") : "No replies yet"}
              {t.closed && ", and the thread is closed"}
            </p>
            <div className="flex gap-2">
              <CopyButton variant="ghost" size="sm" label="Copy the link" value={() => `${location.href.split("#")[0]}#${t.id}`} />
              <Act run={() => ctx.save({ kind: "follow", thread: t.id, by: me.id })} pressed={follows}>
                {follows ? "Following" : "Follow"}
              </Act>
            </div>
          </div>
          <ol>
            {posts.map((p, i) => (
              <li key={p.id}>
                {p.id === firstNew && (
                  <p className="flex items-center gap-3 pt-3 text-[14px] font-semibold text-primary">
                    New since you were last here
                    <span aria-hidden="true" className="h-px flex-1 bg-primary" />
                  </p>
                )}
                <PostView
                  ctx={ctx}
                  thread={t}
                  post={p}
                  first={i === 0}
                  flash={flash === p.id}
                  mayMark={mayMark && i > 0 && !p.hidden && !flagged(p) && t.answer?.post !== p.id}
                  panel={panel?.post === p.id ? panel.kind : null}
                  onPanel={(kind) => setPanel((x) => (x?.post === p.id && x.kind === kind ? null : { post: p.id, kind }))}
                  onClose={(kind) => close(p.id, kind)}
                  onQuote={(words) => quote(p, words)}
                  canReply={!t.closed}
                  onMarked={() => {
                    setPanel(null);
                    setNote("Marked as the answer.");
                    scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
                    focusAfter(() => root.current?.querySelector<HTMLElement>("[data-verdict]"));
                  }}
                  onSettled={(say) => {
                    setPanel(null);
                    setNote(say);
                    focusAfter(() => postEl(p.id));
                  }}
                  onJump={goTo}
                />
              </li>
            ))}
          </ol>
          <div role="status" className="pointer-events-none sticky bottom-4 z-10 flex justify-center">
            {held.length > 0 && (
              <Button size="lg" className="su-garage-in pointer-events-auto shadow-lg" onClick={reveal}>
                {plural(held.length, "new reply", "new replies")} from {list([...new Set(held.map((p) => person(p.by).name.split(" ")[0]!))])}
              </Button>
            )}
          </div>
          <p role="status" className="sr-only">
            {note}
          </p>
          {t.closed ? (
            <p className="border-t border-border pt-6 text-[16px] leading-relaxed">This thread is closed, so nobody can reply. The same thing happening to you is a new question: ask it.</p>
          ) : (
            <Composer
              ctx={ctx}
              thread={t}
              field={text}
              draft={draft}
              kept={kept}
              onDraft={onDraft}
              held={held}
              onRead={reveal}
              onPosted={(id) => {
                setShown(new Set([...t.posts.map((p) => p.id), id]));
                setNote("Your reply is in the thread.");
                goTo(id);
              }}
            />
          )}
          {me.mod && (
            <div className="mt-8 border-t border-border pt-4">
              <Act run={() => ctx.save({ kind: "close", thread: t.id, by: me.id })}>{t.closed ? "Open the thread again" : "Close the thread"}</Act>
            </div>
          )}
        </div>
        {also.length > 0 && (
          <aside aria-labelledby="su-forum-near" className="@min-[60rem]/forum:pt-4">
            <h2 id="su-forum-near" className={cn(DISPLAY, "text-[21px] leading-tight")}>
              {t.answer ? `Also ${ctx.the(t.answer.part)}` : me.id === asker ? "Sounds like yours" : "Sounds like this"}
            </h2>
            <ul className="mt-2">
              {also.slice(0, 4).map((x) => (
                <li key={x.id} className="border-t border-border py-2.5 text-[15.500px] leading-snug first:border-0">
                  <a href={`#${x.id}`} className={LINK}>
                    {x.title}
                  </a>
                  {!t.answer && <span className="mt-1.5 block">{x.answer ? <PartLabel ctx={ctx} part={x.answer.part} /> : "Still open"}</span>}
                </li>
              ))}
            </ul>
          </aside>
        )}
      </main>
    </div>
  );
}

/** A small button that saves something, says when it couldn't, and never loses its place. */
function Act({ run, pressed, children, onDone, ...rest }: { run: () => Promise<void>; pressed?: boolean; children: ReactNode; onDone?: () => void; "aria-label"?: string }) {
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3">
      <Button
        size="sm"
        variant="secondary"
        aria-pressed={pressed}
        loading={busy}
        onClick={async () => {
          setBusy(true);
          setBad(null);
          try {
            await run();
            setBusy(false);
            onDone?.();
          } catch (e) {
            setBusy(false);
            setBad(failure(e, "That wasn’t saved. Try again."));
          }
        }}
        {...rest}
      >
        {children}
      </Button>
      {bad && (
        <span role="alert" className="text-[14px] font-medium text-(--alarm)">
          {bad}
        </span>
      )}
    </span>
  );
}

function Unmark({ ctx, thread, onDone }: { ctx: Ctx; thread: Thread; onDone: () => void }) {
  return (
    <div className="mt-3">
      <Act run={() => ctx.save({ kind: "unmark", thread: thread.id })} onDone={onDone}>
        It came back, open it again
      </Act>
    </div>
  );
}

function Body({ text }: { text: string }) {
  return text.split(/\n{2,}/).map((p, i) => (
    <p key={i} className="mt-3 whitespace-pre-line first:mt-0">
      {p}
    </p>
  ));
}

const QUIET = "min-h-8 cursor-pointer rounded-[min(6px,calc(var(--radius,1rem)*99))] text-[14.500px] font-medium text-muted-foreground underline decoration-transparent underline-offset-[3px] hover:text-foreground hover:decoration-current aria-expanded:text-foreground aria-expanded:decoration-current pointer-coarse:min-h-11";

function PostView({ ctx, thread: t, post: p, first, flash, mayMark, panel, onPanel, onClose, onQuote, canReply, onMarked, onSettled, onJump }: { ctx: Ctx; thread: Thread; post: Post; first: boolean; flash: boolean; mayMark: boolean; panel: "mark" | "report" | "hide" | null; onPanel: (kind: "mark" | "report" | "hide") => void; onClose: (kind: string) => void; onQuote: (words: string) => void; canReply: boolean; onMarked: () => void; onSettled: (say: string) => void; onJump: (id: string) => void }) {
  const { me, person } = ctx;
  const who = person(p.by);
  const mine = p.by === me.id;
  const isAnswer = t.answer?.post === p.id;
  const thanked = !!p.thanks?.includes(me.id);
  const didReport = p.reports?.some((r) => r.by === me.id);
  const [open, setOpen] = useState(false);
  const [thanking, setThanking] = useState(false);
  const [bad, setBad] = useState(false);
  const readable = !p.hidden || open;
  return (
    <article
      data-post={p.id}
      tabIndex={-1}
      aria-label={`${who.name}, ${ctx.when(p.at)}`}
      className={cn("grid scroll-mt-4 gap-x-8 gap-y-2 border-t border-border py-5 outline-none @min-[48rem]/forum:grid-cols-[10rem_minmax(0,1fr)]", isAnswer && "-mx-4 bg-(--answer) px-4 @min-[44rem]/forum:-mx-5 @min-[44rem]/forum:px-5", flash && "su-garage-in")}
    >
      <div className="flex flex-wrap items-baseline gap-x-2 text-[14.500px] leading-snug text-muted-foreground @min-[48rem]/forum:block">
        <p className="text-[16px] font-semibold text-foreground [overflow-wrap:anywhere]">{mine ? "You" : who.name}</p>
        <p>
          {who.place}
          {who.mod && ", looks after the forum"}
        </p>
        {who.machine && <p className="hidden @min-[48rem]/forum:block">{who.machine}</p>}
        <p>
          <a href={`#${t.id}/${p.id}`} onClick={() => onJump(p.id)} className={cn(LINK, "decoration-transparent")}>
            <time dateTime={p.at}>{ctx.when(p.at)}</time>
          </a>
        </p>
      </div>
      <div className="min-w-0">
        {isAnswer && (
          <p className="mb-2.5 flex flex-wrap items-center gap-2 text-[15px] font-semibold">
            This fixed it <PartLabel ctx={ctx} part={t.answer!.part} />
          </p>
        )}
        {p.hidden && (
          <p className="text-[16px] leading-relaxed text-muted-foreground">
            {person(p.hidden.by).id === me.id ? "You" : person(p.hidden.by).name} hid this: {lower(p.hidden.why)}.
          </p>
        )}
        {flagged(p) && !me.mod && <p className="mb-2.5 text-[15.500px] leading-relaxed font-semibold text-(--alarm)">{reportLine(ctx, p)}</p>}
        {readable && (
          <div className={cn("text-[16.500px] leading-[1.65] text-pretty [overflow-wrap:anywhere]", p.hidden && "mt-3 text-muted-foreground")}>
            {p.quotes?.map((q) => {
              const from = t.posts.find((x) => x.id === q.post);
              return (
                <blockquote key={`${q.post}${q.text}`} className="mb-3 rounded-[min(8px,calc(var(--radius,1rem)*99))] bg-muted px-3.5 py-2.5 text-[15.500px] leading-relaxed">
                  <p className="mb-0.5 text-[14px] text-muted-foreground">
                    {from && !from.hidden ? (
                      <a href={`#${t.id}/${from.id}`} onClick={() => onJump(from.id)} className={LINK}>
                        {from.by === me.id ? "You" : person(from.by).name} wrote
                      </a>
                    ) : (
                      "From a post that is hidden"
                    )}
                  </p>
                  {(!from || !from.hidden) && q.text}
                </blockquote>
              );
            })}
            {canReply && !p.hidden ? (
              <QuoteReply actions={[{ id: "quote", label: "Quote", icon: "quote" }]} onAction={(_, words) => onQuote(words)}>
                <Body text={p.body} />
              </QuoteReply>
            ) : (
              <Body text={p.body} />
            )}
          </div>
        )}
        {!p.hidden && (
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-0.5">
            {!mine && (
              <button
                type="button"
                aria-pressed={thanked}
                aria-busy={thanking || undefined}
                onClick={async () => {
                  if (thanking) return;
                  setThanking(true);
                  setBad(false);
                  await ctx.save({ kind: "thank", thread: t.id, post: p.id, by: me.id }).catch(() => setBad(true));
                  setThanking(false);
                }}
                className={cn(QUIET, focusRing, thanked && "text-primary")}
              >
                {thanked ? "You said thanks" : "Say thanks"}
              </button>
            )}
            {canReply && (
              <button type="button" onClick={() => onQuote(p.body)} className={cn(QUIET, focusRing)} aria-label={`Quote ${mine ? "yourself" : who.name}`}>
                Quote
              </button>
            )}
            {mayMark && (
              <button type="button" data-open="mark" aria-expanded={panel === "mark"} onClick={() => onPanel("mark")} className={cn(QUIET, focusRing, "font-semibold text-foreground")}>
                This fixed it
              </button>
            )}
            {!mine && !me.mod && !didReport && (
              <button type="button" data-open="report" aria-expanded={panel === "report"} onClick={() => onPanel("report")} className={cn(QUIET, focusRing)}>
                Report
              </button>
            )}
            {me.mod && !first && !flagged(p) && (
              <button type="button" data-open="hide" aria-expanded={panel === "hide"} onClick={() => onPanel("hide")} className={cn(QUIET, focusRing)}>
                Hide
              </button>
            )}
            {!!p.thanks?.filter((x) => x !== me.id).length && <span className="text-[14.500px] text-muted-foreground">Thanks from {plural(p.thanks.filter((x) => x !== me.id).length, thanked ? "other" : "person", thanked ? "others" : "people")}</span>}
          </div>
        )}
        {bad && (
          <p role="alert" className="mt-1 text-[14px] font-medium text-(--alarm)">
            That didn’t go through. Try again.
          </p>
        )}
        {p.kept && !p.hidden && (me.mod || didReport) && (
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14.500px] text-muted-foreground">
            <p className="text-pretty">
              {list(p.reports!.map((r) => (r.by === me.id ? "You" : person(r.by).name)))} reported this. {p.kept.by === me.id ? "You" : person(p.kept.by).name} left it up.
            </p>
            {me.mod && (
              <Act run={() => ctx.save({ kind: "unkeep", thread: t.id, post: p.id, by: me.id })} onDone={() => onSettled("Reported again.")}>
                Look at it again
              </Act>
            )}
          </div>
        )}
        {p.hidden && me.mod && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? "Fold it away" : "Read it"}
            </Button>
            <Act run={() => ctx.save({ kind: "restore", thread: t.id, post: p.id, by: me.id })} onDone={() => onSettled("The post is back.")}>
              Show it again
            </Act>
          </div>
        )}
        {me.mod && flagged(p) && <ModBox ctx={ctx} thread={t} post={p} onSettled={onSettled} />}
        {panel === "mark" && <MarkPanel ctx={ctx} thread={t} post={p} onDone={onMarked} onCancel={() => onClose("mark")} />}
        {panel === "report" && (
          <ReasonPanel ctx={ctx} title="What’s wrong with it?" action="Report it" onCancel={() => onClose("report")} run={(why) => ctx.save({ kind: "report", thread: t.id, post: p.id, by: me.id, why })} onDone={() => onSettled("Reported.")} />
        )}
        {panel === "hide" && (
          <ReasonPanel ctx={ctx} title="Why hide it?" note={HIDING + (isAnswer ? " It’s also what fixed it, so the question opens again until then." : "")} action="Hide it" onCancel={() => onClose("hide")} run={(why) => ctx.save({ kind: "hide", thread: t.id, post: p.id, by: me.id, why })} onDone={() => onSettled("Hidden. “Show it again” brings it back.")} />
        )}
      </div>
    </article>
  );
}

const PANEL = "su-garage-in mt-3 rounded-[min(12px,calc(var(--radius,1rem)*99))] bg-muted p-4 @min-[44rem]/forum:p-5";

function useRun(run: () => Promise<void>, onDone: () => void) {
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<string | null>(null);
  const go = async () => {
    setBusy(true);
    setBad(null);
    try {
      await run();
      onDone();
    } catch (e) {
      setBad(failure(e, "That wasn’t saved, so nothing has changed. Try again."));
      setBusy(false);
    }
  };
  return { busy, bad, go, setBad };
}
const Bad = ({ children }: { children: ReactNode }) =>
  children && (
    <p role="alert" className="mt-3 text-[15px] font-medium text-(--alarm)">
      {children}
    </p>
  );

function ReasonPanel({ ctx, title, note, action, run, onDone, onCancel }: { ctx: Ctx; title: string; note?: string; action: string; run: (why: string) => Promise<void>; onDone: () => void; onCancel: () => void }) {
  const [why, setWhy] = useState("");
  const r = useRun(() => run(why), onDone);
  return (
    <div className={PANEL} onKeyDown={(e) => e.key === "Escape" && onCancel()}>
      <RadioGroup
        legend={title}
        value={why}
        onValueChange={(v) => {
          setWhy(v);
          r.setBad(null);
        }}
        options={ctx.forum.reasons.map((x) => ({ value: x, label: x }))}
      />
      {note && <p className="mt-3 max-w-[56ch] text-[15px] leading-relaxed text-muted-foreground">{note}</p>}
      <Bad>{r.bad}</Bad>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button loading={r.busy} onClick={() => (why ? r.go() : r.setBad("Pick a reason first."))}>
          {action}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Leave it
        </Button>
      </div>
    </div>
  );
}

/** What hiding does, said before it is done. */
const HIDING = "Hiding puts a line with your name and the reason in its place. You can show it again whenever you like.";

/** For everybody who reads a reported post before a moderator does: the advice in it may be the dangerous kind. */
function reportLine({ forum, me }: Ctx, p: Post) {
  const all = p.reports!;
  const others = all.filter((r) => r.by !== me.id).length;
  const who = others === all.length ? (others === 1 ? "Somebody" : `${others} people`) : others ? `You and ${others === 1 ? "one other" : `${others} others`}` : "You";
  const mods = forum.people.filter((x) => x.mod).map((x) => x.name.split(" ")[0]!);
  return `${who} reported this: ${lower(list([...new Set(all.map((r) => r.why))].map((x, i) => (i ? lower(x) : x))))}. ${list(mods) || "Nobody"} ${mods.length ? `${mods.length === 1 ? "hasn’t" : "haven’t"} looked at it yet` : "has looked at it yet"}.`;
}

function ModBox({ ctx, thread, post, onSettled }: { ctx: Ctx; thread: Thread; post: Post; onSettled: (say: string, kind: "hide" | "keep") => void }) {
  const reports = post.reports!;
  const reasons = [...new Set(reports.map((r) => r.why))];
  const base = { thread: thread.id, post: post.id, by: ctx.me.id };
  return (
    <div className={PANEL}>
      <p className="text-[16px] leading-relaxed">
        <strong className="font-semibold">{list(reports.map((r) => ctx.person(r.by).name))}</strong> reported this: {lower(list(reasons.map((x, i) => (i ? lower(x) : x))))}.
      </p>
      <p className="mt-1 max-w-[56ch] text-[15px] leading-relaxed text-muted-foreground">{HIDING}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Act run={() => ctx.save({ kind: "hide", why: reasons[0]!, ...base })} onDone={() => onSettled("Hidden. Everybody sees who hid it, and why.", "hide")}>
          Hide it
        </Act>
        <Act run={() => ctx.save({ kind: "keep", ...base })} onDone={() => onSettled("It stays up, and it’s off this list.", "keep")}>
          It’s fine, keep it
        </Act>
      </div>
    </div>
  );
}

/** The first part whose name the reply uses. A start, not an answer: it can be changed. */
const mentioned = (ctx: Ctx, body: string) =>
  ctx.forum.parts
    .map((p) => ({ id: p.id, at: body.toLowerCase().indexOf(p.name.toLowerCase()) }))
    .filter((x) => x.at >= 0)
    .sort((a, b) => a.at - b.at)[0]?.id ?? "";

function MarkPanel({ ctx, thread, post, onDone, onCancel }: { ctx: Ctx; thread: Thread; post: Post; onDone: () => void; onCancel: () => void }) {
  const id = useId();
  const [part, setPart] = useState(() => mentioned(ctx, post.body));
  const r = useRun(() => ctx.save({ kind: "mark", thread: thread.id, post: post.id, part }), onDone);
  const counts = new Map(tally(ctx.forum.threads.filter((t) => t.id !== thread.id), ctx.forum.parts).map((x) => [x.part.id, x.count]));
  if (part) counts.set(part, (counts.get(part) ?? 0) + 1);
  return (
    <div className={cn(PANEL, "grid gap-5 @min-[60rem]/forum:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]")} onKeyDown={(e) => e.key === "Escape" && onCancel()}>
      <div>
        <FormField label="Which part was it?" error={r.bad ?? undefined} reserve={false}>
          <Select
            size="lg"
            id={id}
            value={part}
            placeholder="Pick a part"
            options={ctx.forum.parts.map((p) => ({ value: p.id, label: p.name }))}
            onChange={(e) => {
              setPart(e.target.value);
              r.setBad(null);
            }}
          />
        </FormField>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
          {part ? `The next person who types what yours did sees ${ctx.the(part)} light up. This makes it ${times(counts.get(part)!)}.` : "Pick it here or on the drawing. The next person who types what yours did will see it light up."}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button loading={r.busy} onClick={() => (part ? r.go() : r.setBad("Which part was it?"))}>
            Mark it as the answer
          </Button>
          <Button variant="secondary" onClick={onCancel}>
            Not yet
          </Button>
        </div>
      </div>
      <div className="rounded-[min(10px,calc(var(--radius,1rem)*99))] bg-(--wall) px-2 py-3 text-(--wall-ink) @min-[60rem]/forum:-my-1">
        <Machine drawing={ctx.drawing} parts={ctx.forum.parts} counts={counts} lit={part ? [part] : []} picked={part || undefined} onPick={(x) => (setPart(x), r.setBad(null))} small label="Pick the part on the drawing" />
      </div>
    </div>
  );
}

function Composer({ ctx, thread, field, draft, kept, onDraft, held, onRead, onPosted }: { ctx: Ctx; thread: Thread; field: React.RefObject<HTMLTextAreaElement | null>; draft: ReplyDraft; kept: boolean; onDraft: (d: ReplyDraft | null) => void; held: Post[]; onRead: () => void; onPosted: (id: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<string | null>(null);
  /** Something arrived while this was being written, so it asks once. */
  const [late, setLate] = useState(false);
  const box = useRef<HTMLFormElement>(null);
  const focusAfter = useFocusAfter();
  const waiting = late && held.length > 0;
  const send = async (anyway?: boolean) => {
    if (busy) return;
    setBad(null);
    if (!draft.text.trim()) {
      setBad(draft.quotes.length ? "A quote on its own says nothing yet. Add a line of your own." : "There’s nothing in it yet.");
      return field.current?.focus();
    }
    if (held.length && !anyway) {
      setLate(true);
      return focusAfter(() => box.current?.querySelector<HTMLElement>("[data-late] button"), "nearest");
    }
    setBusy(true);
    const post: Post = { id: newId("p"), by: ctx.me.id, at: new Date(Math.max(ctx.now ?? Date.now(), lastAt(thread) + 1000)).toISOString(), body: draft.text.trim(), quotes: draft.quotes.length ? draft.quotes : undefined };
    try {
      await ctx.save({ kind: "reply", thread: thread.id, post });
      onDraft(null);
      setLate(false);
      onPosted(post.id);
    } catch (e) {
      setBad(failure(e, "It didn’t send. What you wrote is still here."));
      field.current?.focus();
    }
    setBusy(false);
  };
  return (
    <form
      ref={box}
      noValidate
      aria-label="Reply"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void send();
      }}
      className="border-t border-border pt-6"
    >
      {draft.quotes.length > 0 && (
        <div className="mb-3 grid gap-2">
          {draft.quotes.map((q) => (
            <QuotedReply
              key={`${q.post}${q.text}`}
              label={`${ctx.person(thread.posts.find((p) => p.id === q.post)?.by ?? "").name} wrote`}
              text={q.text}
              onRemove={() => {
                onDraft({ ...draft, quotes: draft.quotes.filter((x) => x !== q) });
                focusAfter(() => field.current);
              }}
            />
          ))}
        </div>
      )}
      <FormField label="Your reply" error={bad ?? undefined} hint={draft.text ? (kept ? "Kept in this browser until you post it." : "This browser won’t keep it. Post it before you leave.") : undefined}>
        <Textarea
          ref={field}
          autosize
          minRows={4}
          maxRows={14}
          value={draft.text}
          onChange={(e) => {
            onDraft({ ...draft, text: e.target.value });
            setBad(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void send();
            }
          }}
          className="text-[16px]"
        />
      </FormField>
      {waiting ? (
        <div data-late="" className={cn(PANEL, "mt-1")}>
          <p role="alert" className="text-[16px] leading-relaxed">
            {list([...new Set(held.map((p) => ctx.person(p.by).name))])} replied while you were writing.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              onClick={() => {
                setLate(false);
                onRead();
              }}
            >
              Read it first
            </Button>
            <Button variant="secondary" loading={busy} onClick={() => send(true)}>
              Post mine now
            </Button>
          </div>
        </div>
      ) : (
        <Button type="submit" size="lg" loading={busy} className="mt-3">
          Post the reply
        </Button>
      )}
    </form>
  );
}

/** What members have reported, in one place. */
export function ReportedPage({ ctx, header }: { ctx: Ctx; header: ReactNode }) {
  const root = useRef<HTMLHeadingElement>(null);
  const focusAfter = useFocusAfter();
  /** What was just decided, so it can be taken back here and not only in the thread. */
  const [last, setLast] = useState<{ say: string; kind: "hide" | "keep"; thread: string; post: string } | null>(null);
  const items = reported(ctx.forum.threads);
  return (
    <>
      <div className="bg-(--wall) text-(--wall-ink)">
        {header}
        <div className={cn(WRAP, "pt-3 pb-8")}>
          <a href="#" className={cn(LINK, ON_WALL, "text-[15px]")}>
            Back to the search
          </a>
          <h1 ref={root} tabIndex={-1} className={cn(DISPLAY, "mt-3 text-[36px] leading-[1.02] outline-none @min-[44rem]/forum:text-[52px]")}>
            {items.length ? `${plural(items.length, "post")} to look at` : "Nothing to look at"}
          </h1>
        </div>
      </div>
      <main className={cn(WRAP, "pt-4 pb-16")}>
        <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2", last && "py-3")}>
          <p role="status" className="text-[16px] leading-relaxed">
            {last?.say}
          </p>
          {last && (
            <Act
              run={() => ctx.save({ kind: last.kind === "hide" ? "restore" : "unkeep", thread: last.thread, post: last.post, by: ctx.me.id })}
              onDone={() => {
                setLast(null);
                focusAfter(() => root.current);
              }}
            >
              Undo
            </Act>
          )}
        </div>
        {items.map(({ thread, post }) => (
          <article key={post.id} className="max-w-[46rem] border-b border-border py-5">
            <p className="text-[15px] text-muted-foreground">
              {ctx.person(post.by).name}, {ctx.when(post.at)}, in{" "}
              <a href={`#${thread.id}/${post.id}`} className={LINK}>
                {thread.title}
              </a>
            </p>
            <div className="mt-2 text-[16.500px] leading-[1.65] [overflow-wrap:anywhere]">
              <Body text={post.body} />
            </div>
            <ModBox
              ctx={ctx}
              thread={thread}
              post={post}
              onSettled={(say, kind) => {
                setLast({ say, kind, thread: thread.id, post: post.id });
                focusAfter(() => root.current);
              }}
            />
          </article>
        ))}
        {!items.length && !last && <p className="py-6 text-[16px] leading-relaxed">When somebody reports a post it waits here, with their reason.</p>}
      </main>
    </>
  );
}
