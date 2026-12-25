"use client";

/**
 * Adapted from shadcnstore/shadcn-dashboard-landing-template (MIT, © 2025-2026 ShadcnStore) features/mail @89c1565
 * and shadcn-ui/ui (MIT, © 2023 shadcn) apps/www/app/(app)/examples/mail @3261e79 (tag shadcn@2.3.0).
 *
 * The panes of the Mail template: the mailbox rail, the thread list and the reader, plus the compose dialog.
 * MailTemplate in ./mail owns the state and lays these out; they only render what they are given.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ChevronsUpDown,
  Ellipsis,
  FileText,
  Forward,
  Inbox,
  Mail as MailIcon,
  MailOpen,
  Menu as MenuGlyph,
  OctagonAlert,
  Paperclip,
  Reply,
  Search,
  Send,
  Sparkles,
  SquarePen,
  Star,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/some-uiux/utils";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Input } from "@/components/ui/some-uiux/input";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { AiEmailDraft, type DraftRequest, type DraftResult, type OutgoingEmail } from "@/components/ui/some-uiux/blocks/crm/ai-email-draft/ai-email-draft";
import { WritingAssistant } from "@/components/ui/some-uiux/writing-assistant/writing-assistant";
import { sampleRespond } from "@/components/ui/some-uiux/writing-assistant/writing-assistant-utils";
import {
  DEFAULT_FACTS,
  EMAIL_RE,
  FOLDERS,
  counterpart,
  fullTime,
  reSubject,
  replyTarget,
  shortTime,
  snippet,
  type MailAccount,
  type MailFolder,
  type MailLabel,
  type MailPerson,
  type MailThread,
  type MailView,
} from "./mail-data";

export const FOLDER_ICON: Record<MailView, ReactNode> = {
  inbox: <Inbox />,
  starred: <Star />,
  drafts: <FileText />,
  sent: <Send />,
  archive: <Archive />,
  junk: <OctagonAlert />,
  trash: <Trash2 />,
};

const ROW_FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

/** An icon button with a tooltip; the tooltip text is also its name. */
export function IconButton({ label, hint, onClick, children, pressed, disabled, className }: { label: string; hint?: string; onClick?: () => void; children: ReactNode; pressed?: boolean; disabled?: boolean; className?: string }) {
  return (
    <Tooltip content={hint ? `${label} · ${hint}` : label}>
      <Button variant="ghost" size="sm" aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={onClick} icon={children} className={className} />
    </Tooltip>
  );
}

/* ── Mailbox rail ── */

export interface MailboxNavProps {
  accounts: MailAccount[];
  account: string;
  onAccount: (id: string) => void;
  view: MailView;
  onView: (v: MailView) => void;
  label: string | null;
  onLabel: (id: string) => void;
  labels: MailLabel[];
  counts: Partial<Record<MailView, number>>;
  onCompose: () => void;
  /** Icons only, with tooltips: the pane was dragged narrow. */
  rail?: boolean;
  /** Prefix for the landmark name. */
  name: string;
  /** Shows a close button: the rail is in a sheet. */
  onClose?: () => void;
}

export function MailboxNav({ accounts, account, onAccount, view, onView, label, onLabel, labels, counts, onCompose, rail, name, onClose }: MailboxNavProps) {
  const current = accounts.find((a) => a.id === account) ?? accounts[0]!;
  const accountItems: MenuItem[] = accounts.map((a) => ({ id: a.id, label: a.label, description: a.email, kind: "radio", checked: a.id === account }));
  const row = (active: boolean) =>
    cn(
      "flex h-8 w-full items-center gap-2.5 rounded-[9px] text-[13.5px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&_svg]:size-4 [&_svg]:shrink-0",
      ROW_FOCUS,
      rail ? "justify-center px-0" : "px-2.5",
      active && "bg-muted font-medium text-foreground",
    );
  const wrap = (tip: string, node: ReactNode) =>
    rail ? (
      <Tooltip content={tip} side="right" className="flex w-full">
        {node}
      </Tooltip>
    ) : (
      node
    );

  return (
    <nav aria-label={name} className={cn("flex h-full min-h-0 flex-col", rail ? "items-stretch px-2" : "px-3")}>
      <div className="flex h-14 shrink-0 items-center gap-1 border-b">
        <Menu
          aria-label="Switch account"
          items={accountItems}
          onSelect={(item) => onAccount(item.id)}
          width={rail ? 240 : "trigger"}
          trigger={
            <button type="button" aria-label={rail ? `Account: ${current.label}, ${current.email}` : undefined} className={cn("flex w-full min-w-0 items-center gap-2.5 rounded-[10px] py-1.5 text-left hover:bg-muted", ROW_FOCUS, rail ? "justify-center px-0" : "px-1.5")}>
              <Avatar label={`${current.label} account`} initials={current.label.slice(0, 1)} size="sm" decorative />
              {!rail && (
                <>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[13px] font-medium leading-4">{current.label}</span>
                    <span className="truncate text-[12px] leading-4 text-muted-foreground">{current.email}</span>
                  </span>
                  <ChevronsUpDown aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                </>
              )}
            </button>
          }
        />
        {onClose && (
          <Button variant="ghost" size="sm" aria-label="Close" onClick={onClose} icon={<X />} className="-mr-1 shrink-0" />
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto py-3 [scrollbar-width:thin]">
        {wrap(
          "Compose · C",
          <Button variant="primary" className="w-full" icon={<SquarePen />} aria-label={rail ? "Compose" : undefined} onClick={onCompose}>
            {rail ? null : "Compose"}
          </Button>,
        )}
        <ul className="mt-3 flex flex-col gap-0.5">
          {FOLDERS.map((f) => {
            const count = counts[f.id];
            const active = view === f.id && !label;
            return (
              <li key={f.id}>
                {wrap(
                  count ? `${f.name}, ${count}` : f.name,
                  <button type="button" data-autofocus={onClose && active ? "" : undefined} aria-current={active ? "page" : undefined} aria-label={rail ? (count ? `${f.name}, ${count}` : f.name) : undefined} onClick={() => onView(f.id)} className={cn(row(active), "relative")}>
                    <span aria-hidden="true" className={cn("contents", active && "[&_svg]:text-foreground")}>
                      {FOLDER_ICON[f.id]}
                    </span>
                    {!rail && <span className="flex-1 truncate text-left">{f.name}</span>}
                    {!rail && count ? <span className={cn("text-[12px] tabular-nums", f.id === "inbox" ? "font-medium text-foreground" : "text-muted-foreground")}>{count}</span> : null}
                    {rail && count ? <span aria-hidden="true" className="absolute right-1 top-1 size-1.5 rounded-full bg-foreground" /> : null}
                  </button>,
                )}
              </li>
            );
          })}
        </ul>
        {labels.length > 0 && (
          <div className="mt-5">
            {rail ? <div aria-hidden="true" className="mx-2 mb-2 h-px bg-border" /> : <p className="mb-1 px-2.5 text-[12px] font-medium text-muted-foreground">Labels</p>}
            <ul className="flex flex-col gap-0.5">
              {labels.map((l) => (
                <li key={l.id}>
                  {wrap(
                    l.name,
                    <button type="button" aria-pressed={label === l.id} aria-label={rail ? `Label: ${l.name}` : undefined} onClick={() => onLabel(l.id)} className={row(label === l.id)}>
                      <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", l.dot)} />
                      {!rail && <span className="flex-1 truncate text-left">{l.name}</span>}
                    </button>,
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </nav>
  );
}

/* ── Thread list ── */

export interface ThreadListProps {
  title: string;
  threads: MailThread[];
  me: string;
  labels: MailLabel[];
  openId: string | null;
  /** Off on a phone, where the list and the reader never show together. */
  highlightOpen: boolean;
  onOpen: (id: string) => void;
  checked: Set<string>;
  onChecked: (next: Set<string>) => void;
  query: string;
  onQuery: (q: string) => void;
  unreadOnly: boolean;
  onUnreadOnly: (v: boolean) => void;
  label: string | null;
  onClearLabel: () => void;
  /** Opens the mailbox sheet; set when the rail is hidden. */
  onMailboxes?: () => void;
  onCompose?: () => void;
  onBulkRead: (read: boolean) => void;
  onBulkMove: (folder: MailFolder) => void;
  onBulkLabel: (labelId: string) => void;
  searchRef: RefObject<HTMLInputElement | null>;
  rowId: (id: string) => string;
}

export function ThreadList(props: ThreadListProps) {
  const { title, threads, me, labels, openId, highlightOpen, onOpen, checked, onChecked, query, onQuery, unreadOnly, onUnreadOnly, label, onClearLabel, onMailboxes, onCompose, searchRef, rowId } = props;
  const list = useRef<HTMLUListElement>(null);
  const labelById = new Map(labels.map((l) => [l.id, l]));
  const unread = threads.filter((t) => !t.read).length;
  const picked = threads.filter((t) => checked.has(t.id));
  const allPicked = picked.length > 0 && picked.length === threads.length;
  const filterLabel = label ? labelById.get(label) : undefined;
  const pickedRead = picked.length > 0 && picked.every((t) => t.read);

  const toggle = (id: string) => {
    const next = new Set(checked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChecked(next);
  };

  // Up and Down move between the rows, Home and End jump to the ends.
  const onRowKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const rows = [...(list.current?.querySelectorAll<HTMLButtonElement>("[data-mail-row]") ?? [])];
    const i = rows.indexOf(e.currentTarget);
    const to = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? rows.length - 1 : -2;
    if (to === -2) return;
    e.preventDefault();
    rows[Math.max(0, Math.min(rows.length - 1, to))]?.focus();
  };

  const labelItems: MenuItem[] = labels.map((l) => ({ id: l.id, label: l.name, icon: <span className={cn("size-2 rounded-full", l.dot)} /> }));

  return (
    <section aria-label={`${title} threads`} className="flex h-full min-h-0 flex-col">
      <div className="flex h-14 shrink-0 items-center gap-1.5 border-b px-3">
        {onMailboxes && (
          <IconButton label="Mailboxes" onClick={onMailboxes} className="-ml-1">
            <MenuGlyph />
          </IconButton>
        )}
        <h2 className="truncate pl-1 text-[16px] font-semibold tracking-[-0.01em]">{title}</h2>
        {filterLabel && (
          <button type="button" onClick={onClearLabel} aria-label={`Remove the ${filterLabel.name} filter`} className={cn("inline-flex h-6 shrink-0 items-center gap-1.5 rounded-md bg-muted px-2 text-[12px] font-medium", ROW_FOCUS)}>
            <span aria-hidden="true" className={cn("size-1.5 rounded-full", filterLabel.dot)} />
            {filterLabel.name}
            <X aria-hidden="true" className="size-3" />
          </button>
        )}
        <span className="ml-auto shrink-0 text-[12.5px] tabular-nums text-muted-foreground" aria-live="polite">
          {unread > 0 ? `${unread} unread` : `${threads.length} ${threads.length === 1 ? "thread" : "threads"}`}
        </span>
        {onCompose && (
          <IconButton label="Compose" hint="C" onClick={onCompose} className="-mr-1">
            <SquarePen />
          </IconButton>
        )}
      </div>

      {picked.length > 0 ? (
        <div role="toolbar" aria-label="Selected threads" className="flex h-[52px] shrink-0 items-center gap-1 border-b bg-muted/40 px-3">
          <Checkbox
            size="sm"
            aria-label={allPicked ? "Clear the selection" : "Select every thread"}
            checked={allPicked}
            indeterminate={!allPicked}
            onChange={() => onChecked(allPicked ? new Set() : new Set(threads.map((t) => t.id)))}
            className="ml-[11px] mr-1.5"
          />
          <span className="mr-auto truncate text-[13px] font-medium tabular-nums" aria-live="polite">
            {picked.length} selected
          </span>
          <IconButton label={pickedRead ? "Mark as unread" : "Mark as read"} onClick={() => props.onBulkRead(!pickedRead)}>
            {pickedRead ? <MailIcon /> : <MailOpen />}
          </IconButton>
          <IconButton label="Archive" onClick={() => props.onBulkMove("archive")}>
            <Archive />
          </IconButton>
          <IconButton label="Move to trash" onClick={() => props.onBulkMove("trash")}>
            <Trash2 />
          </IconButton>
          <Menu
            aria-label="Add a label"
            align="end"
            items={labelItems}
            onSelect={(item) => props.onBulkLabel(item.id)}
            trigger={<Button variant="ghost" size="sm" aria-label="Add a label" icon={<Tag />} />}
          />
          <IconButton label="Clear the selection" hint="Esc" onClick={() => onChecked(new Set())}>
            <X />
          </IconButton>
        </div>
      ) : (
        <div className="flex h-[52px] shrink-0 items-center gap-2 border-b px-3">
          <Input
            ref={searchRef}
            type="search"
            aria-label="Search mail"
            placeholder="Search mail"
            icon={<Search />}
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && query) {
                e.stopPropagation();
                onQuery("");
              }
            }}
            trailing={
              query ? (
                <button type="button" aria-label="Clear the search" onClick={() => onQuery("")} className={cn("grid size-5 place-items-center rounded-md text-muted-foreground hover:text-foreground", ROW_FOCUS)}>
                  <X className="size-3.5" />
                </button>
              ) : undefined
            }
            className="min-w-0 flex-1 [&_input::-webkit-search-cancel-button]:hidden"
          />
          <SegmentedControl
            size="sm"
            aria-label="Show"
            value={unreadOnly ? "unread" : "all"}
            onValueChange={(v) => onUnreadOnly(v === "unread")}
            options={[
              { value: "all", label: "All" },
              { value: "unread", label: "Unread" },
            ]}
          />
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:thin]">
        {threads.length === 0 ? (
          <Empty
            className="h-full"
            size="sm"
            icon={<Inbox />}
            title={query ? "No matches" : unreadOnly ? "All caught up" : "Nothing here"}
            description={query ? `No thread in ${title} mentions "${query.trim()}".` : unreadOnly ? "Every thread here is read." : `${title} is empty.`}
            actions={
              query ? (
                <Button variant="secondary" size="sm" onClick={() => onQuery("")}>
                  Clear the search
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ul ref={list} className="flex flex-col gap-0.5">
            {threads.map((t) => {
              const open = highlightOpen && t.id === openId;
              const count = t.messages.length;
              return (
                <li key={t.id} className={cn("group/row relative flex items-start gap-2 rounded-xl transition-colors", open ? "bg-accent" : "hover:bg-muted/60", checked.has(t.id) && !open && "bg-muted/60")}>
                  <span className="flex h-[30px] shrink-0 items-center pl-2.5 pt-1">
                    <Checkbox size="sm" aria-label={`Select "${t.subject}"`} checked={checked.has(t.id)} onChange={() => toggle(t.id)} />
                  </span>
                  <button
                    type="button"
                    id={rowId(t.id)}
                    data-mail-row=""
                    aria-current={open ? "true" : undefined}
                    onClick={() => onOpen(t.id)}
                    onKeyDown={onRowKey}
                    className={cn("flex min-w-0 flex-1 flex-col gap-0.5 rounded-xl py-2.5 pl-0.5 pr-3 text-left", ROW_FOCUS)}
                  >
                    <span className="flex w-full items-center gap-2">
                      <span className={cn("min-w-0 flex-1 truncate text-[13.5px]", t.read ? "text-foreground/80" : "font-semibold text-foreground")}>
                        {!t.read && <span className="sr-only">Unread, </span>}
                        {counterpart(t, me)}
                        {count > 1 && <span className="ml-1 font-normal text-muted-foreground tabular-nums">{count}</span>}
                      </span>
                      {t.attachments?.length ? <Paperclip aria-label="Has attachments" className="size-3.5 shrink-0 text-muted-foreground" /> : null}
                      {t.starred && <Star aria-label="Starred" className="size-3.5 shrink-0 fill-amber-400 text-amber-500" />}
                      <span className={cn("shrink-0 text-[12px] tabular-nums", open || !t.read ? "text-foreground" : "text-muted-foreground")}>{shortTime(t.messages[count - 1]!.at)}</span>
                    </span>
                    <span className="flex w-full items-center gap-2">
                      <span className={cn("min-w-0 flex-1 truncate text-[13px]", t.read ? "text-muted-foreground" : "font-medium text-foreground")}>{t.subject}</span>
                      {!t.read && <span aria-hidden="true" className="mr-[3px] size-2 shrink-0 rounded-full bg-[color:var(--su-accent,var(--color-sky-500))]" />}
                    </span>
                    <span className="line-clamp-2 text-[12.5px] leading-[18px] text-muted-foreground">{snippet(t)}</span>
                    {t.labels.length > 0 && (
                      <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        {t.labels.map((id) => {
                          const l = labelById.get(id);
                          return l ? (
                            <span key={id} className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                              <span aria-hidden="true" className={cn("size-1.5 rounded-full", l.dot)} />
                              {l.name}
                            </span>
                          ) : null;
                        })}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

/* ── Reader ── */

export interface ReaderProps {
  thread: MailThread | null;
  me: MailPerson;
  labels: MailLabel[];
  onBack?: () => void;
  onMove: (folder: MailFolder) => void;
  onUnread: () => void;
  onStar: () => void;
  onLabel: (labelId: string) => void;
  onMute: () => void;
  replying: boolean;
  onReply: (open: boolean) => void;
  onForward: () => void;
  onEditDraft: () => void;
  onDraft: (thread: MailThread, to: MailPerson, req: DraftRequest, signal: AbortSignal) => Promise<DraftResult>;
  onSendReply: (thread: MailThread, email: OutgoingEmail) => Promise<void>;
  headingRef: RefObject<HTMLHeadingElement | null>;
}

function Body({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-3.5 text-[14px] leading-[22px] text-foreground/90">
      {text.split(/\n{2,}/).map((para, i) => (
        <p key={i} className="whitespace-pre-line break-words">
          {para}
        </p>
      ))}
    </div>
  );
}

export function Reader({ thread, me, labels, onBack, onMove, onUnread, onStar, onLabel, onMute, replying, onReply, onForward, onEditDraft, onDraft, onSendReply, headingRef }: ReaderProps) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const replyBox = useRef<HTMLDivElement>(null);
  const replyButton = useRef<HTMLButtonElement>(null);
  const wasReplying = useRef(replying);
  const ids = useId();
  // A new thread opens with only its newest message expanded.
  const [seen, setSeen] = useState(thread?.id);
  if (thread?.id !== seen) {
    setSeen(thread?.id);
    setExpanded(new Set());
  }
  useEffect(() => {
    const smooth = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (replying) replyBox.current?.scrollIntoView({ block: "nearest", behavior: smooth });
    // Closing the reply (or sending it) hands focus back to the Reply button instead of dropping it on the page.
    else if (wasReplying.current && (!document.activeElement || document.activeElement === document.body || replyBox.current?.contains(document.activeElement))) {
      replyButton.current?.focus({ preventScroll: true });
      replyBox.current?.scrollIntoView({ block: "nearest", behavior: smooth });
    }
    wasReplying.current = replying;
  }, [replying]);

  if (!thread) {
    return <Empty className="h-full" icon={<MailIcon />} title="No thread open" description="Pick a thread from the list to read it here." />;
  }

  const labelById = new Map(labels.map((l) => [l.id, l]));
  const to = replyTarget(thread, me.email);
  const isDraft = thread.folder === "drafts";
  const away = thread.folder === "archive" || thread.folder === "trash" || thread.folder === "junk";
  const last = thread.messages.length - 1;
  const labelItems: MenuItem[] = labels.map((l) => ({ id: l.id, label: l.name, kind: "checkbox", checked: thread.labels.includes(l.id), keepOpen: true, icon: <span className={cn("size-2 rounded-full", l.dot)} /> }));
  const moreItems: MenuItem[] = [
    ...(isDraft ? [] : [{ id: "reply", label: "Reply", icon: <Reply /> }]),
    { id: "forward", label: "Forward", icon: <Forward /> },
    { id: "mute", label: "Mute thread", icon: <MailIcon /> },
    ...(thread.folder === "junk" ? [{ id: "notjunk", label: "Not junk", icon: <Inbox /> }] : [{ id: "junk", label: "Move to junk", icon: <OctagonAlert /> }]),
  ];

  return (
    <article aria-labelledby={`${ids}-subject`} className="flex h-full min-h-0 flex-col">
      <div role="toolbar" aria-label="Thread actions" className="flex h-14 shrink-0 items-center gap-0.5 border-b px-2">
        {onBack && (
          <Button variant="ghost" size="sm" icon={<ArrowLeft />} onClick={onBack} className="mr-1">
            Back
          </Button>
        )}
        {away ? (
          <IconButton label="Move to inbox" onClick={() => onMove("inbox")}>
            <ArchiveRestore />
          </IconButton>
        ) : (
          <IconButton label="Archive" hint="E" onClick={() => onMove("archive")}>
            <Archive />
          </IconButton>
        )}
        {thread.folder !== "trash" && (
          <IconButton label="Move to trash" hint="#" onClick={() => onMove("trash")}>
            <Trash2 />
          </IconButton>
        )}
        <IconButton label="Mark as unread" hint="U" onClick={onUnread}>
          <MailIcon />
        </IconButton>
        <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />
        <IconButton label={thread.starred ? "Unstar" : "Star"} hint="S" pressed={thread.starred} onClick={onStar}>
          <Star className={cn(thread.starred && "fill-amber-400 text-amber-500")} />
        </IconButton>
        <Menu aria-label="Labels" items={labelItems} onSelect={(item) => onLabel(item.id)} trigger={<Button variant="ghost" size="sm" aria-label="Labels" icon={<Tag />} />} />
        <div className="ml-auto flex items-center gap-0.5">
          {!isDraft && (
            <span className="hidden sm:contents">
              <IconButton label="Reply" hint="R" onClick={() => onReply(true)}>
                <Reply />
              </IconButton>
            </span>
          )}
          <Menu
            aria-label="More actions"
            align="end"
            items={moreItems}
            onSelect={(item) => {
              if (item.id === "reply") onReply(true);
              else if (item.id === "forward") onForward();
              else if (item.id === "mute") onMute();
              else if (item.id === "junk") onMove("junk");
              else if (item.id === "notjunk") onMove("inbox");
            }}
            trigger={<Button variant="ghost" size="sm" aria-label="More actions" icon={<Ellipsis />} />}
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-5 sm:px-6">
          <header className="flex flex-col gap-2">
            <h2 id={`${ids}-subject`} ref={headingRef} tabIndex={-1} className="text-[19px] font-semibold leading-7 tracking-[-0.01em] text-balance break-words outline-none">
              {thread.subject}
            </h2>
            {(thread.labels.length > 0 || isDraft) && (
              <ul className="flex flex-wrap gap-1.5" aria-label="Labels">
                {isDraft && <li className="rounded-md bg-red-500/12 px-2 py-0.5 text-[12px] font-medium text-red-700 dark:text-red-300">Draft</li>}
                {thread.labels.map((id) => {
                  const l = labelById.get(id);
                  return l ? (
                    <li key={id} className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 text-[12px] text-foreground/80">
                      <span aria-hidden="true" className={cn("size-1.5 rounded-full", l.dot)} />
                      {l.name}
                    </li>
                  ) : null;
                })}
              </ul>
            )}
          </header>

          <ol className="flex flex-col gap-3">
            {thread.messages.map((m, i) => {
              const open = i === last || expanded.has(m.id);
              const mine = m.from.email === me.email;
              if (!open) {
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      aria-expanded={false}
                      onClick={() => setExpanded((s) => new Set(s).add(m.id))}
                      className={cn("flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left hover:bg-muted/50", ROW_FOCUS)}
                    >
                      <Avatar label={m.from.name} size="sm" shape="circle" decorative />
                      <span className="w-28 shrink-0 truncate text-[13px] font-medium sm:w-36">{mine ? "You" : m.from.name}</span>
                      <span className="min-w-0 flex-1 truncate text-[13px] text-muted-foreground">{m.body.replace(/\s+/g, " ")}</span>
                      <span className="shrink-0 text-[12px] tabular-nums text-muted-foreground">{shortTime(m.at)}</span>
                    </button>
                  </li>
                );
              }
              return (
                <li key={m.id} className={cn("flex flex-col gap-4", i !== last && "rounded-xl border px-4 py-3.5")}>
                  <div className="flex items-start gap-3">
                    <Avatar label={m.from.name} size="md" shape="circle" decorative />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-[13.5px] font-medium">{mine ? `${m.from.name} (you)` : m.from.name}</span>
                        <span className="truncate text-[12.5px] text-muted-foreground">{m.from.email}</span>
                      </div>
                      <span className="truncate text-[12.5px] text-muted-foreground">To: {m.to.map((x) => (x.email === me.email ? "me" : x.name)).join(", ")}</span>
                    </div>
                    <time dateTime={m.at} className="shrink-0 pt-0.5 text-[12px] tabular-nums text-muted-foreground">
                      <span className="sm:hidden">{shortTime(m.at)}</span>
                      <span className="hidden sm:inline">{fullTime(m.at)}</span>
                    </time>
                    {i !== last && (
                      <Button
                        variant="ghost"
                        size="xs"
                        aria-label={`Collapse the message from ${m.from.name}`}
                        aria-expanded
                        className="-mr-1.5 -mt-0.5"
                        onClick={() =>
                          setExpanded((s) => {
                            const n = new Set(s);
                            n.delete(m.id);
                            return n;
                          })
                        }
                        icon={<X />}
                      />
                    )}
                  </div>
                  <Body text={m.body} />
                </li>
              );
            })}
          </ol>

          {thread.attachments && thread.attachments.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label={`${thread.attachments.length} ${thread.attachments.length === 1 ? "attachment" : "attachments"}`}>
              {thread.attachments.map((f) => (
                <li key={f.name} className="flex min-w-0 max-w-full items-center gap-2.5 rounded-xl border bg-card px-3 py-2">
                  <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                    <FileText className="size-4" />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-[13px] font-medium">{f.name}</span>
                    <span className="text-[12px] tabular-nums text-muted-foreground">{f.size}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div ref={replyBox} className="scroll-mb-4 border-t pt-5">
            {isDraft ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="primary" icon={<SquarePen />} onClick={onEditDraft}>
                  Edit draft
                </Button>
                <Button variant="secondary" icon={<Trash2 />} onClick={() => onMove("trash")}>
                  Discard draft
                </Button>
              </div>
            ) : replying && to ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-[13px] font-medium">
                    <Sparkles aria-hidden="true" className="size-3.5 text-muted-foreground" />
                    Reply with a draft from the agent
                  </p>
                  <Button variant="ghost" size="sm" onClick={() => onReply(false)}>
                    Close
                  </Button>
                </div>
                <AiEmailDraft
                  key={thread.id}
                  to={{ name: to.name, email: to.email }}
                  subject={reSubject(thread.subject)}
                  thread={thread.messages.map((m) => ({ from: m.from.name, at: m.at, body: m.body }))}
                  facts={thread.facts?.length ? thread.facts : DEFAULT_FACTS}
                  onDraft={(req, signal) => onDraft(thread, to, req, signal)}
                  onSend={(email) => onSendReply(thread, email)}
                  agentName="Mail agent"
                  className="p-4 sm:p-5"
                />
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <Button ref={replyButton} variant="secondary" icon={<Reply />} onClick={() => onReply(true)} disabled={!to}>
                  Reply
                </Button>
                <Button variant="secondary" icon={<Forward />} onClick={onForward}>
                  Forward
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

/* ── Compose ── */

export interface ComposeValue {
  to: string;
  subject: string;
  body: string;
  /** Set when editing a saved draft: sending or saving replaces it. */
  draftId?: string;
}

export interface ComposeDialogProps {
  open: boolean;
  initial: ComposeValue;
  from: MailAccount;
  onClose: () => void;
  onSend: (value: ComposeValue) => Promise<void>;
  onSaveDraft: (value: ComposeValue) => void;
}

/** A new message, a forward or a saved draft. The writing assistant works on the text you highlight in the body. */
export function ComposeDialog({ open, initial, from, onClose, onSend, onSaveDraft }: ComposeDialogProps) {
  const ids = useId();
  const area = useRef<HTMLTextAreaElement>(null);
  const [to, setTo] = useState(initial.to);
  const [subject, setSubject] = useState(initial.subject);
  const [body, setBody] = useState(initial.body);
  const [range, setRange] = useState<[number, number]>([0, 0]);
  const [help, setHelp] = useState(false);
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addresses = to
    .split(/[,;]/)
    .map((s) => s.trim())
    .filter(Boolean);
  const toInvalid = addresses.length === 0 || addresses.some((a) => !EMAIL_RE.test(a));
  const selection = body.slice(range[0], range[1]);
  const dirty = to !== initial.to || subject !== initial.subject || body !== initial.body;

  const track = () => {
    const el = area.current;
    if (el) setRange([el.selectionStart, el.selectionEnd]);
  };
  // Accepting replaces the highlighted text, or inserts at the caret when nothing is highlighted.
  const replace = (text: string) => {
    const next = body.slice(0, range[0]) + text + body.slice(range[1]);
    setBody(next);
    setRange([range[0], range[0] + text.length]);
  };

  const send = async () => {
    setTried(true);
    if (toInvalid || sending) return;
    setSending(true);
    setError(null);
    try {
      await onSend({ to: addresses.join(", "), subject: subject.trim(), body, draftId: initial.draftId });
    } catch {
      setError("The message was not sent. Try again.");
      setSending(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title={initial.draftId ? "Edit draft" : "New message"}
      description={`From ${from.email}`}
      size="lg"
      sheet
      className={cn("transition-[max-width] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", help && "sm:max-w-4xl")}
      bodyClassName="px-5 pb-3 pt-2"
      footer={
        <div className="flex w-full flex-wrap items-center gap-2">
          <Button variant={help ? "secondary" : "ghost"} icon={<Sparkles />} aria-pressed={help} onClick={() => setHelp((h) => !h)} className="mr-auto">
            Writing help
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              if (dirty || initial.draftId) onSaveDraft({ to: addresses.join(", ") || to.trim(), subject: subject.trim(), body, draftId: initial.draftId });
              else onClose();
            }}
          >
            {dirty || initial.draftId ? "Save draft" : "Cancel"}
          </Button>
          <Button variant="primary" iconRight={<Send />} loading={sending} onClick={() => void send()}>
            Send
          </Button>
        </div>
      }
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            void send();
          }
        }}
        className={cn("grid gap-4", help && "md:grid-cols-[minmax(0,1fr)_320px] md:gap-5")}
      >
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${ids}-to`} className="text-[12.5px] text-muted-foreground">
              To
            </label>
            <Input
              id={`${ids}-to`}
              type="email"
              multiple
              autoComplete="off"
              placeholder="name@company.example.com"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              invalid={tried && toInvalid}
              aria-describedby={tried && toInvalid ? `${ids}-to-error` : undefined}
              data-autofocus={initial.to ? undefined : ""}
            />
            {tried && toInvalid && (
              <p id={`${ids}-to-error`} className="text-[12.5px] text-red-600 dark:text-red-400">
                {addresses.length ? "Check the address: it should look like name@company.example.com." : "Add at least one address."}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${ids}-subject`} className="text-[12.5px] text-muted-foreground">
              Subject
            </label>
            <Input id={`${ids}-subject`} placeholder="What is it about?" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor={`${ids}-body`} className="text-[12.5px] text-muted-foreground">
                Message
              </label>
              <span className="text-[12px] text-muted-foreground">⌘ or Ctrl + Enter sends</span>
            </div>
            <textarea
              id={`${ids}-body`}
              ref={area}
              value={body}
              placeholder="Write your message, or open Writing help to draft it."
              onChange={(e) => setBody(e.target.value)}
              onSelect={track}
              data-autofocus={initial.to ? "" : undefined}
              className="min-h-[220px] w-full resize-y rounded-xl border bg-background px-3 py-2.5 text-[14px] leading-[22px] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            />
          </div>
          {error && (
            <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2 text-[13px] text-red-700 dark:text-red-300">
              {error}
            </p>
          )}
        </div>
        {help && (
          <div className="min-w-0">
            <WritingAssistant name="Margin" tagline="Writing help for this message" selection={selection} respond={sampleRespond} onAccept={(text) => replace(text)} onUndo={(original) => replace(original)} className="mx-auto w-full max-w-none" />
          </div>
        )}
      </form>
    </Dialog>
  );
}
