"use client";
/** @registry part-of="template-support-inbox" */
/**
 * Pieces of the Support Inbox template: glyphs, the reply-by label, a conversation row, the thread, the composer and
 * the customer panel. The state lives in support-inbox.tsx.
 */
import { useEffect, useId, useRef, useState, type DragEvent, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type Ref } from "react";
import { Avatar } from "../../../avatar";
import { Badge } from "../../../badge";
import { Button } from "../../../button";
import { Menu, type MenuItem } from "../../../menu";
import { SegmentedControl } from "../../../segmented-control";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import type { InboxAttachment, InboxChannel, InboxConversation, InboxCustomer, InboxItem, InboxPriority, InboxSavedReply, InboxTag, InboxTeammate } from "./support-inbox-data";

export const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("shrink-0", className)}>
    <path d={d} />
  </svg>
);

export const GLYPH = {
  open: "M2.5 9.5h3l1 2h3l1-2h3M2.5 9.5 4 3.5h8l1.5 6v3h-11z",
  mine: "M8 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3 13.5c.6-2.3 2.6-3.5 5-3.5s4.4 1.2 5 3.5",
  unclaimed: "M8 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3 13.5c.6-2.3 2.6-3.5 5-3.5M11 11h3.5",
  snoozed: "M8 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM8 5.5V8.5l2 1.5M3.5 2 2 3.5M12.5 2 14 3.5",
  done: "M8 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM5.75 8.5l1.5 1.5 3-3.5",
  email: "M2.5 4h11v8h-11zM2.5 4.5 8 8.5l5.5-4",
  chat: "M3 3.5h10v7H7l-3 2.5v-2.5H3z",
  sms: "M5 1.75h6v12.5H5zM7.25 12h1.5",
  search: "M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM14 14l-3.5-3.5",
  back: "M10 3.5 5.5 8l4.5 4.5",
  chevron: "M4.5 6.5 8 10l3.5-3.5",
  panel: "M2.5 3h11v10h-11zM10 3v10",
  clip: "M10.5 5 6 9.5a1.4 1.4 0 0 0 2 2L13 6.5a2.8 2.8 0 0 0-4-4L4 7.5a4.2 4.2 0 0 0 6 6l3.5-3.5",
  quote: "M3 4h10M3 7h10M3 10h6",
  sort: "M5 3v10M2.5 10.5 5 13l2.5-2.5M11 13V3M8.5 5.5 11 3l2.5 2.5",
  filter: "M2.5 3.5h11L9.5 8.5v4l-3 1.5v-5.5z",
  tag: "M2.5 2.5h5.5l6 6-5.5 5.5-6-6zM5.5 5.5h.01",
  wrench: "M10 2.5a3.5 3.5 0 0 0-3.3 4.6L2.5 11.3l2.2 2.2 4.2-4.2A3.5 3.5 0 0 0 13.4 6l-2 .6-1.9-1.9.6-2z",
  keys: "M2 4.5h12v7H2zM4.5 7h.01M7 7h.01M9.5 7h.01M12 7h.01M5 9.5h6",
  close: "M4 4l8 8M12 4l-8 8",
  file: "M4 1.75h5.5l2.5 2.5v10H4zM9.5 1.75v2.5H12",
  plus: "M8 3v10M3 8h10",
};

export const CHANNEL_LABEL: Record<InboxChannel, string> = { email: "Email", chat: "Live chat", sms: "Text message" };
export const PRIORITY_LABEL: Record<InboxPriority, string> = { low: "Low", normal: "Normal", high: "High", urgent: "Urgent" };
const PRIORITY_DOT: Record<InboxPriority, string> = { low: "bg-muted-foreground/40", normal: "bg-sky-500", high: "bg-amber-500", urgent: "bg-red-500" };

/** "12 min late", "9 min left", "3 h 30 min left". */
export function replyByText(min: number): string {
  const abs = Math.abs(min);
  const t = abs >= 60 ? `${Math.floor(abs / 60)} h${abs % 60 ? ` ${abs % 60} min` : ""}` : `${abs} min`;
  return min < 0 ? `${t} late` : `${t} left`;
}
export function replyByTone(min: number): string {
  return min < 0 ? STATE_TEXT.failed : min <= 15 ? STATE_TEXT.blocked : "text-muted-foreground";
}
/** "6m", "2h", "1d". */
export const ageText = (m: number) => (m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 1440)}d`);
export const firstName = (name: string) => name.split(" ")[0] ?? name;

/* ── Conversation row ── */

export interface RowProps {
  conversation: InboxConversation;
  customer: InboxCustomer | undefined;
  tags: InboxTag[];
  teammates: InboxTeammate[];
  current: boolean;
  checked: boolean;
  tabStop: boolean;
  onOpen: () => void;
  onCheck: (checked: boolean) => void;
  onKeyDown: (e: ReactKeyboardEvent<HTMLButtonElement>) => void;
}

export function ConversationRow({ conversation: c, customer, tags, teammates, current, checked, tabStop, onOpen, onCheck, onKeyDown }: RowProps) {
  const last = [...c.items].reverse().find((i) => i.kind === "message");
  const who = teammates.find((t) => t.id === c.assignee);
  return (
    <div className={cn("group/row relative flex gap-2 rounded-[10px] px-2 py-2.5", current ? "bg-muted" : checked ? "bg-primary/5" : "hover:bg-muted/60")}>
      <span className={cn("absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary", !current && "hidden")} aria-hidden="true" />
      <div className="flex w-7 shrink-0 flex-col items-center gap-2 pt-0.5">
        <Avatar label={customer?.name ?? "Customer"} size="sm" decorative />
        <input
          type="checkbox"
          tabIndex={-1}
          checked={checked}
          onChange={(e) => onCheck(e.target.checked)}
          aria-label={`Select ${c.subject}`}
          className={cn("size-3.5 cursor-pointer accent-[var(--primary)]", !checked && "opacity-0 group-hover/row:opacity-100 pointer-coarse:opacity-100")}
        />
      </div>
      <button
        type="button"
        data-row={c.id}
        tabIndex={tabStop ? 0 : -1}
        aria-current={current || undefined}
        onClick={onOpen}
        onKeyDown={onKeyDown}
        className={cn("min-w-0 flex-1 rounded-[6px] text-left outline-none", focusRing)}
      >
        <span className="flex items-baseline gap-2">
          {c.unread && <span className="sr-only">Unread, </span>}
          <span className={cn("min-w-0 flex-1 truncate text-[13px]", c.unread ? "font-semibold" : "font-medium")}>{customer?.name ?? "Unknown customer"}</span>
          <span className="shrink-0 text-[11.5px] text-muted-foreground tabular-nums">{ageText(c.age)}</span>
        </span>
        <span className={cn("mt-0.5 flex items-center gap-1.5 text-[12.5px]", c.unread ? "font-medium text-foreground" : "text-foreground/85")}>
          {c.unread && <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />}
          <span className="truncate">{c.subject}</span>
        </span>
        <span className="mt-0.5 line-clamp-1 text-[12px] text-muted-foreground">{last?.text.replace(/\n+/g, " ") ?? ""}</span>
        <span className="mt-1.5 flex min-w-0 items-center gap-2 text-[11.5px] text-muted-foreground">
          <span className="inline-flex items-center gap-1" title={CHANNEL_LABEL[c.channel]}>
            {glyph(GLYPH[c.channel], "size-3.5")}
            <span className="sr-only">{CHANNEL_LABEL[c.channel]}</span>
          </span>
          {(c.priority === "high" || c.priority === "urgent") && (
            <span className="inline-flex items-center gap-1">
              <span className={cn("size-1.5 rounded-full", PRIORITY_DOT[c.priority])} aria-hidden="true" />
              {PRIORITY_LABEL[c.priority]}
            </span>
          )}
          {tags.slice(0, 1).map((t) => (
            <span key={t.id} className="truncate max-[440px]:hidden">
              {t.label}
            </span>
          ))}
          <span className="ml-auto flex shrink-0 items-center gap-1.5">
            {c.status === "snoozed" && c.wakes ? (
              <span>Back {c.wakes}</span>
            ) : c.status === "open" && c.replyBy !== undefined ? (
              <span className={cn("font-medium tabular-nums", replyByTone(c.replyBy))}>{replyByText(c.replyBy)}</span>
            ) : null}
            {who ? <Avatar label={who.name} size="xs" decorative /> : <span className="rounded-[5px] border border-dashed border-border px-1 text-[10.5px]">Nobody</span>}
          </span>
        </span>
      </button>
    </div>
  );
}

/* ── Thread ── */

/** A drawn stand-in for a shared photo: a door frame with a tape measure. */
export function PhotoArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 150" aria-hidden="true" className={cn("block h-auto w-full", className)}>
      <rect width="240" height="150" className="fill-muted" />
      <rect x="150" y="0" width="60" height="150" className="fill-foreground/[0.07]" />
      <rect x="146" y="0" width="6" height="150" className="fill-foreground/15" />
      <path d="M70 150 L84 32 Q88 18 102 20 L114 22 Q124 26 122 40 L112 150 Z" className="fill-foreground/20" />
      <rect x="128" y="36" width="9" height="114" rx="2" className="fill-amber-400/80" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={`M128 ${44 + i * 9}h${i % 2 ? 3 : 5}`} className="stroke-foreground/50" strokeWidth="1" />
      ))}
      <rect x="120" y="28" width="24" height="12" rx="3" className="fill-foreground/60" />
    </svg>
  );
}

function AttachmentView({ a, onPreview, onDark }: { a: InboxAttachment; onPreview: (a: InboxAttachment) => void; onDark?: boolean }) {
  if (a.kind === "image")
    return (
      <button type="button" onClick={() => onPreview(a)} className={cn("block w-56 max-w-full overflow-hidden rounded-[10px] border border-border bg-card text-left", focusRing)} aria-label={`Open image ${a.name}`}>
        {a.src ? (
          // eslint-disable-next-line @next/next/no-img-element -- user files and your own image URLs, not optimisable here
          <img src={a.src} alt="" className="block h-32 w-full object-cover" />
        ) : (
          <PhotoArt />
        )}
        <span className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11.5px] text-muted-foreground">
          <span className="truncate">{a.name}</span>
          <span className="shrink-0 tabular-nums">{a.size}</span>
        </span>
      </button>
    );
  return (
    <span className={cn("inline-flex max-w-full items-center gap-2 rounded-[9px] border px-2.5 py-1.5 text-[12px]", onDark ? "border-primary-foreground/25" : "border-border bg-card")}>
      {glyph(GLYPH.file, "size-3.5")}
      <span className="truncate">{a.name}</span>
      <span className="shrink-0 opacity-70 tabular-nums">{a.size}</span>
    </span>
  );
}

export function ThreadItem({ item, channel, customer, teammates, me, fresh, onPreview }: { item: InboxItem; channel: InboxChannel; customer: InboxCustomer | undefined; teammates: InboxTeammate[]; me: string; fresh: boolean; onPreview: (a: InboxAttachment) => void }) {
  const rise = fresh && "motion-safe:animate-[su-support-inbox-rise_var(--su-dur-glide,420ms)_var(--su-ease-glide,cubic-bezier(.2,.9,.25,1))_backwards]";
  if (item.kind === "event")
    return (
      <li className={cn("flex items-center gap-3 py-1 text-[11.5px] text-muted-foreground", rise)}>
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
        <span className="max-w-[75%] text-center">
          {item.text} · {item.at}
        </span>
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
      </li>
    );
  if (item.kind === "note") {
    const by = teammates.find((t) => t.id === item.by);
    return (
      <li className={cn("rounded-[12px] border border-amber-500/30 bg-amber-500/[0.07] px-3.5 py-2.5", rise)}>
        <p className="flex flex-wrap items-center gap-x-2 text-[11.5px]">
          <span className="font-medium text-amber-800 dark:text-amber-300">Team note</span>
          <span className="text-muted-foreground">
            {by?.name ?? "Teammate"}
            {by?.id === me ? " (you)" : ""} · {item.at}
          </span>
        </p>
        <p className="mt-1 text-[13px] whitespace-pre-line [overflow-wrap:anywhere]">{item.text}</p>
      </li>
    );
  }
  const mine = item.from !== "customer";
  const author = mine ? teammates.find((t) => t.id === item.from) : undefined;
  const name = mine ? (author?.name ?? "Teammate") : (customer?.name ?? "Customer");
  if (channel === "email")
    return (
      <li className={cn("rounded-[12px] border border-border bg-card px-4 py-3", rise)}>
        <div className="flex items-center gap-2.5">
          <Avatar label={name} size="sm" decorative />
          <p className="min-w-0 flex-1 truncate text-[13px] font-medium">
            {name}
            {mine && <span className="ml-1.5 font-normal text-muted-foreground">{author?.id === me ? "you" : "team"}</span>}
          </p>
          <span className="shrink-0 text-[11.5px] text-muted-foreground">{item.at}</span>
        </div>
        <p className="mt-2 text-[13px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{item.text}</p>
        {item.attachments && (
          <div className="mt-2 flex flex-wrap gap-2">
            {item.attachments.map((a) => (
              <AttachmentView key={a.id} a={a} onPreview={onPreview} />
            ))}
          </div>
        )}
      </li>
    );
  return (
    <li className={cn("flex items-end gap-2", mine && "flex-row-reverse", rise)}>
      {!mine && <Avatar label={name} size="xs" decorative />}
      <div className={cn("flex max-w-[min(78%,30rem)] flex-col gap-1", mine ? "items-end" : "items-start")}>
        <p className="px-1 text-[11px] text-muted-foreground">
          <span className="sr-only">{name}, </span>
          <span aria-hidden="true">{mine ? (author?.id === me ? "You" : firstName(name)) : firstName(name)}</span> · {item.at}
        </p>
        <p className={cn("rounded-[14px] px-3 py-2 text-[13px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]", mine ? "rounded-br-[5px] bg-primary text-primary-foreground" : "rounded-bl-[5px] bg-muted")}>{item.text}</p>
        {item.attachments?.map((a) => (
          <AttachmentView key={a.id} a={a} onPreview={onPreview} />
        ))}
      </div>
    </li>
  );
}

export function TypingBubble({ name }: { name: string }) {
  return (
    <li className="flex items-end gap-2 motion-safe:animate-[su-support-inbox-rise_var(--su-dur,200ms)_ease-out_backwards]">
      <Avatar label={name} size="xs" decorative />
      <span role="status" aria-label={`${firstName(name)} is typing`} className="inline-flex h-8 items-center gap-1 rounded-[14px] rounded-bl-[5px] bg-muted px-3">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-1.5 rounded-full bg-muted-foreground/70 motion-safe:animate-[su-support-inbox-dot_1s_ease-in-out_infinite]" style={{ animationDelay: `${i * 150}ms` }} />
        ))}
      </span>
    </li>
  );
}

/* ── Composer ── */

export interface ComposerProps {
  mode: "reply" | "note";
  onMode: (m: "reply" | "note") => void;
  value: string;
  onChange: (v: string) => void;
  files: InboxAttachment[];
  onFiles: (files: FileList) => void;
  onRemoveFile: (id: string) => void;
  onSend: () => void;
  savedReplies: InboxSavedReply[];
  onSaved: (r: InboxSavedReply) => void;
  to: string;
  channel: InboxChannel;
  textareaRef: Ref<HTMLTextAreaElement>;
}

export function Composer({ mode, onMode, value, onChange, files, onFiles, onRemoveFile, onSend, savedReplies, onSaved, to, channel, textareaRef }: ComposerProps) {
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const empty = !value.trim() && files.length === 0;
  return (
    <div className={cn("rounded-[14px] border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-colors", mode === "note" ? "border-amber-500/40 bg-amber-500/[0.05]" : "border-border")}>
      <div className="flex items-center gap-2 px-2 pt-2">
        <SegmentedControl
          size="sm"
          aria-label="Message type"
          value={mode}
          onValueChange={(v) => onMode(v as "reply" | "note")}
          options={[
            { value: "reply", label: "Reply" },
            { value: "note", label: "Team note" },
          ]}
        />
        <span className="min-w-0 truncate text-[11.5px] text-muted-foreground max-[440px]:hidden">{mode === "reply" ? `To ${to} by ${CHANNEL_LABEL[channel].toLowerCase()}` : "Only your team sees this"}</span>
      </div>
      <label htmlFor={`${id}-text`} className="sr-only">
        {mode === "reply" ? `Reply to ${to}` : "Team note"}
      </label>
      <textarea
        id={`${id}-text`}
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            if (!empty) onSend();
          }
        }}
        rows={3}
        placeholder={mode === "reply" ? `Write to ${firstName(to)}…` : "Add context for the team…"}
        className="block max-h-40 min-h-[4.5rem] w-full resize-none bg-transparent px-3.5 py-2.5 text-[13px] outline-none placeholder:text-muted-foreground/80"
      />
      {files.length > 0 && (
        <ul className="flex flex-wrap gap-1.5 px-3 pb-2" aria-label="Attached files">
          {files.map((f) => (
            <li key={f.id}>
              <Badge size="md" icon={glyph(GLYPH.file)} onRemove={() => onRemoveFile(f.id)} removeLabel={`Remove ${f.name}`}>
                {f.name}
              </Badge>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-1 border-t border-border/70 px-2 py-1.5">
        <Menu
          aria-label="Quick replies"
          trigger={
            <Button variant="ghost" size="sm" icon={glyph(GLYPH.quote)}>
              <span className="max-[440px]:sr-only">Quick replies</span>
            </Button>
          }
          items={savedReplies.map((r) => ({ id: r.id, label: r.label, description: r.text.replace("{first}", firstName(to)).slice(0, 64) + "…" }))}
          onSelect={(item) => {
            const r = savedReplies.find((x) => x.id === item.id);
            if (r) onSaved(r);
          }}
          width={300}
          side="top"
        />
        <Button variant="ghost" size="sm" icon={glyph(GLYPH.clip)} onClick={() => fileRef.current?.click()}>
          <span className="max-[440px]:sr-only">Attach</span>
        </Button>
        <input
          ref={fileRef}
          type="file"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            if (e.target.files?.length) onFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <span className="ml-auto mr-1 hidden text-[11px] text-muted-foreground sm:inline">⌘ Enter</span>
        <Button size="sm" onClick={onSend} disabled={empty} variant={mode === "note" ? "secondary" : "primary"}>
          {mode === "reply" ? "Send" : "Add note"}
        </Button>
      </div>
    </div>
  );
}

/** Files dropped anywhere on the conversation. */
export function useFileDrop(onFiles: (f: FileList) => void) {
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  const has = (e: DragEvent) => Array.from(e.dataTransfer.types).includes("Files");
  return {
    over,
    handlers: {
      onDragEnter: (e: DragEvent) => {
        if (!has(e)) return;
        depth.current += 1;
        setOver(true);
      },
      onDragOver: (e: DragEvent) => {
        if (has(e)) e.preventDefault();
      },
      onDragLeave: (e: DragEvent) => {
        if (!has(e)) return;
        depth.current = Math.max(0, depth.current - 1);
        if (!depth.current) setOver(false);
      },
      onDrop: (e: DragEvent) => {
        if (!has(e)) return;
        e.preventDefault();
        depth.current = 0;
        setOver(false);
        if (e.dataTransfer.files.length) onFiles(e.dataTransfer.files);
      },
    },
  };
}

/* ── Customer panel ── */

function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="border-t border-border/70 px-4 py-3.5 first:border-t-0">
      <div className="mb-2 flex min-h-6 items-center justify-between gap-2">
        <h3 className="text-[12px] font-medium text-muted-foreground">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-0.5 text-[12.5px]">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-right">{children}</dd>
    </div>
  );
}

const money = (n: number) => (n ? `€${n}` : "Free");

export interface CustomerPanelProps {
  conversation: InboxConversation;
  customer: InboxCustomer | undefined;
  tags: InboxTag[];
  onPriority: (p: InboxPriority) => void;
  onAddTag: (id: string) => void;
  onRemoveTag: (id: string) => void;
}

export function CustomerPanel({ conversation: c, customer, tags, onPriority, onAddTag, onRemoveTag }: CustomerPanelProps) {
  const onIt = tags.filter((t) => c.tags.includes(t.id));
  const rest: MenuItem[] = tags.filter((t) => !c.tags.includes(t.id)).map((t) => ({ id: t.id, label: t.label }));
  // A removed tag's button and the Tag menu (once every tag is on) unmount: focus moves to a neighbour that stays.
  const rootRef = useRef<HTMLDivElement>(null);
  const focusNext = useRef<string | null>(null);
  useEffect(() => {
    const css = focusNext.current;
    if (!css) return;
    focusNext.current = null;
    rootRef.current?.querySelector<HTMLElement>(css)?.focus();
  });
  const removeSel = (t: InboxTag) => `button[aria-label=${JSON.stringify(`Remove tag ${t.label}`)}]`;
  const addTag = (id: string) => {
    const t = tags.find((x) => x.id === id);
    if (rest.length === 1 && t) focusNext.current = removeSel(t);
    onAddTag(id);
  };
  const removeTag = (t: InboxTag) => {
    const at = onIt.indexOf(t);
    const next = onIt[at + 1] ?? onIt[at - 1];
    focusNext.current = next ? removeSel(next) : "[data-tag-add]";
    onRemoveTag(t.id);
  };
  if (!customer) return <p className="p-4 text-[13px] text-muted-foreground">No customer record.</p>;
  return (
    <div ref={rootRef} className="text-[13px]">
      <div className="flex items-center gap-3 px-4 pt-4 pb-3">
        <Avatar label={customer.name} size="lg" decorative />
        <div className="min-w-0">
          <p className="truncate font-semibold">{customer.name}</p>
          <p className="truncate text-[12px] text-muted-foreground">{customer.email}</p>
          <p className="text-[12px] text-muted-foreground">
            {customer.city} · {customer.localTime} there
          </p>
        </div>
      </div>
      <Section title="Bike and plan">
        <dl>
          <Fact label="Bike">{customer.bike}</Fact>
          <Fact label="Plan">{customer.plan}</Fact>
          <Fact label="Monthly">{money(customer.monthly)}</Fact>
          <Fact label="Next charge">{customer.nextCharge}</Fact>
          <Fact label="Deposit held">€{customer.deposit}</Fact>
          <Fact label="Rider since">{customer.since}</Fact>
          {customer.phone && <Fact label="Phone">{customer.phone}</Fact>}
        </dl>
      </Section>
      <Section title="Priority">
        <SegmentedControl
          size="sm"
          aria-label="Priority"
          value={c.priority}
          onValueChange={(v) => onPriority(v as InboxPriority)}
          className="w-full"
          options={(["low", "normal", "high", "urgent"] as const).map((p) => ({ value: p, label: PRIORITY_LABEL[p] }))}
        />
      </Section>
      <Section
        title="Tags"
        action={
          rest.length > 0 ? (
            <Menu aria-label="Add a tag" trigger={<Button data-tag-add="" variant="ghost" size="xs" icon={glyph(GLYPH.plus)}>Tag</Button>} items={rest} onSelect={(i) => addTag(i.id)} align="end" />
          ) : undefined
        }
      >
        {onIt.length ? (
          <ul className="flex flex-wrap gap-1.5" aria-label="Tags on this conversation">
            {onIt.map((t) => (
              <li key={t.id}>
                <Badge tone={t.tone} dot onRemove={() => removeTag(t)} removeLabel={`Remove tag ${t.label}`}>
                  {t.label}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[12.5px] text-muted-foreground">No tags yet.</p>
        )}
      </Section>
      {customer.repair && (
        <Section title="Workshop repair">
          <p className="flex items-center gap-2 text-[12.5px]">
            {glyph(GLYPH.wrench, "size-3.5 text-muted-foreground")}
            <span className="font-medium tabular-nums">{customer.repair.id}</span>
          </p>
          <p className="mt-1 text-[12.5px]">{customer.repair.title}</p>
          <ol className="mt-2.5 grid grid-cols-4 gap-1" aria-label={`Repair progress: ${customer.repair.stages[customer.repair.stage]}`}>
            {customer.repair.stages.map((s, i) => (
              <li key={s} className="min-w-0">
                <span className={cn("block h-1 rounded-full", i <= customer.repair!.stage ? "bg-primary" : "bg-muted")} aria-hidden="true" />
                <span className={cn("mt-1 block text-[10.5px] leading-tight", i === customer.repair!.stage ? "font-medium text-foreground" : "text-muted-foreground")}>
                  {s}
                  {i === customer.repair!.stage && <span className="sr-only"> (now)</span>}
                </span>
              </li>
            ))}
          </ol>
        </Section>
      )}
      <Section title="Earlier conversations">
        {customer.earlier.length ? (
          <ul className="space-y-1.5">
            {customer.earlier.map((e) => (
              <li key={e.id} className="flex items-baseline justify-between gap-3 text-[12.5px]">
                <span className="min-w-0 truncate">{e.subject}</span>
                <span className="shrink-0 text-[11.5px] text-muted-foreground">{e.when}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[12.5px] text-muted-foreground">First conversation with this rider.</p>
        )}
      </Section>
    </div>
  );
}
