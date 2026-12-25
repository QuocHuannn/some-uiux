"use client";
/** @registry name="template-crm" type="block" title="CRM" description="A small CRM on the App Shell: a contacts table, a deal pipeline, a record page with header, timeline, lead score, enrichment panel and AI email draft, and a settings page. Demo data and stand-in AI calls: replace them with yours." */

/**
 * CrmTemplate: a small CRM on the App Shell. Contacts (a sortable, searchable table), Deals (the pipeline board),
 * a record page (header, AI email draft, activity timeline with a note field, lead score, enrichment panel) and
 * Settings. The data and every AI call are plain arrays and stand-in functions in template-crm-data.ts: pass your
 * own as props. Nothing is fetched here.
 */
import { useCallback, useMemo, useState, type MouseEvent, type ReactNode } from "react";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { DealPipeline, type Deal, type PipelineStage } from "@/components/ui/some-uiux/blocks/crm/deal-pipeline";
import { RecordHeader } from "@/components/ui/some-uiux/blocks/crm/record-header";
import { RecordTimeline } from "@/components/ui/some-uiux/blocks/crm/record-timeline";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { UserMenu } from "@/components/ui/some-uiux/user-menu";
import { AiEmailDraft, type DraftRequest, type DraftResult, type OutgoingEmail } from "../ai-email-draft/ai-email-draft";
import { EnrichmentPanel } from "../enrichment-panel/enrichment-panel";
import type { EnrichmentChange, EnrichmentField } from "../enrichment-panel/enrichment-panel-utils";
import { LeadScore } from "../lead-score/lead-score";
import type { ExplainContext } from "../lead-score/lead-score-utils";
import { CrmImportFlow } from "../template-import-wizard/template-import-wizard";
import { createMemoryImportAdapter, DEMO_MEMBERS, type ImportAdapter, type Rec } from "../import-core";
import { demoAvatar } from "./demo-avatars";
import {
  CONTACTS,
  DEALS,
  MEMBERS,
  STAGES,
  TODAY,
  demoDraftEmail,
  demoEnrich,
  demoExplainScore,
  demoSendEmail,
  emailFacts,
  type CrmContact,
  type CrmMember,
  type ScoreExplanation,
} from "./template-crm-data";

export type { CrmContact, CrmMember, ScoreExplanation } from "./template-crm-data";

const glyph = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const NAV_ICONS = {
  contacts: glyph("M8 6a2.25 2.25 0 1 0 0-4.5A2.25 2.25 0 0 0 8 6zM3.5 14c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5"),
  deals: glyph("M2.5 2.5h4v8h-4zM9.5 2.5h4v5h-4z"),
  settings: glyph("M3 4.5h6M11.5 4.5H13M3 11.5h1.5M7 11.5h6M9 3v3M5 10v3"),
};

const WORKSPACES = [{ id: "fieldnotes", name: "Fieldnotes Sales", description: "Team · 4 members" }];

const STAGE_TONE: Record<string, BadgeTone> = { lead: "neutral", qualified: "accent", proposal: "info", negotiation: "warning", won: "success" };
const money = (n: number) => `$${n.toLocaleString("en-US")}`;

type Page = "contacts" | "deals" | "settings" | "record" | "import";

export interface CrmTemplateProps {
  contacts?: CrmContact[];
  deals?: Deal[];
  stages?: PipelineStage[];
  members?: CrmMember[];
  /** A picture for a person. Without it the avatars show initials. */
  avatarFor?: (name: string) => string | undefined;
  onExplainScore?: (contact: CrmContact, ctx: ExplainContext, signal: AbortSignal) => Promise<ScoreExplanation>;
  onDraftEmail?: (contact: CrmContact, request: DraftRequest, signal: AbortSignal) => Promise<DraftResult>;
  onSendEmail?: (contact: CrmContact, email: OutgoingEmail) => Promise<void>;
  onEnrich?: (contact: CrmContact, signal: AbortSignal) => Promise<EnrichmentField[]>;
  onApply?: (contact: CrmContact, changes: EnrichmentChange[]) => void | Promise<void>;
  onAddNote?: (contact: CrmContact, text: string) => void | Promise<void>;
  /** More cards in the side column of a record, under the enrichment panel. */
  recordAside?: (contact: CrmContact) => ReactNode;
  /** What the Import button on Contacts writes through. */
  importAdapter?: ImportAdapter;
  layout?: "page" | "fill";
  embedded?: boolean;
  labelPrefix?: string;
  className?: string;
}

function PageHead({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 pb-2">
      <div className="flex min-w-0 flex-col gap-1.5">
        <h1 className="text-[20px] leading-[22px] font-semibold tracking-[-0.01em]">{title}</h1>
        <p className="max-w-prose text-[13.5px] leading-6 text-muted-foreground">{children}</p>
      </div>
      {action}
    </header>
  );
}

const Card = ({ title, count, children, className }: { title: string; count?: number; children: ReactNode; className?: string }) => (
  <section className={`overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)] ${className ?? ""}`}>
    <h2 className="border-b px-5 py-4 text-[15px] font-semibold">
      {title}
      {count != null && <span className="ml-1.5 font-normal text-muted-foreground">{count}</span>}
    </h2>
    {children}
  </section>
);

export function CrmTemplate({
  contacts: contactsProp = CONTACTS,
  deals: dealsProp = DEALS,
  stages = STAGES,
  members = MEMBERS,
  avatarFor = demoAvatar,
  onExplainScore = demoExplainScore,
  onDraftEmail = demoDraftEmail,
  onSendEmail = demoSendEmail,
  onEnrich = demoEnrich,
  onApply,
  onAddNote,
  recordAside,
  importAdapter,
  layout = "page",
  embedded,
  labelPrefix,
  className,
}: CrmTemplateProps) {
  const [page, setPage] = useState<Page>("contacts");
  const [recordId, setRecordId] = useState<string | undefined>(contactsProp.find((c) => c.id === "maya")?.id ?? contactsProp[0]?.id);
  const [contacts, setContacts] = useState(contactsProp);
  const [deals, setDeals] = useState(dealsProp);
  const [workspace, setWorkspace] = useState("Fieldnotes Sales");
  const [fresh, setFresh] = useState<string[]>([]);
  const [notes, setNotes] = useState<Record<string, CrmContact["events"]>>({});

  const adapter = useMemo(() => importAdapter ?? createMemoryImportAdapter(), [importAdapter]);
  /** New contacts from an import land at the top of the table, highlighted. */
  const addImported = (recs: Rec[]) => {
    const added = recs.map((r): CrmContact => {
      const id = r.id;
      const v = r.values;
      const owner = DEMO_MEMBERS.find((m) => m.id === r.owner)?.name ?? "Noor Haddad";
      return {
          ...CONTACTS[3]!,
          id,
          name: v.name || v.email || "Unnamed",
          role: v.title ?? "",
          company: v.company ?? "",
          email: v.email ?? "",
          phone: v.phone,
          stage: "lead",
          owner,
          tags: [],
          lastTouch: "Just now",
          dealAmount: 0,
          events: [],
          thread: [],
          signals: [],
          score: 40,
          previousScore: undefined,
          details: { industry: "", employees: "", hq: "", website: "" },
      };
    });
    setContacts((cs) => [...added, ...cs]);
    setFresh(added.map((c) => c.id));
  };
  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href]")) e.preventDefault();
  };
  const record = contacts.find((c) => c.id === recordId);
  const stageTitle = useCallback((id: string) => stages.find((s) => s.id === id)?.title ?? id, [stages]);
  const open = (c: CrmContact) => {
    setRecordId(c.id);
    setPage("record");
  };

  const nav: SidebarNode[] = [
    { id: "contacts", label: "Contacts", href: "#/contacts", icon: NAV_ICONS.contacts, count: contacts.length },
    { id: "deals", label: "Deals", href: "#/deals", icon: NAV_ICONS.deals },
    { id: "settings", label: "Settings", href: "#/settings", icon: NAV_ICONS.settings },
  ];
  const activeNav = page === "record" || page === "import" ? "contacts" : page;

  const columns = useMemo<DataColumn<CrmContact>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        accessor: "name",
        sortable: true,
        cell: (c) => (
          <span className="flex items-center gap-2.5">
            <Avatar label={c.name} src={avatarFor(c.name)} size="sm" shape="square" decorative />
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="truncate font-medium">{c.name}</span>
              <span className="truncate text-[12px] text-muted-foreground">{c.role}</span>
            </span>
          </span>
        ),
        width: "27%",
      },
      { id: "company", header: "Company", accessor: "company", sortable: true },
      {
        id: "stage",
        header: "Stage",
        accessor: (c) => stageTitle(c.stage),
        sortable: true,
        cell: (c) => (
          <Badge tone={STAGE_TONE[c.stage] ?? "neutral"} dot>
            {stageTitle(c.stage)}
          </Badge>
        ),
      },
      { id: "owner", header: "Owner", accessor: "owner", sortable: true },
      { id: "lastTouch", header: "Last touch", accessor: "lastTouch" },
      { id: "dealAmount", header: "Open deal", accessor: "dealAmount", sortable: true, align: "end", cell: (c) => <span className="tabular-nums">{money(c.dealAmount)}</span> },
    ],
    [avatarFor, stageTitle],
  );

  const open$ = deals.filter((d) => d.stage !== "won");
  const openTotal = open$.reduce((s, d) => s + d.amount, 0);

  let body: ReactNode;
  if (page === "import") {
    body = (
      <CrmImportFlow
        embedded
        adapter={adapter}
        onCancel={() => setPage("contacts")}
        onDone={(result) => {
          setPage("contacts");
          if (result) setFresh(result.createdIds);
        }}
        onContactsAdded={addImported}
        onContactsRemoved={(ids) => setContacts((cs) => cs.filter((c) => !ids.includes(c.id)))}
      />
    );
  } else if (page === "contacts") {
    body = (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-6">
        <PageHead
          title="Contacts"
          action={
            <Button variant="primary" size="sm" onClick={() => setPage("import")}>
              Import
            </Button>
          }
        >
          {contacts.length} people across {new Set(contacts.map((c) => c.company)).size} companies. Pick one to open the record.
        </PageHead>
        <DataTable<CrmContact>
          rows={contacts}
          columns={columns}
          getRowId={(c) => c.id}
          aria-label="Contacts"
          defaultSort={[{ id: "dealAmount", desc: true }]}
          pageSize={false}
          onRowClick={open}
          rowClassName={(c) => (fresh.includes(c.id) ? "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_8%,transparent)]" : undefined)}
        />
      </div>
    );
  } else if (page === "deals") {
    body = (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-6">
        <PageHead title="Deals">
          {money(openTotal)} open across {open$.length} deals. Drag a card, or lift it with Space and move it with the arrows.
        </PageHead>
        <DealPipeline
          stages={stages}
          deals={deals}
          onDealsChange={setDeals}
          onDealOpen={(d) => {
            const c = contacts.find((x) => x.company === d.company);
            if (c) open(c);
          }}
          today={TODAY}
          surface="none"
          aria-label="Deal pipeline"
        />
      </div>
    );
  } else if (page === "settings") {
    body = (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-6">
        <PageHead title="Settings">The workspace, the people in it and the stages a deal moves through.</PageHead>
        <Card title="Workspace">
          <div className="flex flex-col gap-1.5 px-5 py-4">
            <label htmlFor={`${labelPrefix ?? ""}ws-name`} className="text-[13px] font-medium">
              Workspace name
            </label>
            <Input id={`${labelPrefix ?? ""}ws-name`} value={workspace} onChange={(e) => setWorkspace(e.target.value)} className="max-w-sm" />
            <p className="text-[12.5px] text-muted-foreground">Shown in the sidebar and in emails to your team.</p>
          </div>
        </Card>
        <div className="grid gap-6 @3xl:grid-cols-2">
          <Card title="Members" count={members.length}>
            <ul className="divide-y">
              {members.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-5 py-3">
                  <Avatar label={m.name} src={avatarFor(m.name)} size="md" shape="square" decorative />
                  <span className="flex min-w-0 flex-1 flex-col leading-tight">
                    <span className="truncate text-[14px] font-medium">{m.name}</span>
                    <span className="truncate text-[12.5px] text-muted-foreground">{m.email}</span>
                  </span>
                  <Badge tone={m.role === "Admin" ? "accent" : "neutral"}>{m.role}</Badge>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Pipeline stages">
            <ol className="divide-y">
              {stages.map((s, i) => (
                <li key={s.id} className="flex items-center gap-4 px-5 py-3.5">
                  <span className="w-3 text-[13px] text-muted-foreground tabular-nums">{i + 1}</span>
                  <span className="flex-1 text-[14px] font-medium">{s.title}</span>
                  <Badge tone={STAGE_TONE[s.id] ?? "neutral"} dot>
                    {Math.round(s.probability * 100)}% likely
                  </Badge>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    );
  } else if (record) {
    const owner = record.owner;
    const c = record;
    body = (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-5 py-6">
        <RecordHeader
          name={c.name}
          role={c.role}
          company={c.company}
          image={avatarFor(c.name)}
          stage={{ label: stageTitle(c.stage), tone: STAGE_TONE[c.stage] }}
          owner={{ name: owner, src: avatarFor(owner) }}
          tags={c.tags}
          email={c.email}
          phone={c.phone}
          facts={[
            { label: "Last touch", value: c.lastTouch },
            { label: "Open deal", value: money(c.dealAmount) },
            ...(c.details.industry ? [{ label: "Industry", value: c.details.industry }] : []),
            ...(c.details.hq ? [{ label: "HQ", value: c.details.hq }] : []),
          ]}
        />
        <div className="grid items-start gap-5 @4xl:grid-cols-[minmax(0,1fr)_384px]">
          <div className="flex min-w-0 flex-col gap-5">
              <AiEmailDraft
                key={`draft-${c.id}`}
                to={{ name: c.name, email: c.email, avatar: avatarFor(c.name) }}
                subject="Re: pricing for the team plan"
                thread={c.thread}
                facts={emailFacts(c)}
                onDraft={(req, signal) => onDraftEmail(c, req, signal)}
                onSend={(email) => onSendEmail(c, email)}
                agentName="Email agent"
              />
            <RecordTimeline
              key={`timeline-${c.id}`}
              events={[...(notes[c.id] ?? []), ...c.events]}
              timeZone="UTC"
              avatarFor={avatarFor}
              onAddNote={async (text) => {
                await onAddNote?.(c, text);
                setNotes((n) => ({ ...n, [c.id]: [{ id: `n${Date.now()}`, kind: "note", at: new Date().toISOString(), title: "Note", author: "Noor Haddad", body: text }, ...(n[c.id] ?? [])] }));
              }}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-5">
            <LeadScore
              key={`score-${c.id}`}
              score={c.score}
              previousScore={c.previousScore}
              signals={c.signals}
              subject={c.name}
              onExplain={(ctx, signal) => onExplainScore(c, ctx, signal)}
            />
            <EnrichmentPanel
              key={`enrich-${c.id}`}
              subject={c.company}
              title="Company details"
              fields={[]}
              onEnrich={(signal) => onEnrich(c, signal)}
              onApply={async (changes) => {
                await onApply?.(c, changes);
                setContacts((cs) =>
                  cs.map((x) => {
                    if (x.id !== c.id) return x;
                    const details = { ...x.details };
                    for (const ch of changes) if (ch.key in details) (details as Record<string, string>)[ch.key] = ch.value;
                    return { ...x, details };
                  }),
                );
              }}
            />
            {recordAside?.(c)}
          </div>
        </div>
      </div>
    );
  }

  const crumb = [
    { label: workspace, href: "#/contacts" },
    ...(page === "contacts" ? [{ label: "Contacts" }] : []),
    ...(page === "deals" ? [{ label: "Deals" }] : []),
    ...(page === "settings" ? [{ label: "Settings" }] : []),
    ...(page === "record" && record ? [{ label: "Contacts", href: "#/contacts" }, { label: record.name }] : []),
    ...(page === "import" ? [{ label: "Contacts", href: "#/contacts" }, { label: "Import" }] : []),
  ];

  return (
    <div onClickCapture={keepHere} className={`@container ${className ?? ""}`}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        mobileBelow={embedded ? 100_000 : undefined}
        workspaces={WORKSPACES.map((w) => ({ ...w, name: workspace }))}
        workspace="fieldnotes"
        nav={nav}
        active={activeNav}
        onSelect={(n) => {
          if (n.id === "contacts" || n.id === "deals" || n.id === "settings") setPage(n.id);
        }}
        onHome={() => setPage("contacts")}
        breadcrumb={crumb}
        search={embedded ? undefined : { onOpen: () => {} }}
        actions={
          embedded ? (
            <button type="button" aria-label="Search" className="grid size-8 place-items-center rounded-[9px] text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 [&_svg]:size-4">
              {glyph("M7 12.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM14.5 14.5l-3.6-3.6")}
            </button>
          ) : undefined
        }
        user={<UserMenu user={{ name: "Noor Haddad", email: "noor@fieldnotes.example.com" }} items={[{ id: "profile", label: "Profile" }]} onSignOut={() => {}} sheet="never" />}
      >
        {body}
      </AppShell>
    </div>
  );
}

export default CrmTemplate;
