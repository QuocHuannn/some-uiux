"use client";
/** @registry name="template-support-inbox" type="block" title="Support Inbox" description="A shared support inbox on the App Shell: views and teammates with their load in the sidebar, a conversation list with search, channel and sort menus and bulk selection, the open conversation as email cards or chat bubbles with team notes and shared photos, a composer for replies, notes, quick replies and dropped files, and the customer's bike, plan, priority, tags and workshop repair beside it. Assign, snooze and mark done from buttons or J, K, E, H, A and X, and undo any move from the toast." */

/**
 * SupportInboxTemplate: a team inbox for customer conversations. Every move (assign, snooze, done, reopen, priority,
 * tags) goes through one `move` function that offers Undo in a toast; replies and notes append to the thread, and a
 * chat with a `script` answers back after a short typing indicator (a stand-in for your live channel).
 *
 * Panes: from 1280px list, conversation and customer panel side by side (the panel can be hidden); from 768px list and
 * conversation, with the customer in a sheet; below that one pane at a time with Back. Keys while focus is in the
 * inbox and not in a field: J / K next and previous, E done or reopen, H snooze for three hours, A assign to me,
 * X select, R reply, N note, / search, ? the list of keys, Escape clears the selection (or goes back on a phone).
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { AppShell, type AppShellGroup } from "../../app-shell/app-shell";
import type { SidebarNode } from "../../sidebar/sidebar-utils";
import { Avatar } from "../../../avatar";
import { Button } from "../../../button";
import { Dialog } from "../../../dialog";
import { Menu, type MenuItem } from "../../../menu";
import { Sheet } from "../../../sheet";
import { Switch } from "../../../switch";
import { ToastProvider, useToast } from "../../../toast";
import { MotionStyle, RowShell, prefersReducedMotion, useMotionList } from "@/lib/some-uiux/motion";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import {
  SAMPLE_CONVERSATIONS,
  SAMPLE_CUSTOMERS,
  SAMPLE_SAVED_REPLIES,
  SAMPLE_TAGS,
  SAMPLE_TEAMMATES,
  SAMPLE_WORKSPACE,
  type InboxAttachment,
  type InboxChannel,
  type InboxConversation,
  type InboxCustomer,
  type InboxItem,
  type InboxSavedReply,
  type InboxTag,
  type InboxTeammate,
} from "./support-inbox-data";
import { CHANNEL_LABEL, Composer, ConversationRow, CustomerPanel, GLYPH, PhotoArt, PRIORITY_LABEL, ThreadItem, TypingBubble, firstName, glyph, useFileDrop } from "./support-inbox-parts";

export * from "./support-inbox-data";

export type InboxView = "open" | "mine" | "unclaimed" | "snoozed" | "done" | `team:${string}`;

export interface SupportInboxTemplateProps {
  conversations?: InboxConversation[];
  customers?: InboxCustomer[];
  /** The first one is you unless `me` is set. */
  teammates?: InboxTeammate[];
  tags?: InboxTag[];
  savedReplies?: InboxSavedReply[];
  /** Teammate id of the person using the inbox: Mine, A and replies. */
  me?: string;
  workspace?: string;
  defaultView?: InboxView;
  /** The conversation open at first. Default: the first one in the view. */
  defaultOpen?: string;
  /** Called with every conversation after each move, reply, note, read or undo. */
  onConversationsChange?: (conversations: InboxConversation[]) => void;
  /** Called with each reply (not notes) you send. */
  onSend?: (conversation: InboxConversation, text: string, files: InboxAttachment[]) => void;
  /** "page": the window scrolls; "fill" (default): the inbox fills its parent, which needs a height. */
  layout?: "page" | "fill";
  /** Inside another page: no main landmark of its own. */
  embedded?: boolean;
  labelPrefix?: string;
  className?: string;
}

type Mode = "wide" | "split" | "phone";
const WIDE = "(min-width: 1280px)";
const SPLIT = "(min-width: 768px)";
const subscribe = (cb: () => void) => {
  const a = matchMedia(WIDE);
  const b = matchMedia(SPLIT);
  a.addEventListener("change", cb);
  b.addEventListener("change", cb);
  return () => {
    a.removeEventListener("change", cb);
    b.removeEventListener("change", cb);
  };
};
const readMode = (): Mode => (matchMedia(WIDE).matches ? "wide" : matchMedia(SPLIT).matches ? "split" : "phone");

const VIEWS: { id: InboxView; label: string; icon: string }[] = [
  { id: "open", label: "Open", icon: GLYPH.open },
  { id: "mine", label: "Mine", icon: GLYPH.mine },
  { id: "unclaimed", label: "Unclaimed", icon: GLYPH.unclaimed },
  { id: "snoozed", label: "Snoozed", icon: GLYPH.snoozed },
  { id: "done", label: "Done", icon: GLYPH.done },
];

const SNOOZES = [
  { id: "3h", label: "For 3 hours", wakes: "1:15 PM" },
  { id: "eod", label: "Until 5 PM", wakes: "5:00 PM" },
  { id: "tmr", label: "Tomorrow morning", wakes: "Fri 8:00 AM" },
  { id: "mon", label: "Next Monday", wakes: "Mon 8:00 AM" },
];

type Sort = "recent" | "due" | "oldest";
const SORTS: { id: Sort; label: string }[] = [
  { id: "recent", label: "Latest message" },
  { id: "due", label: "Answer soonest" },
  { id: "oldest", label: "Waiting longest" },
];

function inView(c: InboxConversation, view: InboxView, me: string): boolean {
  if (view === "snoozed") return c.status === "snoozed";
  if (view === "done") return c.status === "done";
  if (c.status !== "open") return false;
  if (view === "mine") return c.assignee === me;
  if (view === "unclaimed") return !c.assignee;
  if (view.startsWith("team:")) return c.assignee === view.slice(5);
  return true;
}

export function SupportInboxTemplate(props: SupportInboxTemplateProps) {
  return (
    <ToastProvider>
      <SupportInbox {...props} />
    </ToastProvider>
  );
}

let fresh = 0;
const newId = (p: string) => `${p}-new-${++fresh}`;

function SupportInbox({
  conversations: initial = SAMPLE_CONVERSATIONS,
  customers = SAMPLE_CUSTOMERS,
  teammates = SAMPLE_TEAMMATES,
  tags = SAMPLE_TAGS,
  savedReplies = SAMPLE_SAVED_REPLIES,
  me: meProp,
  workspace = SAMPLE_WORKSPACE,
  defaultView = "open",
  defaultOpen,
  onConversationsChange,
  onSend,
  layout = "fill",
  embedded,
  labelPrefix,
  className,
}: SupportInboxTemplateProps) {
  const toast = useToast();
  const uid = useId();
  const me = meProp ?? teammates[0]?.id ?? "";
  const meMate = teammates.find((t) => t.id === me);
  const mode = useSyncExternalStore(subscribe, readMode, () => "wide" as Mode);

  // The first conversation opens read, like any other you open.
  const [firstOpen] = useState(() => defaultOpen ?? [...initial].filter((c) => inView(c, defaultView, me)).sort((a, b) => a.age - b.age)[0]?.id ?? null);
  const [convs, setConvs] = useState(() => initial.map((c) => (c.id === firstOpen && c.unread ? { ...c, unread: false } : c)));
  const convsRef = useRef(convs);
  const [view, setView] = useState<InboxView>(defaultView);
  const [query, setQuery] = useState("");
  const [channel, setChannel] = useState<InboxChannel | "all">("all");
  const [sort, setSort] = useState<Sort>("recent");
  const [openId, setOpenId] = useState<string | null>(firstOpen);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [pane, setPane] = useState<"list" | "thread">(defaultOpen ? "thread" : "list");
  const [panel, setPanel] = useState(true);
  const [sheet, setSheet] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const [available, setAvailable] = useState(true);
  const [typing, setTyping] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, { reply: string; note: string; mode: "reply" | "note"; files: InboxAttachment[] }>>({});
  const [preview, setPreview] = useState<InboxAttachment | null>(null);
  const [announce, setAnnounce] = useState("");
  const [fade, setFade] = useState(0);

  const listRef = useRef<HTMLUListElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const emptyRef = useRef<HTMLParagraphElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  /** Set by the bulk bar's menus: their items live in a popup outside the bar. */
  const barAction = useRef(false);
  const focusAfter = useRef<{ row?: string; heading?: boolean; empty?: boolean; composer?: boolean; search?: boolean } | null>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const urls = useRef(new Set<string>());
  const scriptAt = useRef(new Map<string, number>());
  const mounted = useRef(false);
  const openIdRef = useRef(openId);
  useEffect(() => {
    openIdRef.current = openId;
  }, [openId]);

  useEffect(() => {
    const t = timers.current;
    const u = urls.current;
    return () => {
      t.forEach(clearTimeout);
      u.forEach((x) => URL.revokeObjectURL(x));
    };
  }, []);

  // Keep the latest list for undo snapshots and report changes (not the first render).
  useEffect(() => {
    convsRef.current = convs;
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    onConversationsChange?.(convs);
  }, [convs, onConversationsChange]);

  const customerOf = useCallback((c: InboxConversation | undefined) => customers.find((x) => x.id === c?.customer), [customers]);
  const later = (fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = convs.filter((c) => {
      if (!inView(c, view, me)) return false;
      if (channel !== "all" && c.channel !== channel) return false;
      if (!q) return true;
      const cu = customers.find((x) => x.id === c.customer);
      return [c.subject, c.ref, cu?.name ?? "", cu?.email ?? "", ...c.items.map((i) => i.text)].some((s) => s.toLowerCase().includes(q));
    });
    const due = (c: InboxConversation) => c.replyBy ?? Number.MAX_SAFE_INTEGER;
    return [...list].sort((a, b) => (sort === "due" ? due(a) - due(b) : sort === "oldest" ? b.age - a.age : a.age - b.age));
  }, [convs, view, channel, query, sort, me, customers]);
  const rows = useMotionList(visible, (c) => c.id);

  const open = convs.find((c) => c.id === openId);
  const openCustomer = customerOf(open);
  const counts = useMemo(() => {
    const n = (v: InboxView) => convs.filter((c) => inView(c, v, me)).length;
    return { open: n("open"), mine: n("mine"), unclaimed: n("unclaimed"), snoozed: n("snoozed"), done: n("done") };
  }, [convs, me]);

  // Focus requests from moves and pane changes land after the commit that renders their target.
  useEffect(() => {
    const f = focusAfter.current;
    if (!f) return;
    focusAfter.current = null;
    if (f.row) listRef.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(f.row)}"]`)?.focus();
    else if (f.empty) emptyRef.current?.focus();
    else if (f.heading) headingRef.current?.focus();
    else if (f.composer) composerRef.current?.focus();
    else if (f.search) searchRef.current?.focus();
  });

  // Keep the thread at its newest message.
  const itemCount = open?.items.length ?? 0;
  const lastOpen = useRef<string | null>(null);
  useEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    const same = lastOpen.current === openId;
    lastOpen.current = openId;
    el.scrollTo({ top: el.scrollHeight, behavior: same && !prefersReducedMotion() ? "smooth" : "auto" });
  }, [openId, itemCount, typing]);

  const say = (text: string) => setAnnounce((a) => (a === text ? `${text}\u00a0` : text));

  /** Open a conversation and mark it read. `how` picks the motion: pointer selections crossfade, keys switch at once. */
  const openConversation = (id: string, how: "pointer" | "key", focus?: "heading" | "row") => {
    if (how === "pointer" && id !== openId) setFade((n) => n + 1);
    setOpenId(id);
    setConvs((cs) => cs.map((c) => (c.id === id && c.unread ? { ...c, unread: false } : c)));
    if (mode === "phone") {
      setPane("thread");
      focusAfter.current = { heading: true };
    } else if (focus === "heading") focusAfter.current = { heading: true };
    else if (focus === "row") focusAfter.current = { row: id };
  };

  /**
   * Apply a change to some conversations, offer Undo, and when the open one leaves the view, open its neighbour.
   * Focus follows to the neighbour's row when it was in the list, else stays where it is (the buttons stay mounted).
   */
  const move = (ids: string[], patch: (c: InboxConversation) => Partial<InboxConversation>, title: string) => {
    if (!ids.length) return;
    const before = convsRef.current;
    const next = before.map((c) => (ids.includes(c.id) ? { ...c, ...patch(c) } : c));
    setConvs(next);
    const inList = !!listRef.current?.contains(document.activeElement);
    // A move from the bulk bar clears the selection, which unmounts the bar: focus lands on a row (or the empty state).
    const fromBar = barAction.current || !!barRef.current?.contains(document.activeElement);
    barAction.current = false;
    const leaving = visible.filter((c) => ids.includes(c.id) && !inView(next.find((x) => x.id === c.id)!, view, me));
    if (openId && leaving.some((c) => c.id === openId)) {
      const at = visible.findIndex((c) => c.id === openId);
      const stay = visible.filter((c) => !leaving.includes(c));
      const neighbour = visible.slice(at + 1).find((c) => stay.includes(c)) ?? [...visible.slice(0, at)].reverse().find((c) => stay.includes(c));
      setOpenId(neighbour?.id ?? null);
      if (mode === "phone") {
        setPane("list");
        focusAfter.current = neighbour ? { row: neighbour.id } : { empty: true };
      } else if (inList || !neighbour) focusAfter.current = neighbour ? { row: neighbour.id } : { empty: true };
    } else if (inList) {
      const stay = visible.filter((c) => !leaving.includes(c));
      const target = stay.find((c) => c.id === (document.activeElement as HTMLElement | null)?.dataset.row) ?? stay[0];
      focusAfter.current = target ? { row: target.id } : { empty: true };
    }
    if (fromBar && !focusAfter.current && [...checked].every((id) => ids.includes(id))) {
      const stay = visible.filter((c) => !leaving.includes(c));
      const target = stay.find((c) => ids.includes(c.id)) ?? stay[0];
      focusAfter.current = target ? { row: target.id } : { empty: true };
    }
    setChecked((s) => {
      if (!s.size) return s;
      const n = new Set(s);
      ids.forEach((id) => n.delete(id));
      return n;
    });
    say(title);
    toast({
      title,
      tone: "neutral",
      action: {
        label: "Undo",
        onClick: () => {
          setConvs((cs) =>
            cs.map((c) => {
              const b = before.find((x) => x.id === c.id);
              return b && ids.includes(c.id) ? { ...c, status: b.status, assignee: b.assignee, wakes: b.wakes, replyBy: b.replyBy, priority: b.priority, tags: b.tags } : c;
            }),
          );
          say("Undone.");
        },
      },
    });
  };

  const targets = () => (checked.size ? [...checked] : openId ? [openId] : []);
  const subjectOf = (ids: string[]) => (ids.length === 1 ? `“${convs.find((c) => c.id === ids[0])?.subject ?? ""}”` : `${ids.length} conversations`);
  const markDone = (ids = targets()) => {
    if (!ids.length) return;
    const reopen = ids.every((id) => convs.find((c) => c.id === id)?.status !== "open");
    move(ids, () => (reopen ? { status: "open", wakes: undefined } : { status: "done", wakes: undefined, replyBy: undefined }), reopen ? `Reopened ${subjectOf(ids)}` : `Marked ${subjectOf(ids)} done`);
  };
  const snooze = (s: (typeof SNOOZES)[number], ids = targets()) => move(ids, () => ({ status: "snoozed", wakes: s.wakes }), `Snoozed ${subjectOf(ids)} until ${s.wakes}`);
  const assign = (who: string | null, ids = targets()) => {
    const name = who === me ? "you" : (teammates.find((t) => t.id === who)?.name ?? "nobody");
    move(ids, () => ({ assignee: who }), who ? `Assigned ${subjectOf(ids)} to ${name}` : `Unassigned ${subjectOf(ids)}`);
  };

  const draft = (openId && drafts[openId]) || { reply: "", note: "", mode: "reply" as const, files: [] };
  const setDraft = (patch: Partial<typeof draft>) => openId && setDrafts((d) => ({ ...d, [openId]: { ...draft, ...d[openId], ...patch } }));

  const addFiles = (list: FileList) => {
    const added: InboxAttachment[] = Array.from(list).map((f) => {
      const image = f.type.startsWith("image/");
      const src = image ? URL.createObjectURL(f) : undefined;
      if (src) urls.current.add(src);
      return { id: newId("f"), name: f.name, size: f.size >= 1048576 ? `${(f.size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(f.size / 1024))} KB`, kind: image ? "image" : "file", src, alt: "" };
    });
    setDraft({ files: [...draft.files, ...added] });
    say(`${added.length === 1 ? added[0]!.name : `${added.length} files`} attached.`);
  };

  const send = () => {
    if (!open) return;
    const text = (draft.mode === "reply" ? draft.reply : draft.note).trim();
    if (!text && !draft.files.length) return;
    const item: InboxItem =
      draft.mode === "reply" ? { id: newId("m"), kind: "message", from: me, text, at: "Just now", attachments: draft.files.length ? draft.files : undefined } : { id: newId("n"), kind: "note", by: me, text: draft.files.length ? `${text}\n${draft.files.map((f) => `📎 ${f.name}`).join("\n")}`.trim() : text, at: "Just now" };
    const id = open.id;
    setConvs((cs) => cs.map((c) => (c.id === id ? { ...c, items: [...c.items, item], ...(draft.mode === "reply" ? { replyBy: undefined, unread: false, age: 0 } : {}) } : c)));
    setDraft(draft.mode === "reply" ? { reply: "", files: [] } : { note: "", files: [] });
    // Send / Add note disables once the field is empty: keep the writer in the field.
    focusAfter.current = { composer: true };
    if (draft.mode === "reply") {
      onSend?.(open, text, draft.files);
      say(`Reply sent to ${firstName(openCustomer?.name ?? "the customer")}.`);
      // A chat with a script answers back: the stand-in for your live channel.
      const at = scriptAt.current.get(id) ?? 0;
      const line = open.channel === "chat" && open.status === "open" ? open.script?.[at] : undefined;
      if (line) {
        scriptAt.current.set(id, at + 1);
        const reduced = prefersReducedMotion();
        later(() => setTyping(id), reduced ? 300 : 1100);
        later(
          () => {
            setTyping((t) => (t === id ? null : t));
            setConvs((cs) => cs.map((c) => (c.id === id ? { ...c, items: [...c.items, { id: newId("m"), kind: "message", from: "customer", text: line, at: "Just now" }], unread: c.id !== openIdRef.current, age: 0, replyBy: 15 } : c)));
            say(`${firstName(customers.find((x) => x.id === open.customer)?.name ?? "The customer")} replied.`);
          },
          reduced ? 900 : 3200,
        );
      }
    } else say("Note added for the team.");
  };

  const step = (dir: 1 | -1, focusRow: boolean) => {
    if (!visible.length) return;
    const at = visible.findIndex((c) => c.id === openId);
    const next = visible[Math.min(visible.length - 1, Math.max(0, at < 0 ? 0 : at + dir))];
    if (next) openConversation(next.id, "key", focusRow ? "row" : undefined);
  };

  const onRowKey = (e: ReactKeyboardEvent<HTMLButtonElement>, id: string) => {
    const at = visible.findIndex((c) => c.id === id);
    const to = e.key === "ArrowDown" ? at + 1 : e.key === "ArrowUp" ? at - 1 : e.key === "Home" ? 0 : e.key === "End" ? visible.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    e.stopPropagation();
    const next = visible[Math.max(0, Math.min(visible.length - 1, to))];
    if (!next) return;
    if (mode === "phone") listRef.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(next.id)}"]`)?.focus();
    else openConversation(next.id, "key", "row");
  };

  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement;
    const field = t.closest("input, textarea, select, [contenteditable='true'], [role='menu'], [role='listbox'], dialog");
    if (e.key === "Escape") {
      if (field && t.matches("input[type='search']") && query) {
        setQuery("");
        e.preventDefault();
        return;
      }
      if (field) return;
      if (checked.size) {
        if (barRef.current?.contains(t)) focusAfter.current = { search: true };
        setChecked(new Set());
        say("Selection cleared.");
        e.preventDefault();
      } else if (mode === "phone" && pane === "thread") {
        e.preventDefault();
        back();
      }
      return;
    }
    if (field) return;
    const k = e.key.toLowerCase();
    const inList = !!listRef.current?.contains(t);
    const run: Record<string, () => void> = {
      j: () => step(1, inList),
      k: () => step(-1, inList),
      e: () => markDone(),
      h: () => snooze(SNOOZES[0]!),
      a: () => assign(me),
      x: () => {
        if (!openId) return;
        const on = !checked.has(openId);
        setChecked((s) => {
          const n = new Set(s);
          if (on) n.add(openId);
          else n.delete(openId);
          return n;
        });
        say(on ? "Selected." : "Unselected.");
      },
      r: () => {
        if (!open || open.status === "done") return;
        setDraft({ mode: "reply" });
        if (mode === "phone") setPane("thread");
        focusAfter.current = { composer: true };
      },
      n: () => {
        if (!open || open.status === "done") return;
        setDraft({ mode: "note" });
        if (mode === "phone") setPane("thread");
        focusAfter.current = { composer: true };
      },
      "/": () => {
        if (mode === "phone") setPane("list");
        searchRef.current?.focus();
      },
      "?": () => setKeysOpen(true),
    };
    const fn = run[e.key === "?" ? "?" : k];
    if (!fn) return;
    e.preventDefault();
    fn();
  };

  const back = () => {
    setPane("list");
    focusAfter.current = openId && visible.some((c) => c.id === openId) ? { row: openId } : visible[0] ? { row: visible[0].id } : { empty: true };
  };

  /* ── Sidebar ── */
  const nav: SidebarNode[] = VIEWS.map((v) => ({ id: v.id, label: v.label, href: `#/${v.id}`, icon: glyph(v.icon), count: v.id === "done" ? undefined : counts[v.id as keyof typeof counts] }));
  const team: AppShellGroup = {
    id: "team",
    label: "Team",
    collapsible: false,
    items: teammates.map((t) => {
      const load = convs.filter((c) => c.status === "open" && c.assignee === t.id).length;
      return {
        id: `team:${t.id}`,
        label: t.id === me ? `${t.name} (you)` : t.name,
        href: `#/team/${t.id}`,
        icon: <Avatar label={t.name} size="xs" decorative />,
        mark: t.away ? (
          <span className="text-[11px] text-muted-foreground">{t.away}</span>
        ) : (
          <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums" title={`${load} of ${t.capacity} open`}>
            <span className="relative h-1 w-8 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <span className="absolute inset-y-0 left-0 rounded-full bg-primary/70 transition-[width] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none" style={{ width: `${Math.min(100, (load / t.capacity) * 100)}%` }} />
            </span>
            <span className="sr-only">
              , {load} of {t.capacity} open
            </span>
            <span aria-hidden="true">{load}</span>
          </span>
        ),
      };
    }),
  };

  const changeView = (v: InboxView) => {
    setView(v);
    setChecked(new Set());
    const first = convsRef.current.find((c) => inView(c, v, me));
    if (mode !== "phone") setOpenId((cur) => (cur && convsRef.current.find((c) => c.id === cur && inView(c, v, me)) ? cur : (first?.id ?? null)));
    else setPane("list");
    const label = v.startsWith("team:") ? (teammates.find((t) => `team:${t.id}` === v)?.name ?? "Teammate") : VIEWS.find((x) => x.id === v)?.label;
    say(`${label}: ${convsRef.current.filter((c) => inView(c, v, me)).length} conversations.`);
  };

  const viewLabel = view.startsWith("team:") ? (teammates.find((t) => `team:${t.id}` === view)?.name ?? "Team") : (VIEWS.find((x) => x.id === view)?.label ?? "Open");
  const allChecked = visible.length > 0 && visible.every((c) => checked.has(c.id));
  const someChecked = !allChecked && visible.some((c) => checked.has(c.id));
  const tabStop = visible.some((c) => c.id === openId) ? openId : (visible[0]?.id ?? null);
  const drop = useFileDrop(addFiles);

  const assignItems: MenuItem[] = [
    ...teammates.map((t) => ({ id: t.id, label: t.id === me ? `${t.name} (you)` : t.name, description: t.away, icon: <Avatar label={t.name} size="xs" decorative />, kind: "radio" as const, checked: !checked.size && open?.assignee === t.id })),
    { id: "__none", label: "Nobody", kind: "radio" as const, checked: !checked.size && !!open && !open.assignee },
  ];
  const onAssign = (item: MenuItem, ids?: string[]) => assign(item.id === "__none" ? null : item.id, ids);
  const snoozeItems: MenuItem[] = SNOOZES.map((s) => ({ id: s.id, label: s.label, shortcut: s.id === "3h" ? "H" : undefined, trailing: <span className="text-[11.5px] text-muted-foreground">{s.wakes}</span> }));

  /* ── Panes ── */
  const list = (
    <section aria-label={`${viewLabel} conversations`} className={cn("flex min-h-0 min-w-0 flex-col", mode === "phone" ? "flex-1" : "w-[min(340px,40%)] shrink-0 border-r border-border")}>
      <div className="space-y-2 border-b border-border/70 p-3">
        <div className="flex items-center gap-2">
          <h1 className="min-w-0 flex-1 truncate text-[15px] font-semibold">
            {viewLabel} <span className="font-normal text-muted-foreground tabular-nums">{visible.length}</span>
          </h1>
          <Menu
            aria-label="Channel"
            align="end"
            trigger={
              <Button variant="ghost" size="sm" icon={glyph(GLYPH.filter)} aria-label={`Channel: ${channel === "all" ? "all" : CHANNEL_LABEL[channel]}`}>
                <span className="max-[440px]:hidden">{channel === "all" ? "Channels" : CHANNEL_LABEL[channel]}</span>
              </Button>
            }
            items={[{ id: "all", label: "Every channel" }, ...(["email", "chat", "sms"] as const).map((c) => ({ id: c, label: CHANNEL_LABEL[c], icon: glyph(GLYPH[c]) }))].map((i) => ({ ...i, kind: "radio" as const, checked: channel === i.id }))}
            onSelect={(i) => setChannel(i.id as InboxChannel | "all")}
          />
          <Menu
            aria-label="Sort"
            align="end"
            trigger={<Button variant="ghost" size="sm" icon={glyph(GLYPH.sort)} aria-label={`Sort: ${SORTS.find((s) => s.id === sort)?.label}`} />}
            items={SORTS.map((s) => ({ id: s.id, label: s.label, kind: "radio" as const, checked: sort === s.id }))}
            onSelect={(i) => setSort(i.id as Sort)}
          />
        </div>
        {checked.size ? (
          <div ref={barRef} className="flex h-8 items-center gap-1.5" role="toolbar" aria-label="Selected conversations">
            <input
              type="checkbox"
              aria-label={allChecked ? "Unselect all" : "Select all"}
              checked={allChecked}
              ref={(el) => {
                if (el) el.indeterminate = someChecked;
              }}
              onChange={() => {
                if (allChecked) focusAfter.current = { search: true };
                setChecked(allChecked ? new Set() : new Set(visible.map((c) => c.id)));
              }}
              className={cn("ml-1 size-3.5 cursor-pointer accent-[var(--primary)]", focusRing)}
            />
            <span className="mr-auto text-[12.5px] tabular-nums">{checked.size} selected</span>
            <Button size="xs" variant="secondary" onClick={() => markDone()}>
              {[...checked].every((id) => convs.find((c) => c.id === id)?.status !== "open") ? "Reopen" : "Done"}
            </Button>
            <Menu aria-label="Snooze selected" align="end" trigger={<Button size="xs" variant="secondary">Snooze</Button>} items={snoozeItems} onSelect={(i) => ((barAction.current = true), snooze(SNOOZES.find((s) => s.id === i.id)!))} />
            <Menu aria-label="Assign selected" align="end" trigger={<Button size="xs" variant="secondary">Assign</Button>} items={assignItems} onSelect={(i) => ((barAction.current = true), onAssign(i))} />
            <Button
              size="xs"
              variant="ghost"
              icon={glyph(GLYPH.close)}
              aria-label="Clear selection"
              onClick={() => {
                setChecked(new Set());
                focusAfter.current = { search: true };
              }}
            />
          </div>
        ) : (
          <label className="flex h-8 items-center gap-2 rounded-[9px] border border-border bg-background px-2.5 focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ring">
            {glyph(GLYPH.search, "size-3.5 text-muted-foreground")}
            <span className="sr-only">Search conversations</span>
            <input ref={searchRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search people, subjects, messages" className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/80 [&::-webkit-search-cancel-button]:hidden" />
            <kbd className="hidden rounded border border-border px-1 text-[10.5px] text-muted-foreground sm:inline">/</kbd>
          </label>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
        {visible.length ? (
          <ul ref={listRef} aria-label="Conversations" className="space-y-0.5">
            {rows.map((r) => {
              const c = r.item;
              return (
                <RowShell key={r.key} row={r} inert={r.exiting || undefined}>
                  <ConversationRow
                    conversation={c}
                    customer={customers.find((x) => x.id === c.customer)}
                    tags={tags.filter((t) => c.tags.includes(t.id))}
                    teammates={teammates}
                    current={c.id === openId && mode !== "phone"}
                    checked={checked.has(c.id)}
                    tabStop={c.id === tabStop}
                    onOpen={() => openConversation(c.id, "pointer", mode === "phone" ? "heading" : undefined)}
                    onCheck={(on) =>
                      setChecked((s) => {
                        const n = new Set(s);
                        if (on) n.add(c.id);
                        else n.delete(c.id);
                        return n;
                      })
                    }
                    onKeyDown={(e) => onRowKey(e, c.id)}
                  />
                </RowShell>
              );
            })}
          </ul>
        ) : (
          <div className="px-4 py-10 text-center">
            <p ref={emptyRef} tabIndex={-1} className="text-[13px] font-medium outline-none">
              {query || channel !== "all" ? "No conversations match" : view === "done" ? "Nothing marked done yet" : "All caught up"}
            </p>
            <p className="mt-1 text-[12.5px] text-muted-foreground">{query || channel !== "all" ? "Try other words or every channel." : "New conversations show up here as they arrive."}</p>
            {(query || channel !== "all") && (
              <Button
                className="mt-3"
                size="sm"
                variant="secondary"
                onClick={() => {
                  setQuery("");
                  setChannel("all");
                  searchRef.current?.focus();
                }}
              >
                Clear filters
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  );

  const thread = open ? (
    <section aria-labelledby={`${uid}-subject`} className="relative flex min-h-0 min-w-0 flex-1 flex-col" {...drop.handlers}>
      <header className="flex flex-wrap items-start gap-x-3 gap-y-2 border-b border-border/70 px-4 py-3">
        {mode === "phone" && <Button variant="ghost" size="sm" icon={glyph(GLYPH.back)} aria-label="Back to the list" onClick={back} className="-ml-1.5" />}
        <div className="min-w-0 flex-1 basis-56">
          <h2 id={`${uid}-subject`} ref={headingRef} tabIndex={-1} className="text-[15px] leading-snug font-semibold outline-none">
            {open.subject}
          </h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-muted-foreground">
            <span className="tabular-nums">{open.ref}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              {glyph(GLYPH[open.channel], "size-3.5")}
              {CHANNEL_LABEL[open.channel]}
            </span>
            <span aria-hidden="true">·</span>
            <span>{PRIORITY_LABEL[open.priority]} priority</span>
            {open.status === "snoozed" && open.wakes && <span className="font-medium text-foreground">Snoozed until {open.wakes}</span>}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Menu
            aria-label="Assign"
            align="end"
            trigger={
              <Button variant="secondary" size="sm" className="max-[440px]:px-1.5" icon={open.assignee ? <Avatar label={teammates.find((t) => t.id === open.assignee)?.name ?? ""} size="xs" decorative /> : glyph(GLYPH.unclaimed)} aria-label={`Assigned to ${open.assignee ? (teammates.find((t) => t.id === open.assignee)?.name ?? "") : "nobody"}. Change`}>
                <span className="max-w-24 truncate max-[440px]:hidden">{open.assignee === me ? "You" : open.assignee ? firstName(teammates.find((t) => t.id === open.assignee)?.name ?? "") : "Assign"}</span>
              </Button>
            }
            items={assignItems}
            onSelect={(i) => onAssign(i, [open.id])}
          />
          {open.status !== "done" && <Menu aria-label="Snooze" align="end" trigger={<Button variant="secondary" size="sm" icon={glyph(GLYPH.snoozed)} aria-label="Snooze" />} items={snoozeItems} onSelect={(i) => snooze(SNOOZES.find((s) => s.id === i.id)!, [open.id])} />}
          <Button size="sm" variant={open.status === "open" ? "primary" : "secondary"} icon={glyph(GLYPH.done)} onClick={() => markDone([open.id])}>
            {open.status === "open" ? "Done" : "Reopen"}
          </Button>
          {mode === "wide" ? (
            <Button variant="ghost" size="sm" icon={glyph(GLYPH.panel)} aria-label="Customer details" aria-pressed={panel} onClick={() => setPanel((p) => !p)} />
          ) : (
            <Button variant="ghost" size="sm" icon={glyph(GLYPH.panel)} aria-label="Customer details" aria-haspopup="dialog" onClick={() => setSheet(true)} />
          )}
        </div>
      </header>
      <div ref={threadRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <ol key={fade} aria-label="Conversation" className={cn("mx-auto flex max-w-[44rem] flex-col gap-3 px-4 py-4", fade > 0 && "motion-safe:animate-[su-support-inbox-fade_var(--su-dur,200ms)_ease-out]")}>
          {open.items.map((item) => (
            <ThreadItem key={item.id} item={item} channel={open.channel} customer={openCustomer} teammates={teammates} me={me} fresh={item.id.includes("-new-")} onPreview={setPreview} />
          ))}
          {typing === open.id && <TypingBubble name={openCustomer?.name ?? "Customer"} />}
        </ol>
      </div>
      <div className="border-t border-border/70 bg-background p-3">
        {open.status === "done" ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-dashed border-border px-3.5 py-2.5 text-[12.5px] motion-safe:animate-[su-support-inbox-fade_var(--su-dur,200ms)_ease-out]">
            <span className="text-muted-foreground">This conversation is done. Reopen it to write again.</span>
            <Button size="xs" variant="secondary" onClick={() => markDone([open.id])}>
              Reopen
            </Button>
          </div>
        ) : (
          <Composer
            mode={draft.mode}
            onMode={(m) => setDraft({ mode: m })}
            value={draft.mode === "reply" ? draft.reply : draft.note}
            onChange={(v) => setDraft(draft.mode === "reply" ? { reply: v } : { note: v })}
            files={draft.files}
            onFiles={addFiles}
            onRemoveFile={(id) => {
              setDraft({ files: draft.files.filter((f) => f.id !== id) });
              focusAfter.current = { composer: true };
            }}
            onSend={send}
            savedReplies={savedReplies}
            onSaved={(r) => {
              const text = r.text.replaceAll("{first}", firstName(openCustomer?.name ?? "there"));
              setDraft({ mode: "reply", reply: draft.reply.trim() ? `${draft.reply.trimEnd()}\n\n${text}` : text });
              focusAfter.current = { composer: true };
            }}
            to={openCustomer?.name ?? "the customer"}
            channel={open.channel}
            textareaRef={composerRef}
          />
        )}
      </div>
      {drop.over && (
        <div className="pointer-events-none absolute inset-2 z-10 grid place-items-center rounded-[14px] border-2 border-dashed border-primary/60 bg-background/85 text-[13px] font-medium" aria-hidden="true">
          Drop files to attach them to your {draft.mode === "reply" ? "reply" : "note"}
        </div>
      )}
    </section>
  ) : (
    <section aria-label="Conversation" className="grid min-h-0 flex-1 place-items-center p-6 text-center">
      <div>
        <p className="text-[13px] font-medium">No conversation open</p>
        <p className="mt-1 text-[12.5px] text-muted-foreground">Pick one from the list, or press J.</p>
      </div>
    </section>
  );

  const panelBody = open ? <CustomerPanel conversation={open} customer={openCustomer} tags={tags} onPriority={(p) => move([open.id], () => ({ priority: p }), `Priority set to ${PRIORITY_LABEL[p].toLowerCase()}`)} onAddTag={(id) => move([open.id], (c) => ({ tags: [...c.tags, id] }), `Tagged ${tags.find((t) => t.id === id)?.label ?? id}`)} onRemoveTag={(id) => move([open.id], (c) => ({ tags: c.tags.filter((x) => x !== id) }), `Removed tag ${tags.find((t) => t.id === id)?.label ?? id}`)} /> : null;

  return (
    <div className={cn(layout === "fill" ? "h-full min-h-0 [container-type:size]" : "min-h-dvh", className)}>
      <MotionStyle />
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        workspaces={[{ id: "ws", name: workspace, description: `${counts.open} open conversations` }]}
        workspace="ws"
        nav={nav}
        active={view}
        onSelect={(n) => changeView(n.id as InboxView)}
        groups={[team]}
        breadcrumb={[{ label: workspace }, { label: viewLabel }]}
        actions={<Button variant="ghost" size="sm" icon={glyph(GLYPH.keys)} aria-label="Keyboard shortcuts" aria-haspopup="dialog" onClick={() => setKeysOpen(true)} />}
        sidebarFooter={
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[12.5px] font-medium">Taking new chats</p>
                <p className="text-[11.5px] text-muted-foreground">{available ? "Chats can be routed to you" : "New chats go to the team"}</p>
              </div>
              <Switch
                checked={available}
                onCheckedChange={(on) => {
                  setAvailable(on);
                  say(on ? "You are taking new chats." : "New chats go to the rest of the team.");
                }}
                aria-label="Taking new chats"
              />
            </div>
            {meMate && (
              <div className="flex items-center gap-2.5">
                <Avatar label={meMate.name} size="sm" status={available ? "online" : "away"} decorative />
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-medium">{meMate.name}</p>
                  {meMate.role && <p className="truncate text-[11.5px] text-muted-foreground">{meMate.role}</p>}
                </div>
              </div>
            )}
          </div>
        }
      >
        <div onKeyDown={onKey} className={cn("flex min-h-0 min-w-0", layout === "fill" ? "h-[calc(100cqh-3.5rem)]" : "h-[calc(100dvh-3.5rem)]")}>
          {mode === "phone" ? (pane === "list" || !open ? list : thread) : list}
          {mode !== "phone" && thread}
          {mode === "wide" && open && panel && (
            <aside aria-label="Customer" className="w-[300px] shrink-0 overflow-y-auto overscroll-contain border-l border-border">
              {panelBody}
            </aside>
          )}
        </div>
      </AppShell>
      <Sheet open={sheet && mode !== "wide" && !!open} onOpenChange={setSheet} title={openCustomer?.name ?? "Customer"} description="Customer details" bodyClassName="p-0">
        {mode !== "wide" && panelBody}
      </Sheet>
      <Dialog open={keysOpen} onOpenChange={setKeysOpen} title="Keyboard shortcuts" description="Anywhere in the inbox, outside text fields." size="sm">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 pb-2 text-[13px]">
          {[
            ["J / K", "Next or previous conversation"],
            ["↑ / ↓", "Move through the list"],
            ["E", "Mark done, or reopen"],
            ["H", "Snooze for 3 hours"],
            ["A", "Assign to me"],
            ["X", "Select the open conversation"],
            ["R / N", "Write a reply or a team note"],
            ["⌘ / Ctrl Enter", "Send"],
            ["/", "Search"],
            ["Esc", "Clear the selection, or go back"],
          ].map(([k, v]) => (
            <div key={k} className="contents">
              <dt>
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[11.5px]">{k}</kbd>
              </dt>
              <dd className="text-muted-foreground">{v}</dd>
            </div>
          ))}
        </dl>
      </Dialog>
      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)} title={preview?.name ?? "Image"} description={preview?.size} size="lg">
        {preview &&
          (preview.src ? (
            // eslint-disable-next-line @next/next/no-img-element -- a file someone attached
            <img src={preview.src} alt={preview.alt ?? ""} className="mx-auto max-h-[60vh] rounded-[10px]" />
          ) : (
            <div role="img" aria-label={preview.alt ?? preview.name} className="overflow-hidden rounded-[10px] border border-border">
              <PhotoArt />
            </div>
          ))}
      </Dialog>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
