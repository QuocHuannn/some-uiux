"use client";
/** @registry name="template-mail" type="block" title="Mail" description="A mail client: accounts and mailboxes in a rail, a thread list with search, unread, labels and multi-select, a reader with the whole conversation, replies drafted by an agent you approve before sending, and compose with writing help. Three resizable panes on a desktop, one at a time on a phone." */

/**
 * Adapted from shadcnstore/shadcn-dashboard-landing-template (MIT, © 2025-2026 ShadcnStore) features/mail @89c1565
 * and shadcn-ui/ui (MIT, © 2023 shadcn) apps/www/app/(app)/examples/mail @3261e79 (tag shadcn@2.3.0).
 *
 * MailTemplate: mailboxes, thread list and reader as three resizable panes from 1024px, list and reader from 768px
 * (the mailboxes open in a sheet), and one pane at a time below that, with Back from the reader. Drag the first
 * pane narrow and it becomes an icon rail. The demo mailbox and the stand-ins for drafting and sending live in
 * ./mail-data; pass your own threads, onDraft and onSend.
 *
 * Keys while focus is in the app (not in a field): C compose, / search, E archive, # trash, U mark unread,
 * S star, R reply; Up and Down move through the list; Esc clears a selection.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/some-uiux/resizable";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { ToastProvider, useToast } from "@/components/ui/some-uiux/toast";
import type { DraftRequest, DraftResult, OutgoingEmail } from "@/components/ui/some-uiux/blocks/crm/ai-email-draft/ai-email-draft";
import { ACCOUNTS, FOLDERS, LABELS, NOW, THREADS, demoDraft, demoSend, folderCounts, fwdSubject, visibleThreads, type MailAccount, type MailFolder, type MailLabel, type MailPerson, type MailThread, type MailView } from "./mail-data";
import { ComposeDialog, MailboxNav, Reader, ThreadList, type ComposeValue } from "./mail-parts";

export * from "./mail-data";

export interface MailTemplateProps {
  accounts?: MailAccount[];
  threads?: MailThread[];
  labels?: MailLabel[];
  /** Writes a reply for the agent. Default: a stand-in that writes from the thread's facts. */
  onDraft?: (thread: MailThread, to: MailPerson, req: DraftRequest, signal: AbortSignal) => Promise<DraftResult>;
  /** Sends a reply or a new message. Default: a stand-in that waits a moment. A rejection keeps the message and shows an error. */
  onSend?: (email: OutgoingEmail) => Promise<void>;
  /** The thread open at first. Default: the newest in the first account's inbox. */
  defaultOpen?: string | null;
  /** Remembers the pane sizes in localStorage under this key. */
  storageKey?: string;
  /** For an app shown inside another page: no main landmark of its own. */
  embedded?: boolean;
  /** Prefixes the landmark names so several previews on one page stay unique. */
  labelPrefix?: string;
  className?: string;
}

type Mode = "wide" | "split" | "phone";
const WIDE = "(min-width: 1024px)";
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

/** The mailbox pane turns into an icon rail below this width. */
const RAIL_BELOW = 176;

export function MailTemplate(props: MailTemplateProps) {
  return (
    <ToastProvider>
      <MailApp {...props} />
    </ToastProvider>
  );
}

function MailApp({ accounts = ACCOUNTS, threads: initial = THREADS, labels = LABELS, onDraft = demoDraft, onSend = demoSend, defaultOpen, storageKey, embedded, labelPrefix, className }: MailTemplateProps) {
  const toast = useToast();
  const uid = useId();
  const named = (n: string) => (labelPrefix ? `${labelPrefix} ${n}` : n);
  const mode = useSyncExternalStore(subscribe, readMode, () => "wide" as Mode);

  const [threads, setThreads] = useState(initial);
  const [account, setAccount] = useState(accounts[0]?.id ?? "");
  const [view, setView] = useState<MailView>("inbox");
  const [label, setLabel] = useState<string | null>(null);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(() => (defaultOpen !== undefined ? defaultOpen : (visibleThreads(initial, { account: accounts[0]?.id ?? "", view: "inbox", label: null, unreadOnly: false, query: "" })[0]?.id ?? null)));
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [pane, setPane] = useState<"list" | "reader">("list");
  const [sheet, setSheet] = useState(false);
  const [replying, setReplying] = useState(false);
  const [compose, setCompose] = useState<{ n: number; open: boolean; value: ComposeValue }>({ n: 0, open: false, value: { to: "", subject: "", body: "" } });
  const [rail, setRail] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const railObserver = useRef<ResizeObserver | null>(null);
  const focusRowAfter = useRef<string | null>(null);
  const sent = useRef(0);

  const me = accounts.find((a) => a.id === account) ?? accounts[0]!;
  const rows = useMemo(() => visibleThreads(threads, { account, view, label, unreadOnly, query }), [threads, account, view, label, unreadOnly, query]);
  const counts = useMemo(() => folderCounts(threads, account), [threads, account]);
  const open = threads.find((t) => t.id === openId) ?? null;
  const labelName = labels.find((l) => l.id === label)?.name;
  const title = labelName ?? FOLDERS.find((f) => f.id === view)?.name ?? "Inbox";
  const rowId = useCallback((id: string) => `${uid}-row-${id}`, [uid]);

  // The checked set only holds rows the list still shows.
  const visibleChecked = useMemo(() => new Set(rows.filter((t) => checked.has(t.id)).map((t) => t.id)), [rows, checked]);

  // Measures the mailbox pane: narrow means an icon rail.
  const railRef = useCallback((el: HTMLDivElement | null) => {
    railObserver.current?.disconnect();
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setRail((entry?.contentRect.width ?? 999) < RAIL_BELOW));
    ro.observe(el);
    railObserver.current = ro;
  }, []);

  // Back on a phone puts focus on the row that was open; opening a thread focuses its subject.
  useEffect(() => {
    if (pane === "list" && focusRowAfter.current) {
      document.getElementById(rowId(focusRowAfter.current))?.focus();
      focusRowAfter.current = null;
    }
  }, [pane, rowId]);

  const patch = (ids: string[], fn: (t: MailThread) => MailThread) => setThreads((all) => all.map((t) => (ids.includes(t.id) ? fn(t) : t)));

  const openThread = (id: string) => {
    if (id !== openId) setReplying(false);
    setOpenId(id);
    patch([id], (t) => ({ ...t, read: true }));
    if (mode === "phone") {
      setPane("reader");
      requestAnimationFrame(() => headingRef.current?.focus());
    }
  };

  const backToList = () => {
    focusRowAfter.current = openId;
    setPane("list");
  };

  const changeView = (v: MailView) => {
    setView(v);
    setLabel(null);
    setChecked(new Set());
    setSheet(false);
    if (mode === "phone") setPane("list");
  };
  const changeLabel = (id: string) => {
    setLabel((l) => (l === id ? null : id));
    setChecked(new Set());
    setSheet(false);
    if (mode === "phone") setPane("list");
  };
  const changeAccount = (id: string) => {
    setAccount(id);
    setView("inbox");
    setLabel(null);
    setQuery("");
    setChecked(new Set());
    setReplying(false);
    setOpenId(visibleThreads(threads, { account: id, view: "inbox", label: null, unreadOnly: false, query: "" })[0]?.id ?? null);
    setSheet(false);
    setPane("list");
  };

  const FOLDER_NAME: Record<MailFolder, string> = { inbox: "Inbox", drafts: "Drafts", sent: "Sent", archive: "Archive", junk: "Junk", trash: "Trash" };

  /** Moves threads to a folder with an Undo toast. When the open thread leaves the list, the next one opens (on a phone the list comes back). */
  const move = (ids: string[], folder: MailFolder) => {
    if (!ids.length) return;
    const before = new Map(threads.filter((t) => ids.includes(t.id)).map((t) => [t.id, t.folder]));
    patch(ids, (t) => ({ ...t, folder }));
    setChecked(new Set());
    if (openId && ids.includes(openId)) {
      setReplying(false);
      const i = rows.findIndex((t) => t.id === openId);
      const rest = rows.filter((t) => !ids.includes(t.id));
      const next = rest[Math.min(Math.max(i, 0), rest.length - 1)]?.id ?? null;
      if (mode === "phone") {
        focusRowAfter.current = next;
        setPane("list");
        setOpenId(next);
      } else if (next) openThread(next);
      else setOpenId(null);
    }
    const n = ids.length;
    toast({
      title: `${n === 1 ? "Thread" : `${n} threads`} moved to ${FOLDER_NAME[folder]}`,
      action: { label: "Undo", onClick: () => setThreads((all) => all.map((t) => (before.has(t.id) ? { ...t, folder: before.get(t.id)! } : t))) },
    });
  };

  const setRead = (ids: string[], read: boolean) => {
    patch(ids, (t) => ({ ...t, read }));
    setChecked(new Set());
  };

  const toggleLabel = (ids: string[], id: string) => {
    const all = threads.filter((t) => ids.includes(t.id)).every((t) => t.labels.includes(id));
    patch(ids, (t) => ({ ...t, labels: all ? t.labels.filter((x) => x !== id) : t.labels.includes(id) ? t.labels : [...t.labels, id] }));
    if (ids.length > 1) {
      setChecked(new Set());
      toast({ title: `${all ? "Removed" : "Added"} ${labels.find((l) => l.id === id)?.name ?? "label"} ${all ? "from" : "on"} ${ids.length} threads` });
    }
  };

  const openCompose = (value: ComposeValue = { to: "", subject: "", body: "" }) => setCompose((c) => ({ n: c.n + 1, open: true, value }));
  const closeCompose = () => setCompose((c) => ({ ...c, open: false }));

  // The demo clock stands still at NOW, so each new message is a minute after the last one: newest stays on top.
  const stamp = () => {
    sent.current += 60_000;
    return new Date(NOW + sent.current).toISOString();
  };
  const toPeople = (to: string): MailPerson[] =>
    to
      .split(/,\s*/)
      .filter(Boolean)
      .map((email) => ({ name: email.split("@")[0]!.replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()), email }));

  const sendNew = async (v: ComposeValue) => {
    await onSend({ to: { name: v.to, email: v.to.split(/,\s*/)[0] ?? v.to }, subject: v.subject || "(no subject)", body: v.body });
    const id = v.draftId ?? `new-${Date.now()}`;
    const thread: MailThread = { id, account, folder: "sent", subject: v.subject || "(no subject)", read: true, starred: false, labels: [], messages: [{ id: `${id}-m`, from: { name: me.name, email: me.email }, to: toPeople(v.to), at: stamp(), body: v.body }] };
    setThreads((all) => [thread, ...all.filter((t) => t.id !== id)]);
    if (v.draftId && openId === v.draftId) setOpenId(id);
    closeCompose();
    toast({ title: "Message sent", description: `To ${v.to}. It is in Sent.`, tone: "success", action: { label: "Open Sent", onClick: () => (changeView("sent"), setOpenId(id)) } });
  };

  const saveDraft = (v: ComposeValue) => {
    const id = v.draftId ?? `draft-${Date.now()}`;
    const thread: MailThread = { id, account, folder: "drafts", subject: v.subject || "(no subject)", read: true, starred: false, labels: [], messages: [{ id: `${id}-m`, from: { name: me.name, email: me.email }, to: toPeople(v.to), at: stamp(), body: v.body }] };
    setThreads((all) => [thread, ...all.filter((t) => t.id !== id)]);
    closeCompose();
    toast({ title: "Draft saved", description: "You will find it in Drafts." });
  };

  const sendReply = async (thread: MailThread, email: OutgoingEmail) => {
    await onSend(email);
    patch([thread.id], (t) => ({ ...t, read: true, messages: [...t.messages, { id: `${t.id}-r${t.messages.length}`, from: { name: me.name, email: me.email }, to: [{ name: email.to.name, email: email.to.email }], at: stamp(), body: email.body }] }));
    // The sent reply joins the thread as its newest message, so the draft card closes.
    setReplying(false);
    toast({ title: "Reply sent", description: `To ${email.to.email}.`, tone: "success" });
  };

  const forward = (t: MailThread) => {
    const m = t.messages[t.messages.length - 1];
    openCompose({ to: "", subject: fwdSubject(t.subject), body: m ? `\n\n---------- Forwarded message ----------\nFrom: ${m.from.name} <${m.from.email}>\nSubject: ${t.subject}\n\n${m.body}` : "" });
  };

  const editDraft = (t: MailThread) => {
    const m = t.messages[t.messages.length - 1];
    openCompose({ to: m?.to.map((x) => x.email).join(", ") ?? "", subject: t.subject === "(no subject)" ? "" : t.subject, body: m?.body ?? "", draftId: t.id });
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const el = e.target as HTMLElement;
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || el.closest("input, textarea, select, [contenteditable='true'], dialog, [role='menu'], [role='listbox']")) return;
    if (e.key === "Escape" && visibleChecked.size) {
      setChecked(new Set());
      return;
    }
    const k = e.key;
    const act = (fn: () => void) => {
      e.preventDefault();
      fn();
    };
    if (k === "c") act(() => openCompose());
    else if (k === "/") act(() => (mode === "phone" && setPane("list"), requestAnimationFrame(() => searchRef.current?.focus())));
    else if (!open || (mode === "phone" && pane === "list")) return;
    else if (k === "e" && open.folder !== "archive") act(() => move([open.id], "archive"));
    else if (k === "#" && open.folder !== "trash") act(() => move([open.id], "trash"));
    else if (k === "u") act(() => setRead([open.id], false));
    else if (k === "s") act(() => patch([open.id], (t) => ({ ...t, starred: !t.starred })));
    else if (k === "r" && open.folder !== "drafts") act(() => setReplying(true));
  };

  const nav = (asRail: boolean, onClose?: () => void) => (
    <MailboxNav
      onClose={onClose}
      name={named("Mailboxes")}
      accounts={accounts}
      account={account}
      onAccount={changeAccount}
      view={view}
      onView={changeView}
      label={label}
      onLabel={changeLabel}
      labels={labels}
      counts={counts}
      rail={asRail}
      onCompose={() => {
        setSheet(false);
        openCompose();
      }}
    />
  );

  const list = (
    <ThreadList
      title={title}
      threads={rows}
      me={me.email}
      labels={labels}
      openId={openId}
      highlightOpen={mode !== "phone"}
      onOpen={openThread}
      checked={visibleChecked}
      onChecked={setChecked}
      query={query}
      onQuery={setQuery}
      unreadOnly={unreadOnly}
      onUnreadOnly={setUnreadOnly}
      label={label}
      onClearLabel={() => setLabel(null)}
      onMailboxes={mode === "wide" ? undefined : () => setSheet(true)}
      onCompose={mode === "wide" ? undefined : () => openCompose()}
      onBulkRead={(read) => setRead([...visibleChecked], read)}
      onBulkMove={(folder) => move([...visibleChecked], folder)}
      onBulkLabel={(id) => toggleLabel([...visibleChecked], id)}
      searchRef={searchRef}
      rowId={rowId}
    />
  );

  const reader = (
    <Reader
      thread={open}
      me={{ name: me.name, email: me.email }}
      labels={labels}
      onBack={mode === "phone" ? backToList : undefined}
      onMove={(folder) => open && move([open.id], folder)}
      onUnread={() => {
        if (!open) return;
        setRead([open.id], false);
        if (mode === "phone") backToList();
      }}
      onStar={() => open && patch([open.id], (t) => ({ ...t, starred: !t.starred }))}
      onLabel={(id) => open && toggleLabel([open.id], id)}
      onMute={() => toast({ title: "Thread muted", description: "New replies skip your inbox." })}
      replying={replying}
      onReply={setReplying}
      onForward={() => open && forward(open)}
      onEditDraft={() => open && editDraft(open)}
      onDraft={onDraft}
      onSendReply={sendReply}
      headingRef={headingRef}
    />
  );

  const Root = embedded ? "div" : "main";
  return (
    <Root onKeyDown={onKey} aria-label={embedded ? named("Mail") : undefined} className={cn("relative flex h-full min-h-0 w-full overflow-hidden bg-background text-foreground", className)}>
      {mode === "wide" ? (
        <ResizablePanelGroup storageKey={storageKey && `${storageKey}:wide`} label={named("Mail panes")}>
          <ResizablePanel defaultSize={19} minSize={5} maxSize={28} className="bg-[color-mix(in_srgb,var(--muted)_35%,transparent)]">
            <div ref={railRef} className="h-full">
              {nav(rail)}
            </div>
          </ResizablePanel>
          <ResizableHandle label="Resize the mailboxes" />
          <ResizablePanel defaultSize={34} minSize={24}>
            {list}
          </ResizablePanel>
          <ResizableHandle withGrip label="Resize the thread list" />
          <ResizablePanel defaultSize={47} minSize={30}>
            {reader}
          </ResizablePanel>
        </ResizablePanelGroup>
      ) : mode === "split" ? (
        <ResizablePanelGroup storageKey={storageKey && `${storageKey}:split`} label={named("Mail panes")}>
          <ResizablePanel defaultSize={44} minSize={32}>
            {list}
          </ResizablePanel>
          <ResizableHandle withGrip label="Resize the thread list" />
          <ResizablePanel defaultSize={56} minSize={36}>
            {reader}
          </ResizablePanel>
        </ResizablePanelGroup>
      ) : pane === "reader" && open ? (
        <div className="h-full w-full">{reader}</div>
      ) : (
        <div className="h-full w-full">{list}</div>
      )}

      {mode !== "wide" && (
        <Sheet open={sheet} onOpenChange={setSheet} side="left" size="sm" bare label="Mailboxes" bodyClassName="p-0">
          <div className="flex min-h-0 flex-1 flex-col">{nav(false, () => setSheet(false))}</div>
        </Sheet>
      )}

      <ComposeDialog key={compose.n} open={compose.open} initial={compose.value} from={me} onClose={closeCompose} onSend={sendNew} onSaveDraft={saveDraft} />
    </Root>
  );
}

export default MailTemplate;
