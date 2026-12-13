"use client";

/**
 * Adapted from tremorlabs/template-insights (MIT, © 2025 Tremor Labs, Inc.) src/app/settings/billing/page.tsx @c94ef1f
 * and arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan) src/app/(main)/dashboard/invoice/_components @5758ace.
 *
 * BillingTemplate: the billing pages of a SaaS workspace on the App Shell. Overview has the current plan with
 * Change plan (plans, monthly or yearly, seats, proration) and Cancel / Resume, the next invoice, usage meters
 * with a daily chart, the card on file, the billing contact and recent invoices. Invoices is a searchable table
 * with CSV export that opens one invoice as a page (download, print, email receipt, pay). Payment methods lists
 * the cards and edits the billing contact.
 *
 * Every number and name is in billing-data.tsx: a fictional workspace in US dollars. Replace it with yours.
 */
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { ToastProvider, useToast } from "@/components/ui/some-uiux/toast";
import { UserMenu } from "@/components/ui/some-uiux/user-menu";
import { cn } from "@/lib/some-uiux/utils";
import { CARDS, CONTACT, DEFAULT_CARD, ICON, INVOICES, NOW, DAY, SUBSCRIPTION, glyph, planOf, renewalCharge, totalOf, usd, type Card, type Invoice, type PlanChange } from "./billing-data";
import { CancelDialog, CardDialog, ChangePlanDialog, type PlanChoice } from "./billing-dialogs";
import { InvoiceDetail, downloadInvoice, printInvoice } from "./billing-invoice";
import { ContactPanel, NextInvoicePanel, PaymentPanel, PlanPanel, RecentInvoices, UsagePanel, day, nextInvoice } from "./billing-parts";
import { CardsPanel, ContactForm, InvoicesView } from "./billing-views";

type View = "overview" | "invoices" | "payment";
const VIEW_LABEL: Record<View, string> = { overview: "Billing", invoices: "Invoices", payment: "Payment methods" };
const VIEW_INTRO: Record<View, string> = {
  overview: "Your plan, what you've used this period, and what you'll pay next.",
  invoices: "Every invoice for Halden. Open one to download, print or pay it.",
  payment: "Cards that pay your invoices, and where the invoices go.",
};

/** The nearest scrolling ancestor, or null for the window. */
function scroller(el: HTMLElement | null): HTMLElement | null {
  for (let p = el?.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight) return p;
  }
  return null;
}

export interface BillingTemplateProps {
  /** "page": the window scrolls and the sidebar and topbar stick. "fill": the page fills its parent and the main column scrolls. Default "page". */
  layout?: "page" | "fill";
  /** For a page shown inside another page: no second main or aside landmark. */
  embedded?: boolean;
  /** Prefixes the shell's landmark names so several previews on one page stay unique. */
  labelPrefix?: string;
  className?: string;
}

export function BillingTemplate(props: BillingTemplateProps) {
  return (
    <ToastProvider>
      <BillingApp {...props} />
    </ToastProvider>
  );
}

function BillingApp({ layout = "page", embedded, labelPrefix, className }: BillingTemplateProps) {
  const toast = useToast();
  const [view, setView] = useState<View>("overview");
  const [openId, setOpenId] = useState<string | null>(null);
  const [sub, setSub] = useState(SUBSCRIPTION);
  const [invoices, setInvoices] = useState<Invoice[]>(INVOICES);
  const [cards, setCards] = useState<Card[]>(CARDS);
  const [defaultCard, setDefaultCard] = useState(DEFAULT_CARD);
  const [contact, setContact] = useState(CONTACT);
  const [planDialog, setPlanDialog] = useState({ open: false, key: 0 });
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cardDialog, setCardDialog] = useState<{ open: boolean; key: number; mode: "add" | "update" }>({ open: false, key: 0, mode: "add" });
  const [paying, setPaying] = useState(false);
  const payTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(payTimer.current), []);

  // After a view change, focus moves to the new heading (or a field) and the page starts at the top.
  const root = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<string | null>(null);
  const heading = useRef<HTMLHeadingElement | null>(null);
  useEffect(() => {
    const sel = pendingFocus.current;
    if (!sel) return;
    pendingFocus.current = null;
    const el = sel === "heading" ? heading.current : root.current?.querySelector<HTMLElement>(sel);
    if (!el) return;
    const s = scroller(el);
    if (sel === "heading") {
      if (s) s.scrollTop = 0;
      else if (!embedded) window.scrollTo({ top: 0 });
    }
    el.focus({ preventScroll: sel === "heading" });
  });

  const go = (v: View, focus = "heading") => {
    setView(v);
    setOpenId(null);
    pendingFocus.current = focus;
  };
  const openInvoice = (id: string) => {
    setView("invoices");
    setOpenId(id);
    pendingFocus.current = "heading";
  };

  const card = cards.find((c) => c.id === defaultCard);
  const open = invoices.filter((i) => i.status === "open");
  const invoice = openId ? invoices.find((i) => i.id === openId) : undefined;
  // The next charge: the usage invoice on the 1st if it has anything to pay, else the plan's renewal.
  const next = useMemo(() => {
    const upcoming = nextInvoice(sub);
    const total = Math.max(0, totalOf(upcoming.lines));
    if (total > 0) return { date: upcoming.date, total };
    if (sub.cancelAtPeriodEnd) return null;
    return { date: sub.periodEnd, total: renewalCharge(sub, upcoming.creditLeft) };
  }, [sub]);

  /* ── Plan ── */

  const confirmPlan = (choice: PlanChoice, change: PlanChange) => {
    const from = planOf(sub.plan);
    const to = planOf(choice.plan);
    let created: Invoice | null = null;
    if (change.net > 0) {
      const n = Math.max(...invoices.map((i) => Number(i.number.slice(4)))) + 1;
      created = {
        id: `inv-${n}`,
        number: `INV-${n}`,
        date: NOW,
        due: NOW,
        status: "paid",
        summary: `Plan change to ${to.name}${choice.interval === "year" ? ", yearly" : ""}`,
        lines: [
          { description: `${to.name} plan, ${choice.seats} seats`, detail: `${day(change.periodStart === sub.periodStart ? NOW : change.periodStart)} – ${day(change.periodEnd - DAY)}`, qty: 1, unit: change.charge },
          { description: `Unused time on ${from.name}`, detail: `${change.daysLeft} of ${change.periodDays} days`, qty: 1, unit: -change.credit },
        ],
        paidWith: card?.last4,
        paidAt: NOW,
      };
      setInvoices((xs) => [created!, ...xs]);
    }
    setSub((s) => ({ ...s, ...choice, periodStart: change.periodStart, periodEnd: change.periodEnd, cancelAtPeriodEnd: false, credit: change.net < 0 ? s.credit - change.net : s.credit }));
    setPlanDialog((d) => ({ ...d, open: false }));
    const made = created;
    toast({
      tone: "success",
      title: from.id === to.id ? `${to.name} plan updated` : `Switched to ${to.name}`,
      description: made ? `${usd(totalOf(made.lines))} charged to the card ending in ${card?.last4}. ${made.number} is in Invoices.` : change.net < 0 ? `${usd(-change.net)} credit goes to your next invoice.` : "Nothing to pay today.",
      action: made ? { label: "View", onClick: () => openInvoice(made.id) } : undefined,
    });
  };

  const resume = () => {
    setSub((s) => ({ ...s, cancelAtPeriodEnd: false }));
    toast({ tone: "success", title: "Plan resumed", description: `It renews on ${day(sub.periodEnd)}.` });
  };
  const cancel = () => {
    setSub((s) => ({ ...s, cancelAtPeriodEnd: true }));
    setCancelOpen(false);
    toast({ tone: "warning", title: "Plan canceled", description: `You keep access until ${day(sub.periodEnd)}.`, action: { label: "Undo", onClick: () => setSub((s) => ({ ...s, cancelAtPeriodEnd: false })) } });
  };

  /* ── Cards ── */

  const saveCard = (c: Card, makeDefault: boolean) => {
    setCards((xs) => [...xs.filter((x) => x.id !== c.id), c]);
    if (makeDefault) setDefaultCard(c.id);
    setCardDialog((d) => ({ ...d, open: false }));
    toast({ tone: "success", title: `Card ending in ${c.last4} saved`, description: makeDefault ? "It's now your default card." : "Make it the default from Payment methods." });
  };
  const makeDefault = (id: string) => {
    setDefaultCard(id);
    toast({ tone: "success", title: `Card ending in ${cards.find((c) => c.id === id)?.last4} is now the default`, description: "It pays every new invoice." });
  };
  const removeCard = (id: string) => {
    const index = cards.findIndex((c) => c.id === id);
    const removed = cards[index];
    if (!removed) return;
    setCards((xs) => xs.filter((c) => c.id !== id));
    toast({
      title: `Card ending in ${removed.last4} removed`,
      action: { label: "Undo", onClick: () => setCards((xs) => (xs.some((c) => c.id === id) ? xs : [...xs.slice(0, index), removed, ...xs.slice(index)])) },
    });
  };

  /* ── Invoices ── */

  const download = (inv: Invoice) => {
    downloadInvoice(inv, contact);
    toast({ title: `${inv.number}.html downloaded`, description: "Open it and print to save a PDF." });
  };
  const pay = (inv: Invoice) => {
    if (paying) return;
    setPaying(true);
    payTimer.current = setTimeout(() => {
      setInvoices((xs) => xs.map((x) => (x.id === inv.id ? { ...x, status: "paid", paidWith: card?.last4, paidAt: NOW } : x)));
      setPaying(false);
      toast({ tone: "success", title: `${inv.number} paid`, description: `${usd(totalOf(inv.lines))} charged to the card ending in ${card?.last4}.` });
    }, 800);
  };

  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href^='#']")) e.preventDefault();
  };

  const nav: SidebarNode[] = [
    { id: "overview", label: "Overview", href: "#/billing", icon: glyph(ICON.overview) },
    { id: "invoices", label: "Invoices", href: "#/billing/invoices", icon: glyph(ICON.invoices), count: open.length || undefined },
    { id: "payment", label: "Payment methods", href: "#/billing/payment", icon: glyph(ICON.card) },
  ];
  const crumbs = [
    { label: "Halden", href: "#/billing", onClick: () => go("overview") },
    invoice ? { label: "Invoices", href: "#/billing/invoices", onClick: () => go("invoices") } : { label: VIEW_LABEL[view] },
    ...(invoice ? [{ label: invoice.number }] : []),
  ];
  const plan = planOf(sub.plan);

  return (
    <div ref={root} onClickCapture={keepHere} className={cn(layout === "fill" && "h-full", className)}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        sidebarWidth={232}
        workspaces={[{ id: "halden", name: "Halden", description: "Business · 24 members" }]}
        workspace="halden"
        nav={nav}
        active={view}
        onSelect={(n) => go(n.id as View)}
        onHome={() => go("overview")}
        breadcrumb={crumbs}
        search={{ label: "Search invoices", onOpen: () => go("invoices", "input[aria-label='Search invoices']") }}
        sidebarFooter={
          <div className="flex flex-col gap-2 rounded-lg bg-muted/60 px-3 py-3">
            <p className="flex items-center justify-between gap-2 text-[13.5px] font-medium">
              {`${plan.name} plan`}
              <Badge size="sm" tone={sub.cancelAtPeriodEnd ? "warning" : "success"}>
                {sub.cancelAtPeriodEnd ? "Canceling" : "Active"}
              </Badge>
            </p>
            <p className="text-[12.5px] text-muted-foreground">{`${sub.cancelAtPeriodEnd ? "Ends" : "Renews"} ${day(sub.periodEnd)}`}</p>
            <Button size="sm" variant="secondary" onClick={() => setPlanDialog((d) => ({ open: true, key: d.key + 1 }))}>
              Change plan
            </Button>
          </div>
        }
        user={
          <UserMenu
            user={{ name: "Mara Lindqvist", email: "mara@halden.example" }}
            items={[
              { id: "billing", label: "Billing" },
              { id: "invoices", label: "Invoices" },
            ]}
            onSelect={(item) => go(item.id === "invoices" ? "invoices" : "overview")}
            onSignOut={() => toast({ title: "You stay signed in", description: "Signing out is turned off in this demo." })}
            sheet="never"
          />
        }
      >
        <div className="flex w-full flex-col gap-6 px-5 pt-6 pb-10">
          {invoice ? (
            <InvoiceDetail
              invoice={invoice}
              contact={contact}
              paying={paying}
              headingRef={(el) => void (heading.current = el)}
              onBack={() => go("invoices")}
              onDownload={() => download(invoice)}
              onPrint={() => printInvoice(invoice, contact)}
              onEmail={() => toast({ tone: "success", title: "Receipt sent", description: `${invoice.number} went to ${contact.email}.` })}
              onPay={() => pay(invoice)}
            />
          ) : (
            <>
              <header className="flex min-w-0 flex-col gap-[9px]">
                <h1 ref={heading} tabIndex={-1} className="relative top-px text-[19px] leading-5 font-semibold tracking-[-0.01em] outline-none">
                  {VIEW_LABEL[view]}
                </h1>
                <p className="text-[14px] leading-[22px] text-muted-foreground">{VIEW_INTRO[view]}</p>
              </header>

              {view === "overview" && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
                  <PlanPanel sub={sub} onChange={() => setPlanDialog((d) => ({ open: true, key: d.key + 1 }))} onCancel={() => setCancelOpen(true)} onResume={resume} className="lg:col-span-2" />
                  <NextInvoicePanel sub={sub} card={card} className="lg:col-span-2 xl:col-span-1" />
                  <UsagePanel sub={sub} className="lg:col-span-2 xl:col-span-3" />
                  <RecentInvoices invoices={invoices.slice(0, 8)} onOpen={openInvoice} onViewAll={() => go("invoices")} className="lg:col-span-2 xl:row-span-2" />
                  <PaymentPanel card={card} others={cards.length - (card ? 1 : 0)} next={next} onUpdate={() => setCardDialog((d) => ({ open: true, key: d.key + 1, mode: card ? "update" : "add" }))} onManage={() => go("payment")} />
                  <ContactPanel contact={contact} onEdit={() => go("payment", "#billing-email")} />
                </div>
              )}

              {view === "invoices" && <InvoicesView invoices={invoices} next={next} onOpen={openInvoice} onDownload={download} onExported={(n) => toast({ tone: "success", title: `Exported ${n} ${n === 1 ? "invoice" : "invoices"}`, description: "Saved as a CSV file." })} />}

              {view === "payment" && (
                <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                  <CardsPanel cards={cards} defaultId={defaultCard} onAdd={() => setCardDialog((d) => ({ open: true, key: d.key + 1, mode: "add" }))} onReplace={() => setCardDialog((d) => ({ open: true, key: d.key + 1, mode: "update" }))} onMakeDefault={makeDefault} onRemove={removeCard} />
                  <ContactForm contact={contact} onSave={setContact} />
                </div>
              )}
            </>
          )}
        </div>
      </AppShell>

      <ChangePlanDialog key={`plan-${planDialog.key}`} open={planDialog.open} onOpenChange={(o) => setPlanDialog((d) => ({ ...d, open: o }))} sub={sub} onConfirm={confirmPlan} />
      <CancelDialog open={cancelOpen} onOpenChange={setCancelOpen} sub={sub} onConfirm={cancel} />
      <CardDialog key={`card-${cardDialog.key}`} open={cardDialog.open} mode={cardDialog.mode} onOpenChange={(o) => setCardDialog((d) => ({ ...d, open: o }))} onSave={saveCard} />
    </div>
  );
}
