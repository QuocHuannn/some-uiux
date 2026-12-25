"use client";
/** @registry name="template-invoice-editor" type="block" title="Invoice Editor" description="An invoicing screen on the App Shell: invoices grouped into drafts, late, waiting and paid beside the invoice itself, which you edit in place as a draft with totals that roll as you type, lines you drag or move with Alt and the arrows, and an autosave status; client, time to pay, VAT, ways to pay and late nudges in a details panel; a send dialog, payments you record, and Undo on every change." */

/**
 * InvoiceEditorTemplate: a small business's invoices. The list groups them by where they stand today (a sent invoice
 * past its pay-by day is late), the middle shows the invoice as the client gets it, and a draft is edited right on that
 * page. Edits autosave 700 ms after the last keystroke once every line has a description (`onSave`). Sending,
 * recording a payment, deleting a draft and nudging a client all offer Undo where it makes sense.
 *
 * Panes: from 1360px list, invoice and details side by side (the details can be hidden); from 768px list and invoice
 * with the details in a sheet; below that one at a time with Back. Keys outside text fields: N new invoice, / search,
 * Up and Down in the list. Alt + Up / Down moves a line from any of its fields.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { AppShell } from "../../app-shell/app-shell";
import type { SidebarNode } from "../../sidebar/sidebar-utils";
import { Badge } from "../../../badge";
import { Button } from "../../../button";
import { Sheet } from "../../../sheet";
import { ToastProvider, useToast } from "../../../toast";
import { TickNumber } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";
import {
  SAMPLE_BUSINESS,
  SAMPLE_CLIENTS,
  SAMPLE_INVOICES,
  SAMPLE_TODAY,
  METHOD_LABEL,
  addDays,
  daysBetween,
  formatDay,
  formatMoney,
  invoiceTotals,
  stageOf,
  type EditorInvoice,
  type InvoiceBusiness,
  type InvoiceClient,
  type InvoiceLine,
  type InvoiceStage,
} from "./invoice-editor-data";
import { DetailsPanel, GLYPH, InvoiceDocument, SendDialog, glyph, type SendDetails } from "./invoice-editor-parts";

export * from "./invoice-editor-data";
export type { SendDetails } from "./invoice-editor-parts";

export type InvoiceView = "all" | InvoiceStage | `client:${string}`;

export interface InvoiceEditorTemplateProps {
  invoices?: EditorInvoice[];
  clients?: InvoiceClient[];
  business?: InvoiceBusiness;
  /** The day to measure due dates against (ISO). Default: the sample's day. */
  today?: string;
  /** The invoice open at first. Default: the first draft. */
  defaultInvoice?: string;
  defaultView?: InvoiceView;
  /** Called with a draft's lines 700 ms after an edit, once every line has a description, or when the editor goes away before that. A rejection shows "Not saved". */
  onSave?: (invoice: EditorInvoice) => void | Promise<void>;
  /** Called from the send dialog. A rejection keeps the dialog open with an error. Default: a short stand-in wait. */
  onSend?: (invoice: EditorInvoice, details: SendDetails) => void | Promise<void>;
  /** Called with the invoice a payment was recorded on. */
  onRecordPayment?: (invoice: EditorInvoice) => void;
  /** Called with every invoice after each change. */
  onInvoicesChange?: (invoices: EditorInvoice[]) => void;
  /** "fill" (default): fills its parent, which needs a height. "page": one viewport tall under a sticky topbar. */
  layout?: "page" | "fill";
  embedded?: boolean;
  labelPrefix?: string;
  className?: string;
}

type Mode = "wide" | "split" | "phone";
const WIDE = "(min-width: 1360px)";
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

const STAGES: { id: InvoiceStage; label: string; group: string; icon: string; tone: "neutral" | "info" | "danger" | "success" }[] = [
  { id: "draft", label: "Drafts", group: "Drafts", icon: GLYPH.draft, tone: "neutral" },
  { id: "late", label: "Late", group: "Late", icon: GLYPH.late, tone: "danger" },
  { id: "waiting", label: "Waiting", group: "Waiting for payment", icon: GLYPH.waiting, tone: "info" },
  { id: "paid", label: "Paid", group: "Paid", icon: GLYPH.paid, tone: "success" },
];
const STAGE_WORD: Record<InvoiceStage, string> = { draft: "Draft", late: "Late", waiting: "Sent", paid: "Paid" };

type SaveState = "saved" | "saving" | "failed" | "incomplete";
let made = 0;
const newId = (p: string) => `${p}-new-${++made}`;

export function InvoiceEditorTemplate(props: InvoiceEditorTemplateProps) {
  return (
    <ToastProvider>
      <InvoiceEditor {...props} />
    </ToastProvider>
  );
}

function InvoiceEditor({
  invoices: initial = SAMPLE_INVOICES,
  clients = SAMPLE_CLIENTS,
  business = SAMPLE_BUSINESS,
  today = SAMPLE_TODAY,
  defaultInvoice,
  defaultView = "all",
  onSave,
  onSend,
  onRecordPayment,
  onInvoicesChange,
  layout = "fill",
  embedded,
  labelPrefix,
  className,
}: InvoiceEditorTemplateProps) {
  const toast = useToast();
  const mode = useSyncExternalStore(subscribe, readMode, () => "wide" as Mode);
  const [invoices, setInvoices] = useState(initial);
  const invRef = useRef(invoices);
  const [view, setView] = useState<InvoiceView>(defaultView);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(() => defaultInvoice ?? initial.find((i) => i.status === "draft")?.id ?? initial[0]?.id ?? null);
  const [pane, setPane] = useState<"list" | "invoice">(defaultInvoice ? "invoice" : "list");
  const [panel, setPanel] = useState(true);
  const [sheet, setSheet] = useState(false);
  const [sending, setSending] = useState(0);
  const [save, setSave] = useState<Record<string, SaveState>>({});
  const [docFocus, setDocFocus] = useState<{ line?: string; field?: "description" | "grip" | "remove"; add?: boolean } | null>(null);
  const [announce, setAnnounce] = useState("");
  const uid = useId();
  const clearDocFocus = useCallback(() => setDocFocus(null), []);

  const listRef = useRef<HTMLUListElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const emptyRef = useRef<HTMLParagraphElement>(null);
  const focusAfter = useRef<{ row?: string; title?: boolean; primary?: boolean; empty?: boolean } | null>(null);
  const saveTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const mounted = useRef(false);

  const saveRef = useRef(onSave);
  useEffect(() => {
    saveRef.current = onSave;
  });
  // Leaving within the pause before an autosave saves at once.
  useEffect(() => {
    const timers = saveTimers.current;
    return () => {
      timers.forEach(async (t, id) => {
        clearTimeout(t);
        const inv = invRef.current.find((i) => i.id === id);
        if (!inv) return;
        // The state is for an editor that was only hidden and comes back.
        if (inv.lines.some((l) => !l.description.trim())) return setSave((s) => ({ ...s, [id]: "incomplete" }));
        try {
          await saveRef.current?.(inv);
          setSave((s) => ({ ...s, [id]: "saved" }));
        } catch {
          setSave((s) => ({ ...s, [id]: "failed" }));
        }
      });
      timers.clear();
    };
  }, []);
  useEffect(() => {
    invRef.current = invoices;
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    onInvoicesChange?.(invoices);
  }, [invoices, onInvoicesChange]);
  useEffect(() => {
    const f = focusAfter.current;
    if (!f) return;
    focusAfter.current = null;
    if (f.row) listRef.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(f.row)}"]`)?.focus();
    else if (f.title) titleRef.current?.focus();
    else if (f.primary) primaryRef.current?.focus();
    else if (f.empty) emptyRef.current?.focus();
  });

  const say = (t: string) => setAnnounce((a) => (a === t ? `${t}\u00a0` : t));
  const stage = useCallback((i: EditorInvoice) => stageOf(i, today), [today]);
  const clientOf = (i: EditorInvoice | undefined) => clients.find((c) => c.id === i?.client);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices.filter((i) => {
      if (view.startsWith("client:") ? i.client !== view.slice(7) : view !== "all" && stage(i) !== view) return false;
      if (!q) return true;
      const c = clients.find((x) => x.id === i.client);
      return [i.number, c?.name ?? "", c?.contact ?? "", ...i.lines.map((l) => l.description)].some((s) => s.toLowerCase().includes(q));
    });
  }, [invoices, view, query, stage, clients]);
  const groups = STAGES.map((s) => ({ ...s, items: visible.filter((i) => stage(i) === s.id).sort((a, b) => (s.id === "paid" ? (b.paidOn ?? "").localeCompare(a.paidOn ?? "") : a.issued.localeCompare(b.issued))) })).filter((g) => g.items.length);
  const ordered = groups.flatMap((g) => g.items);

  const open = invoices.find((i) => i.id === selected);
  const openStage = open ? stage(open) : null;
  const editable = openStage === "draft";
  const openTotals = open ? invoiceTotals(open) : null;
  const counts = Object.fromEntries(STAGES.map((s) => [s.id, invoices.filter((i) => stage(i) === s.id).length])) as Record<InvoiceStage, number>;
  const month = today.slice(0, 7);
  const paidThisMonth = invoices.filter((i) => i.status === "paid" && i.paidOn?.startsWith(month));
  const received = paidThisMonth.reduce((s, i) => s + invoiceTotals(i).total, 0);
  const monthName = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(new Date(`${today}T00:00:00Z`));

  /* ── Changes ── */
  const patchInvoice = (id: string, patch: Partial<EditorInvoice> | ((i: EditorInvoice) => Partial<EditorInvoice>)) => setInvoices((all) => all.map((i) => (i.id === id ? { ...i, ...(typeof patch === "function" ? patch(i) : patch) } : i)));

  const scheduleSave = (id: string) => {
    const timers = saveTimers.current;
    clearTimeout(timers.get(id));
    setSave((s) => ({ ...s, [id]: "saving" }));
    timers.set(
      id,
      setTimeout(async () => {
        timers.delete(id);
        const inv = invRef.current.find((i) => i.id === id);
        if (!inv) return;
        if (inv.lines.some((l) => !l.description.trim())) return setSave((s) => ({ ...s, [id]: "incomplete" }));
        try {
          await onSave?.(inv);
          setSave((s) => ({ ...s, [id]: "saved" }));
        } catch {
          setSave((s) => ({ ...s, [id]: "failed" }));
          say("Not saved. Your changes are still here.");
        }
      }, 700),
    );
  };
  const editDraft = (patch: Partial<EditorInvoice> | ((i: EditorInvoice) => Partial<EditorInvoice>)) => {
    if (!open || !editable) return;
    patchInvoice(open.id, patch);
    scheduleSave(open.id);
  };

  const withUndo = (title: string, before: EditorInvoice[], after?: () => void) => {
    say(title);
    toast({
      title,
      action: {
        label: "Undo",
        onClick: () => {
          setInvoices(before);
          after?.();
          say("Undone.");
        },
      },
    });
  };

  const select = (id: string, how: "pointer" | "key" = "pointer") => {
    setSelected(id);
    if (mode === "phone") {
      setPane("invoice");
      focusAfter.current = { title: true };
    } else if (how === "key") focusAfter.current = { row: id };
  };

  const newInvoice = () => {
    const nums = invRef.current.map((i) => Number(i.number.replace(/\D/g, "")) || 0);
    const prefix = invRef.current[0]?.number.replace(/\d+$/, "") ?? "INV-";
    const number = `${prefix}${String(Math.max(0, ...nums) + 1).padStart(4, "0")}`;
    const lineId = newId("l");
    const inv: EditorInvoice = { id: newId("inv"), number, client: view.startsWith("client:") ? view.slice(7) : (clients[0]?.id ?? ""), status: "draft", issued: today, terms: 14, vat: 20, lines: [{ id: lineId, description: "", quantity: 1, unitPrice: 0 }], notes: "", methods: ["bank"], reminders: true, activity: [{ id: newId("a"), text: "Draft started", at: "Just now" }] };
    setInvoices((all) => [inv, ...all]);
    setSave((s) => ({ ...s, [inv.id]: "incomplete" }));
    if (!view.startsWith("client:") && view !== "all" && view !== "draft") setView("all");
    setQuery("");
    setSelected(inv.id);
    if (mode === "phone") setPane("invoice");
    setDocFocus({ line: lineId, field: "description" });
    say(`New draft ${number}.`);
  };

  const primaryAction = () => {
    if (!open) return;
    if (openStage === "draft") return setSending((n) => n + 1);
    const before = invRef.current;
    if (openStage === "paid") {
      // Copy as a new draft, dated today.
      const nums = before.map((i) => Number(i.number.replace(/\D/g, "")) || 0);
      const number = `${open.number.replace(/\d+$/, "")}${String(Math.max(0, ...nums) + 1).padStart(4, "0")}`;
      const copy: EditorInvoice = { ...open, id: newId("inv"), number, status: "draft", issued: today, paidOn: undefined, paidBy: undefined, lines: open.lines.map((l) => ({ ...l, id: newId("l") })), activity: [{ id: newId("a"), text: `Copied from ${open.number}`, at: "Just now" }] };
      setInvoices((all) => [copy, ...all]);
      setSelected(copy.id);
      if (view !== "all" && view !== "draft" && !view.startsWith("client:")) setView("all");
      setDocFocus({ line: copy.lines[0]?.id, field: "description" });
      withUndo(`Copied ${open.number} as draft ${number}`, before, () => {
        setSelected(open.id);
        focusAfter.current = { primary: true };
      });
      return;
    }
    const by = open.methods[0] ?? "bank";
    const paid = { ...open, status: "paid" as const, paidOn: today, paidBy: by, activity: [...open.activity, { id: newId("a"), text: `Payment recorded, ${METHOD_LABEL[by].toLowerCase()}`, at: "Just now" }] };
    setInvoices((all) => all.map((i) => (i.id === open.id ? paid : i)));
    onRecordPayment?.(paid);
    focusAfter.current = { primary: true };
    withUndo(`${open.number} marked paid, ${formatMoney(invoiceTotals(open).total)}`, before);
  };

  const secondaryAction = () => {
    if (!open) return;
    const before = invRef.current;
    if (openStage === "draft") {
      const at = ordered.findIndex((i) => i.id === open.id);
      const next = ordered[at + 1] ?? ordered[at - 1];
      setInvoices((all) => all.filter((i) => i.id !== open.id));
      setSelected(next?.id ?? null);
      if (mode === "phone") {
        setPane("list");
        focusAfter.current = next ? { row: next.id } : { empty: true };
      } else focusAfter.current = next ? { primary: true } : { empty: true };
      withUndo(`Deleted draft ${open.number}`, before, () => setSelected(open.id));
    } else {
      patchInvoice(open.id, (i) => ({ activity: [...i.activity, { id: newId("a"), text: `Nudge emailed to ${clientOf(i)?.email ?? "the client"}`, at: "Just now" }] }));
      say(`Nudge sent to ${clientOf(open)?.name ?? "the client"}.`);
      toast({ title: `Nudge sent for ${open.number}`, tone: "success" });
    }
  };

  const doSend = async (details: SendDetails) => {
    if (!open) return;
    if (onSend) await onSend(open, details);
    else await new Promise((r) => setTimeout(r, 650));
    const before = invRef.current;
    setInvoices((all) => all.map((i) => (i.id === open.id ? { ...i, status: "sent", issued: today, activity: [...i.activity, { id: newId("a"), text: `Sent to ${details.to}${details.attachPdf ? " with a PDF" : ""}`, at: "Just now" }] } : i)));
    setSending(0);
    focusAfter.current = { primary: true };
    withUndo(`${open.number} sent to ${details.to}${onSend ? "" : " (demo, nothing left the page)"}`, before);
  };

  const moveLine = (id: string, to: number) => {
    if (!open) return;
    // Read the position from the latest lines: a drag calls this several times before the parent re-renders.
    const current = invRef.current.find((i) => i.id === open.id)?.lines ?? open.lines;
    const from = current.findIndex((l) => l.id === id);
    const dest = Math.max(0, Math.min(current.length - 1, to));
    if (from < 0 || dest === from) return;
    editDraft((i) => {
      const lines = i.lines.filter((l) => l.id !== id);
      const moving = i.lines.find((l) => l.id === id);
      if (moving) lines.splice(dest, 0, moving);
      return { lines };
    });
    const active = document.activeElement as HTMLElement | null;
    setDocFocus({ line: id, field: (active?.dataset.field as "description" | "grip" | "remove" | undefined) ?? "grip" });
    say(`Line moved to ${dest + 1} of ${current.length}.`);
  };

  const removeLine = (id: string) => {
    if (!open) return;
    const at = open.lines.findIndex((l) => l.id === id);
    const before = invRef.current;
    const next = open.lines[at + 1] ?? open.lines[at - 1];
    editDraft((i) => ({ lines: i.lines.filter((l) => l.id !== id) }));
    setDocFocus(next ? { line: next.id, field: "remove" } : { add: true });
    withUndo(`Removed line ${at + 1}`, before);
  };

  /* ── Keys ── */
  const onRowKey = (e: ReactKeyboardEvent<HTMLButtonElement>, id: string) => {
    const at = ordered.findIndex((i) => i.id === id);
    const to = e.key === "ArrowDown" ? at + 1 : e.key === "ArrowUp" ? at - 1 : e.key === "Home" ? 0 : e.key === "End" ? ordered.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    e.stopPropagation();
    const next = ordered[Math.max(0, Math.min(ordered.length - 1, to))];
    if (!next) return;
    if (mode === "phone") listRef.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(next.id)}"]`)?.focus();
    else select(next.id, "key");
  };
  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement;
    if (t.closest("input, textarea, select, [contenteditable='true'], [role='menu'], dialog")) {
      if (e.key === "Escape" && t.matches("input[type='search']") && query) {
        e.preventDefault();
        setQuery("");
      }
      return;
    }
    if (e.key === "/") {
      e.preventDefault();
      if (mode === "phone") setPane("list");
      searchRef.current?.focus();
    } else if (e.key.toLowerCase() === "n") {
      e.preventDefault();
      newInvoice();
    } else if (e.key === "Escape" && mode === "phone" && pane === "invoice") {
      e.preventDefault();
      back();
    }
  };
  const back = () => {
    setPane("list");
    focusAfter.current = selected && ordered.some((i) => i.id === selected) ? { row: selected } : ordered[0] ? { row: ordered[0].id } : { empty: true };
  };

  /* ── Sidebar ── */
  const nav: SidebarNode[] = [{ id: "all", label: "Every invoice", href: "#/all", icon: glyph(GLYPH.all), count: invoices.length }, ...STAGES.map((s) => ({ id: s.id, label: s.label, href: `#/${s.id}`, icon: glyph(s.icon), count: counts[s.id] }))];
  const clientNodes: SidebarNode[] = clients.map((c) => {
    const mine = invoices.filter((i) => i.client === c.id);
    const owed = mine.filter((i) => i.status === "sent").reduce((s, i) => s + invoiceTotals(i).total, 0);
    const late = mine.some((i) => stage(i) === "late");
    return {
      id: `client:${c.id}`,
      label: c.name,
      href: `#/client/${c.id}`,
      mark: owed ? (
        <span className={cn("text-[11px] tabular-nums", late ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
          <span className="sr-only">, owes </span>
          {formatMoney(owed).replace(/\.00$/, "")}
          {late && <span className="sr-only">, some of it late</span>}
        </span>
      ) : (
        <span className="text-muted-foreground" title="Nothing owed">
          {glyph(GLYPH.paid, "size-3.5")}
          <span className="sr-only">, nothing owed</span>
        </span>
      ),
    };
  });
  const viewLabel = view.startsWith("client:") ? (clients.find((c) => `client:${c.id}` === view)?.name ?? "Client") : view === "all" ? "Every invoice" : (STAGES.find((s) => s.id === view)?.label ?? "");
  const changeView = (v: InvoiceView) => {
    setView(v);
    const first = invRef.current.find((i) => (v.startsWith("client:") ? i.client === v.slice(7) : v === "all" || stageOf(i, today) === v));
    if (mode === "phone") setPane("list");
    else if (first && !(selected && invRef.current.some((i) => i.id === selected && (v.startsWith("client:") ? i.client === v.slice(7) : v === "all" || stageOf(i, today) === v)))) setSelected(first.id);
  };
  const tabStop = ordered.some((i) => i.id === selected) ? selected : (ordered[0]?.id ?? null);

  const dueText = (i: EditorInvoice) => {
    const st = stage(i);
    if (st === "draft") return { text: save[i.id] === "incomplete" ? "Draft, unfinished" : `Draft, ${formatDay(i.issued, true)}`, cls: "text-muted-foreground" };
    if (st === "paid") return { text: `Paid ${formatDay(i.paidOn ?? i.issued, true)}`, cls: "text-emerald-700 dark:text-emerald-400" };
    const d = daysBetween(today, addDays(i.issued, i.terms));
    if (d < 0) return { text: `${-d} day${d === -1 ? "" : "s"} late`, cls: "text-red-600 dark:text-red-400" };
    return { text: d === 0 ? "Due today" : `Due in ${d} day${d === 1 ? "" : "s"}`, cls: d <= 3 ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground" };
  };

  /* ── Panes ── */
  const list = (
    <section aria-label={`${viewLabel} invoices`} className={cn("flex min-h-0 min-w-0 flex-col", mode === "phone" ? "flex-1" : "w-[min(300px,38%)] shrink-0 border-r border-border")}>
      <div className="space-y-2 border-b border-border/70 p-3">
        <h1 className="truncate text-[15px] font-semibold">
          {viewLabel} <span className="font-normal text-muted-foreground tabular-nums">{visible.length}</span>
        </h1>
        <label className="flex h-8 items-center gap-2 rounded-[9px] border border-border bg-background px-2.5 focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ring">
          {glyph(GLYPH.search, "size-3.5 text-muted-foreground")}
          <span className="sr-only">Search invoices</span>
          <input ref={searchRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Number, client or work" className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/80 [&::-webkit-search-cancel-button]:hidden" />
          <kbd className="hidden rounded border border-border px-1 text-[10.5px] text-muted-foreground sm:inline">/</kbd>
        </label>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-1.5 pb-3">
        {ordered.length ? (
          <ul ref={listRef} aria-label="Invoices">
            {groups.map((g) => (
              <li key={g.id}>
                <p className="flex items-center justify-between px-2 pt-3 pb-1 text-[11.5px] text-muted-foreground" id={`${uid}-grp-${g.id}`}>
                  <span className="font-medium">{g.group}</span>
                  <span className="tabular-nums">{formatMoney(g.items.reduce((s, i) => s + invoiceTotals(i).total, 0))}</span>
                </p>
                <ul aria-labelledby={`${uid}-grp-${g.id}`} className="space-y-0.5">
                  {g.items.map((i) => {
                    const c = clientOf(i);
                    const due = dueText(i);
                    const current = i.id === selected && mode !== "phone";
                    return (
                      <li key={i.id}>
                        <button
                          type="button"
                          data-row={i.id}
                          tabIndex={i.id === tabStop ? 0 : -1}
                          aria-current={current || undefined}
                          onClick={() => select(i.id)}
                          onKeyDown={(e) => onRowKey(e, i.id)}
                          className={cn("relative grid w-full grid-cols-[1fr_auto] gap-x-3 rounded-[10px] px-2.5 py-2 text-left outline-none focus-visible:outline-2 focus-visible:outline-ring", current ? "bg-muted" : "hover:bg-muted/60")}
                        >
                          {current && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary" aria-hidden="true" />}
                          <span className="truncate text-[13px] font-medium">{c?.name ?? "No client"}</span>
                          <span className="text-right text-[13px] font-medium tabular-nums">{formatMoney(invoiceTotals(i).total)}</span>
                          <span className="truncate text-[11.5px] text-muted-foreground tabular-nums">{i.number}</span>
                          <span className={cn("text-right text-[11.5px]", due.cls)}>{due.text}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-4 py-10 text-center">
            <p ref={emptyRef} tabIndex={-1} className="text-[13px] font-medium outline-none">
              {query ? "No invoices match" : "Nothing here"}
            </p>
            <p className="mt-1 text-[12.5px] text-muted-foreground">{query ? "Try a number, a client or a word from a line." : "Press N for a new invoice."}</p>
          </div>
        )}
      </div>
    </section>
  );

  const saveLabel = open && editable ? ({ saving: "Saving…", failed: "Not saved", incomplete: "Needs a description", saved: "Saved" } as const)[save[open.id] ?? "saved"] : null;
  const problem = open && open.lines.length === 0 ? "Add a line before sending." : open?.lines.some((l) => !l.description.trim()) ? "Every line needs a description before sending." : null;

  const invoicePane = open ? (
    <section aria-labelledby={`${uid}-title`} className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border/70 px-4 py-2.5">
        {mode === "phone" && <Button variant="ghost" size="sm" icon={glyph(GLYPH.back)} aria-label="Back to invoices" onClick={back} className="-ml-1.5" />}
        <div className="flex min-w-[11rem] flex-1 items-center gap-2">
          <h2 id={`${uid}-title`} ref={titleRef} tabIndex={-1} className="whitespace-nowrap text-[14px] font-semibold tabular-nums outline-none">
            {open.number}
          </h2>
          <Badge size="sm" tone={STAGES.find((s) => s.id === openStage)?.tone ?? "neutral"} dot>
            {STAGE_WORD[openStage ?? "draft"]}
          </Badge>
          {saveLabel && (
            <span className={cn("min-w-0 truncate text-[12px]", save[open.id] === "failed" ? "text-red-600 dark:text-red-400" : save[open.id] === "incomplete" ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")} aria-hidden="true">
              {saveLabel}
            </span>
          )}
          {openStage === "paid" && open.paidOn && <span className="truncate text-[12px] text-muted-foreground max-[440px]:hidden">{`${formatDay(open.paidOn, true)}, ${METHOD_LABEL[open.paidBy ?? "bank"].toLowerCase()}`}</span>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {openStage !== "paid" && (
            <Button variant="ghost" size="sm" icon={glyph(openStage === "draft" ? GLYPH.trash : GLYPH.bell)} aria-label={openStage === "draft" ? `Delete draft ${open.number}` : `Email a nudge for ${open.number}`} onClick={secondaryAction} />
          )}
          <Button ref={primaryRef} size="sm" variant={openStage === "paid" ? "secondary" : "primary"} icon={glyph(openStage === "draft" ? GLYPH.send : openStage === "paid" ? GLYPH.copy : GLYPH.coin)} onClick={primaryAction} aria-haspopup={openStage === "draft" ? "dialog" : undefined}>
            {openStage === "draft" ? "Send…" : openStage === "paid" ? "Copy as draft" : "Record payment"}
          </Button>
          {mode === "wide" ? (
            <Button variant="ghost" size="sm" icon={glyph(GLYPH.panel)} aria-label="Invoice details" aria-pressed={panel} onClick={() => setPanel((p) => !p)} />
          ) : (
            <Button variant="ghost" size="sm" icon={glyph(GLYPH.panel)} aria-label="Invoice details" aria-haspopup="dialog" onClick={() => setSheet(true)} />
          )}
        </div>
      </header>
      <div className="@container min-h-0 flex-1 overflow-y-auto overscroll-contain bg-muted/35 p-3 sm:p-6">
        <InvoiceDocument
          invoice={open}
          client={clientOf(open)}
          business={business}
          editable={editable}
          onLine={(id, patch) => editDraft((i) => ({ lines: i.lines.map((l: InvoiceLine) => (l.id === id ? { ...l, ...patch } : l)) }))}
          onAddLine={() => {
            const id = newId("l");
            editDraft((i) => ({ lines: [...i.lines, { id, description: "", quantity: 1, unitPrice: 0 }] }));
            setDocFocus({ line: id, field: "description" });
            say("Line added.");
          }}
          onRemoveLine={removeLine}
          onMoveLine={moveLine}
          onNotes={(v) => editDraft({ notes: v })}
          focusTarget={docFocus}
          onFocused={clearDocFocus}
        />
      </div>
    </section>
  ) : (
    <section aria-label="Invoice" className="grid min-h-0 flex-1 place-items-center p-6 text-center">
      <div>
        <p className="text-[13px] font-medium">No invoice open</p>
        <p className="mt-1 text-[12.5px] text-muted-foreground">Pick one from the list, or press N to start one.</p>
      </div>
    </section>
  );

  const panelBody = open ? <DetailsPanel invoice={open} clients={clients} editable={editable} onPatch={(patch, text) => (editable ? (editDraft(patch), say(text)) : (patchInvoice(open.id, patch), say(text)))} /> : null;

  return (
    <div className={cn(layout === "fill" ? "h-full min-h-0 [container-type:size]" : "min-h-dvh", className)}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        workspaces={[{ id: "biz", name: business.name, description: `${counts.late} late, ${counts.waiting} waiting` }]}
        workspace="biz"
        nav={nav}
        active={view}
        onSelect={(n) => changeView(n.id as InvoiceView)}
        groups={[{ id: "clients", label: "Clients", collapsible: false, items: clientNodes }]}
        breadcrumb={[{ label: business.name }, { label: viewLabel }]}
        actions={
          <Button size="sm" icon={glyph(GLYPH.plus)} onClick={newInvoice}>
            <span className="max-[440px]:sr-only">New invoice</span>
          </Button>
        }
        sidebarFooter={
          <div>
            <p className="text-[12px] text-muted-foreground">Money in, {monthName}</p>
            <p className="mt-0.5 text-[18px] font-semibold tracking-tight">
              <TickNumber value={received} format={formatMoney} ms={900} />
            </p>
            <p className="text-[11.5px] text-muted-foreground">
              {counts.late ? `${formatMoney(invoices.filter((i) => stage(i) === "late").reduce((s, i) => s + invoiceTotals(i).total, 0))} still late` : "Nothing late"}
            </p>
          </div>
        }
      >
        <div onKeyDown={onKey} className={cn("flex min-h-0 min-w-0", layout === "fill" ? "h-[calc(100cqh-3.5rem)]" : "h-[calc(100dvh-3.5rem)]")}>
          {mode === "phone" ? (pane === "list" || !open ? list : invoicePane) : list}
          {mode !== "phone" && invoicePane}
          {mode === "wide" && open && panel && (
            <aside aria-label="Invoice details" className="w-[300px] shrink-0 overflow-y-auto overscroll-contain border-l border-border">
              {panelBody}
            </aside>
          )}
        </div>
      </AppShell>
      <Sheet open={sheet && mode !== "wide" && !!open} onOpenChange={setSheet} title={open ? `${open.number} details` : "Details"} bodyClassName="p-0">
        {mode !== "wide" && panelBody}
      </Sheet>
      {open && openTotals && sending > 0 && <SendDialog key={sending} open onOpenChange={(o) => { if (o) return; setSending(0); focusAfter.current = { primary: true }; }} invoice={open} client={clientOf(open)} total={openTotals.total} onSend={doSend} problem={problem} from={business.name} />}
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
