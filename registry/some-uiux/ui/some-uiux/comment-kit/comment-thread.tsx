"use client";
/** The comment thread the four comment blocks share: comments with mentions, reactions and sources, a folded reply list and a composer with an @ picker. */

import { Fragment, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu } from "@/components/ui/some-uiux/menu";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { MotionStyle, RowShell, useMotionList } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { AgentBadge, AuthorMark, AuthorName } from "./comment-author";
import { commentTime, isAgent, type CommentAuthor, type CommentData, type CommentSource } from "./comment-types";

const ICON = { viewBox: "0 0 16 16", "aria-hidden": true, className: "size-3.5" } as const;
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const SmileIcon = () => (
  <svg {...ICON}>
    <path d="M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12zM5.75 9.5c.5.75 1.3 1.25 2.25 1.25s1.75-.5 2.25-1.25M6 6.5v.25M10 6.5v.25" {...stroke} />
  </svg>
);
const ReplyIcon = () => (
  <svg {...ICON}>
    <path d="M6.5 4L3 7.5 6.5 11M3.5 7.5H9a4 4 0 0 1 4 4v.5" {...stroke} />
  </svg>
);
const AtIcon = () => (
  <svg {...ICON}>
    <path d="M10.5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM10.5 8v1a1.75 1.75 0 0 0 3.5 0V8a6 6 0 1 0-2.5 4.9" {...stroke} />
  </svg>
);
const EditIcon = () => (
  <svg {...ICON}>
    <path d="M9.5 3.5l3 3M3 13l.5-3L11 2.5l2.5 2.5L6 12.5z" {...stroke} />
  </svg>
);
const TrashIcon = () => (
  <svg {...ICON}>
    <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.5 8h6l.5-8" {...stroke} />
  </svg>
);

const EMOJI = ["👍", "👀", "🎉", "❤️", "😄"];

/** Mentions, links and citation markers out of a plain body. */
const TOKEN = /@\[([^\]]+)\]\(([^)]+)\)|\[(\d+)\](?!\()|\[([^\]]+)\]\(([^)]+)\)/g;

/** The body as the person would read it aloud: mentions as "@Name", links as their text, markers as "[1]". */
export function plainBody(body: string): string {
  return body.replace(/@\[([^\]]+)\]\([^)]+\)/g, "@$1").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}

export function CommentBody({ body, sources, hot, onHot, caret, className }: { body: string; sources?: CommentSource[]; hot?: number | null; onHot?: (n: number | null) => void; caret?: boolean; className?: string }) {
  const out: ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const m of body.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) out.push(<span key={i++}>{body.slice(last, at)}</span>);
    last = at + m[0].length;
    if (m[1]) {
      out.push(
        <span key={i++} className="font-medium text-primary">
          @{m[1]}
        </span>,
      );
    } else if (m[3]) {
      const n = Number(m[3]);
      const src = sources?.find((s) => s.n === n);
      if (!src) {
        out.push(<span key={i++}>{m[0]}</span>);
        continue;
      }
      out.push(
        <span key={i++}>
          <Tooltip content={src.title} className="inline-flex">
            <sup>
              <a
                href={safeHref(src.href) ?? "#"}
                target={src.href ? "_blank" : undefined}
                rel="noopener noreferrer"
                aria-label={`Source ${n}: ${src.title}`}
                onMouseEnter={() => onHot?.(n)}
                onMouseLeave={() => onHot?.(null)}
                onFocus={() => onHot?.(n)}
                onBlur={() => onHot?.(null)}
                onClick={src.href ? undefined : (e) => e.preventDefault()}
                className={cn("mx-px rounded-[4px] px-1 text-[10.5px] font-semibold tabular-nums no-underline", hot === n ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary")}
              >
                {n}
              </a>
            </sup>
          </Tooltip>
        </span>,
      );
    } else {
      out.push(
        <a key={i++} href={safeHref(m[5])} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
          {m[4]}
        </a>,
      );
    }
  }
  if (last < body.length) out.push(<span key={i++}>{body.slice(last)}</span>);
  if (caret) out.push(<span key={i++} aria-hidden="true" className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.18em] bg-foreground motion-safe:animate-pulse" />);
  return <p className={cn("text-[13.5px] leading-5 break-words whitespace-pre-wrap text-foreground", className)}>{out}</p>;
}

export function SourceChips({ sources, hot }: { sources: CommentSource[]; hot?: number | null }) {
  return (
    <ol aria-label="Sources" className="mt-0.5 flex flex-wrap gap-1.5">
      {sources.map((s) => {
        const chip = cn(
          "flex h-7 max-w-full items-center gap-1.5 rounded-lg px-2 text-[12px] ring-1 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) ring-inset motion-reduce:transition-none",
          hot === s.n ? "bg-primary/8 ring-primary/40" : "bg-muted ring-transparent hover:ring-foreground/15",
        );
        const inner = (
          <>
            <span className="flex size-4 flex-none items-center justify-center rounded-[4px] bg-foreground/8 text-[10.5px] font-semibold tabular-nums">{s.n}</span>
            <span className="truncate font-medium">{s.title}</span>
            {s.meta && <span className="truncate text-muted-foreground max-sm:hidden">{s.meta}</span>}
          </>
        );
        return (
          <li key={s.n} className="min-w-0">
            {s.href ? (
              <a href={safeHref(s.href)} target="_blank" rel="noopener noreferrer" className={chip}>
                {inner}
              </a>
            ) : (
              <span className={chip}>{inner}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export interface CommentThreadProps {
  /** The first comment, then the replies, oldest first. */
  comments: CommentData[];
  /** Heading above the list; the line under it counts comments, people and agents. Without it the thread has no header. */
  title?: ReactNode;
  /** The viewer's id: Edit and Delete show on their own comments, and their replies never count as new. */
  me?: string;
  /** Comments after this time (ms) by others sit under a "N new" divider and never fold away. */
  lastReadAt?: number;
  /** Replies that show before older ones fold into "Show N more replies". Default 3. */
  keep?: number;
  /** People and agents for the @ picker (agents list after people). */
  people?: CommentAuthor[];
  resolved?: boolean;
  onResolve?: (resolved: boolean) => void;
  /** Shows the reply box. Return a promise to keep Send busy until it settles. */
  onReply?: (body: string) => void | Promise<void>;
  onReact?: (id: string, emoji: string) => void;
  onEdit?: (id: string, body: string) => void;
  onDelete?: (id: string) => void;
  /** Stop pressed on a writing reply. */
  onStop?: (id: string) => void;
  /** Draw a comment yourself; item() gives the default. */
  renderComment?: (comment: CommentData, item: () => ReactNode) => ReactNode;
  /** Below the composer. */
  footer?: ReactNode;
  "aria-label"?: string;
  className?: string;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function Pill({ emoji, count, mine, onClick }: { emoji: string; count: number; mine?: boolean; onClick?: () => void }) {
  const label = mine ? (count === 1 ? `You reacted with ${emoji}` : `You and ${plural(count - 1, "other")} reacted with ${emoji}`) : `${plural(count, "person", "people")} reacted with ${emoji}`;
  return (
    <span className="inline-flex">
      <button
        type="button"
        aria-pressed={!!mine}
        aria-label={label}
        onClick={onClick}
        className={cn(
          "inline-flex h-6 items-center gap-1 rounded-full px-2 text-[12px] font-medium tabular-nums ring-1 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) ring-inset motion-reduce:transition-none",
          mine ? "bg-primary/10 text-primary ring-primary/40" : "bg-card text-foreground ring-foreground/12 hover:bg-muted",
        )}
      >
        <span aria-hidden="true">{emoji}</span>
        <span>{count}</span>
      </button>
    </span>
  );
}

const noSubscribe = () => () => {};

function CommentItem({ c, me, onReact, onReplyTo, onEdit, onDelete, onStop }: { c: CommentData; me?: string; onReact?: CommentThreadProps["onReact"]; onReplyTo?: (a: CommentAuthor) => void; onEdit?: CommentThreadProps["onEdit"]; onDelete?: CommentThreadProps["onDelete"]; onStop?: CommentThreadProps["onStop"] }) {
  const [hot, setHot] = useState<number | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const agent = isAgent(c.author);
  const mine = !!me && c.author.id === me;
  const time = commentTime(c, useSyncExternalStore(noSubscribe, () => true, () => false));
  const writing = !!c.streaming;
  const reactable = !writing;
  return (
    <article
      data-slot="comment"
      aria-label={`${c.author.name}, ${time}: ${plainBody(c.body)}`}
      className="group/comment relative flex gap-2.5 rounded-xl px-2.5 py-2 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.025] focus-within:bg-foreground/[0.025] has-[[aria-expanded=true]]:bg-foreground/[0.025] motion-reduce:transition-none"
    >
      <AuthorMark author={c.author} className="mt-0.5" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex min-w-0 items-baseline gap-1.5 pointer-coarse:pr-20">
          <AuthorName author={c.author} />
          {agent && <AgentBadge />}
          <span className="flex-none text-[12px] text-muted-foreground tabular-nums">{time}</span>
          {c.edited && <span className="flex-none text-[12px] text-muted-foreground">(edited)</span>}
        </div>
        {editing !== null ? (
          <div className="flex flex-col gap-1.5">
            <textarea
              autoFocus
              value={editing}
              onChange={(e) => setEditing(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setEditing(null);
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  onEdit?.(c.id, editing);
                  setEditing(null);
                }
              }}
              rows={2}
              className="w-full resize-none rounded-lg bg-card px-2 py-1.5 text-[13.5px] leading-5 ring-1 ring-foreground/20 outline-none focus:ring-foreground/40"
            />
            <div className="flex gap-1.5">
              <Button
                size="xs"
                onClick={() => {
                  onEdit?.(c.id, editing);
                  setEditing(null);
                }}
              >
                Save
              </Button>
              <Button size="xs" variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <CommentBody body={c.body} sources={c.sources} hot={hot} onHot={setHot} caret={writing} />
        )}
        {!!c.reactions?.length && (
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
            {c.reactions.map((r) => (
              <Pill key={r.emoji} {...r} onClick={onReact && reactable ? () => onReact(c.id, r.emoji) : undefined} />
            ))}
          </div>
        )}
        {!!c.sources?.length && !writing && <SourceChips sources={c.sources} hot={hot} />}
        {writing && (
          <div className="flex items-center gap-2" role="status" aria-live="polite">
            {c.status && (
              <span className="inline-flex h-6 min-w-0 items-center gap-1.5 truncate rounded-md bg-sky-500/12 px-2 text-[12px] font-medium whitespace-nowrap text-sky-700 dark:text-sky-300">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-sky-500 motion-safe:animate-pulse" />
                {c.status}
              </span>
            )}
            <Button size="sm" variant="ghost" onClick={() => onStop?.(c.id)}>
              Stop
            </Button>
          </div>
        )}
      </div>
      {reactable && editing === null && (
        <div
          role="toolbar"
          aria-label="Comment actions"
          className="absolute top-1.5 right-1.5 z-[1] flex items-center gap-0.5 rounded-lg bg-card p-0.5 opacity-0 shadow-xs ring-1 ring-foreground/10 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) group-focus-within/comment:opacity-100 group-hover/comment:opacity-100 has-[[aria-expanded=true]]:opacity-100 motion-reduce:transition-none pointer-coarse:opacity-100"
        >
          {onReact && (
            <Menu
              aria-label="Add a reaction"
              trigger={<Button variant="ghost" size="xs" icon={<SmileIcon />} aria-label="Add a reaction" />}
              items={EMOJI.map((e) => ({ id: e, label: e }))}
              onSelect={(item) => onReact(c.id, item.id)}
            />
          )}
          {onReplyTo && <Button variant="ghost" size="xs" icon={<ReplyIcon />} aria-label="Reply" onClick={() => onReplyTo(c.author)} />}
          {mine && onEdit && <Button variant="ghost" size="xs" icon={<EditIcon />} aria-label="Edit" onClick={() => setEditing(c.body)} />}
          {mine && onDelete && <Button variant="ghost" size="xs" icon={<TrashIcon />} aria-label="Delete" onClick={() => onDelete(c.id)} />}
        </div>
      )}
    </article>
  );
}

/** Turn "@Name" in a typed reply into the stored "@[Name](id)". */
export function storeMentions(text: string, people: CommentAuthor[]): string {
  let out = text;
  for (const p of [...people].sort((a, b) => b.name.length - a.name.length)) {
    out = out.replace(new RegExp(`@${p.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w\\]])`, "g"), `@[${p.name}](${p.id})`);
  }
  return out;
}

function Composer({ people, onSend, draft, setDraft, taRef }: { people: CommentAuthor[]; onSend: (body: string) => void | Promise<void>; draft: string; setDraft: (v: string) => void; taRef: React.RefObject<HTMLTextAreaElement | null> }) {
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState(0);
  const [caret, setCaret] = useState(0);
  const query = /(?:^|\s)@([^\s@]*)$/.exec(draft.slice(0, caret));
  const list = useMemo(() => {
    if (!query) return [];
    const q = query[1].toLowerCase();
    const hit = people.filter((p) => p.name.toLowerCase().includes(q));
    return [...hit.filter((p) => !isAgent(p)), ...hit.filter(isAgent)];
  }, [query, people]);
  const open = list.length > 0;
  const listId = useId();

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 160)}px`;
  }, [draft, taRef]);

  const insert = (p: CommentAuthor) => {
    const before = draft.slice(0, caret).replace(/@[^\s@]*$/, `@${p.name} `);
    setDraft(before + draft.slice(caret));
    setPick(0);
    requestAnimationFrame(() => {
      taRef.current?.focus();
      taRef.current?.setSelectionRange(before.length, before.length);
      setCaret(before.length);
    });
  };
  const send = async () => {
    const text = draft.trim();
    if (!text || busy) return;
    const p = onSend(storeMentions(text, people));
    setDraft("");
    if (p && typeof (p as Promise<void>).then === "function") {
      setBusy(true);
      try {
        await p;
      } finally {
        setBusy(false);
      }
    }
  };
  return (
    <div data-slot="comment-composer" className="relative">
      {open && (
        <ul id={listId} role="listbox" aria-label="People and agents" className="absolute right-0 bottom-full left-0 z-10 mb-1 max-h-48 overflow-auto rounded-xl bg-popover p-1 shadow-lg ring-1 ring-foreground/10">
          {list.map((p, i) => (
            <li
              key={p.id}
              role="option"
              aria-selected={i === pick}
              onMouseDown={(e) => {
                e.preventDefault();
                insert(p);
              }}
              className={cn("flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[13px]", i === pick && "bg-muted")}
            >
              <AuthorMark author={p} size="xs" />
              <span className="font-medium">{p.name}</span>
              {p.role && <span className="text-muted-foreground">{p.role}</span>}
              {isAgent(p) && <span className="ml-auto"><AgentBadge /></span>}
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-1.5 rounded-xl bg-card px-3 pt-2.5 pb-2 ring-1 ring-foreground/12 transition-shadow duration-(--su-dur-fast) ease-(--su-ease-out) focus-within:ring-foreground/40 motion-reduce:transition-none">
        <textarea
          ref={taRef}
          rows={1}
          value={draft}
          placeholder="Reply, @ to mention"
          aria-label="Reply, @ to mention"
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-autocomplete="list"
          onChange={(e) => {
            setDraft(e.target.value);
            setCaret(e.target.selectionStart);
            setPick(0);
          }}
          onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
          onKeyDown={(e) => {
            if (open) {
              if (!["ArrowDown", "ArrowUp", "Enter", "Tab", "Escape"].includes(e.key)) return;
              e.preventDefault();
              if (e.key === "ArrowDown") setPick((pick + 1) % list.length);
              else if (e.key === "ArrowUp") setPick((pick - 1 + list.length) % list.length);
              else if (e.key === "Escape") {
                e.stopPropagation();
                setCaret(0);
              } else insert(list[pick]);
              return;
            }
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void send();
            }
          }}
          className="w-full resize-none bg-transparent text-[13.5px] leading-5 text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-60"
        />
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="xs"
            icon={<AtIcon />}
            aria-label="Mention someone"
            onClick={() => {
              const ta = taRef.current;
              const at = ta?.selectionStart ?? draft.length;
              const pre = draft.slice(0, at);
              const next = `${pre}${pre && !/\s$/.test(pre) ? " " : ""}@${draft.slice(at)}`;
              setDraft(next);
              const pos = pre.length + (pre && !/\s$/.test(pre) ? 2 : 1);
              requestAnimationFrame(() => {
                ta?.focus();
                ta?.setSelectionRange(pos, pos);
                setCaret(pos);
              });
            }}
          />
          <span className="ml-auto hidden text-[11.5px] text-muted-foreground sm:inline">⌘ Enter</span>
          <Button size="sm" disabled={!draft.trim()} loading={busy} className="max-sm:ml-auto" onClick={() => void send()}>
            Send
          </Button>
        </div>
      </div>
    </div>
  );
}

export function CommentThread({ comments, title, me, lastReadAt, keep = 3, people = [], resolved, onResolve, onReply, onReact, onEdit, onDelete, onStop, renderComment, footer, className, ...rest }: CommentThreadProps) {
  const [open, setOpen] = useState(false);
  const [showResolved, setShowResolved] = useState(false);
  const [draft, setDraft] = useState("");
  const taRef = useRef<HTMLTextAreaElement>(null);
  const [first, ...replies] = comments;

  const unread = (c: CommentData) => lastReadAt !== undefined && (c.at ?? 0) > lastReadAt && c.author.id !== me;
  const hiddenCount = open ? 0 : Math.max(0, replies.length - keep);
  const hiddenIds = new Set(replies.filter((r, i) => i < hiddenCount && !unread(r)).map((r) => r.id));
  const shown = replies.filter((r) => !hiddenIds.has(r.id));
  const hidden = replies.filter((r) => hiddenIds.has(r.id));
  const rows = useMotionList(shown, (c) => c.id);
  const firstNew = shown.find(unread);
  const newCount = shown.filter(unread).length;

  const authors = new Map(comments.map((c) => [c.author.id, c.author]));
  const nPeople = [...authors.values()].filter((a) => !isAgent(a)).length;
  const nAgents = [...authors.values()].filter(isAgent).length;
  const meta = [plural(comments.length, "comment"), nPeople ? plural(nPeople, "person", "people") : "", nAgents ? plural(nAgents, "agent") : ""].filter(Boolean).join(" · ");

  const item = (c: CommentData) => {
    const def = () => (
      <CommentItem
        c={c}
        me={me}
        onReact={onReact}
        onEdit={onEdit}
        onDelete={onDelete}
        onStop={onStop}
        onReplyTo={onReply ? (a) => (setDraft((d) => `${d}${d && !/\s$/.test(d) ? " " : ""}@${a.name} `), taRef.current?.focus()) : undefined}
      />
    );
    return renderComment ? renderComment(c, def) : def();
  };
  if (!first) return null;

  const collapsed = resolved && !showResolved;
  return (
    <section data-slot="comment-thread" aria-label={rest["aria-label"] ?? (typeof title === "string" ? title : "Comment thread")} className={cn(title !== undefined && "rounded-2xl bg-card ring-1 ring-foreground/10", className)}>
      <MotionStyle />
      {title !== undefined && (
        <header className="flex items-start gap-2 px-3.5 pt-3 pb-1">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[13.5px] leading-5 font-semibold">{title}</h3>
            <p className="text-[12px] leading-4 text-muted-foreground">{meta}</p>
          </div>
          {onResolve && !resolved && (
            <Button size="xs" variant="ghost" onClick={() => onResolve(true)}>
              Resolve
            </Button>
          )}
        </header>
      )}
      {collapsed ? (
        <div className="flex items-center gap-2 px-3.5 py-3 text-[12.5px] text-muted-foreground">
          <span className="min-w-0 flex-1 truncate">Resolved · {plural(comments.length, "comment")}</span>
          <Button size="xs" variant="ghost" onClick={() => setShowResolved(true)}>
            Show
          </Button>
          <Button size="xs" variant="secondary" onClick={() => onResolve?.(false)}>
            Reopen
          </Button>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-0.5 px-1.5 pt-2 pb-1.5">
            {item(first)}
            {hidden.length > 0 && (
              <div className="px-2.5 py-1">
                <Button size="md" variant="quiet" onClick={() => setOpen(true)} className="font-medium text-foreground">
                  Show {plural(hidden.length, "more reply", "more replies")}
                  <span className="ml-1.5 font-normal text-muted-foreground">{[...new Set(hidden.map((h) => h.author.name.split(" ")[0]))].join(" and ")}</span>
                </Button>
              </div>
            )}
            {rows.length > 0 && (
              <ul className="flex flex-col gap-0.5">
                {rows.map((row) => (
                  <Fragment key={row.key}>
                    {firstNew && row.item.id === firstNew.id && (
                      <li role="separator" aria-label={`${newCount} new`} className="flex items-center gap-2 px-2.5 py-1 text-[11.5px] font-medium text-primary">
                        <span className="h-px flex-1 bg-primary/30" />
                        {newCount} new
                        <span className="h-px flex-1 bg-primary/30" />
                      </li>
                    )}
                    <RowShell row={row}>{item(row.item)}</RowShell>
                  </Fragment>
                ))}
              </ul>
            )}
          </div>
          {onReply && (
            <div className="px-3.5 pb-3.5">
              <Composer people={people} onSend={onReply} draft={draft} setDraft={setDraft} taRef={taRef} />
            </div>
          )}
          {footer}
        </>
      )}
    </section>
  );
}
