"use client";
/** @registry name="template-docs-site" type="block" title="Docs site" description="A docs site in one component: a home with search and category cards, then pages with the docs sidebar, page header, install steps, callouts, table of contents and previous/next links, and API reference pages: the verb beside each endpoint in the sidebar, a copyable request line, parameters, a request sample in three languages and an example response. Demo pages for a fictional product, replace them." */

/**
 * DocsSiteTemplate: a docs home and a docs page, switched in place so the template works in a single frame.
 * In your app each page is a route; keep the pieces (header, sidebar, article, toc) and drop the switch.
 *
 * The sidebar, the table of contents and the page header are the real blocks. The text is demo copy for a
 * fictional product, "Northwind Flow". Each API reference page opens with its request line (verb and full URL, which
 * copies), then lists its parameters, shows the call in the reader's language (the choice sticks across pages) and
 * ends with an example response.
 */
import { useEffect, useId, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { CodeBlock } from "../../code-block/code-block";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../tabs";
import { SiteHeader } from "../site/site-header";
import { DocsMark, DocsSidebar, type DocsPage, type DocsSection } from "../sidebar/sidebar-docs";
import { DocsLayout, DocsPager } from "../docs/docs-layout";
import { DocsPageHeader } from "../docs/docs-page-header";
import { DocsToc } from "../docs/docs-toc";
import { CommandBlock, DocsCallout, DocsStep, DocsSteps } from "../docs/docs-install";
import type { TocItem } from "../docs/docs-utils";

type ApiView = "api-create" | "api-get" | "api-list";
type View = "home" | "install" | "flows" | "approvals" | "webhooks" | ApiView;

const SECTIONS: DocsSection[] = [
  {
    id: "start",
    label: "Get started",
    pages: [
      { id: "home", label: "Overview", href: "#/" },
      { id: "install", label: "Install", href: "#/install" },
    ],
  },
  {
    id: "guides",
    label: "Guides",
    categories: [
      { id: "work", label: "Work", pages: [{ id: "flows", label: "Flows", href: "#/flows" }, { id: "approvals", label: "Approvals", href: "#/approvals" }] },
      { id: "connect", label: "Connect", pages: [{ id: "webhooks", label: "Webhooks", href: "#/webhooks", isNew: true }] },
    ],
  },
  {
    id: "api",
    label: "API reference",
    pages: [
      { id: "api-create", label: "Start a flow", href: "#/api-create" },
      { id: "api-get", label: "Get a flow", href: "#/api-get" },
      { id: "api-list", label: "List flows", href: "#/api-list" },
    ],
  },
];

const PAGES: Record<Exclude<View, "home">, { title: string; lead: string; category: string }> = {
  install: { title: "Install", lead: "Add the Northwind SDK to your project and send your first event.", category: "Get started" },
  flows: { title: "Flows", lead: "A flow is a list of steps with owners, due dates and reminders.", category: "Work" },
  approvals: { title: "Approvals", lead: "Send a step to the right person and keep the decision with the work.", category: "Work" },
  webhooks: { title: "Webhooks", lead: "Get a signed request when a flow changes state.", category: "Connect" },
  "api-create": { title: "Start a flow", lead: "Create a flow from a template and assign its first step.", category: "API reference" },
  "api-get": { title: "Get a flow", lead: "Read one flow with its steps, owners and current state.", category: "API reference" },
  "api-list": { title: "List flows", lead: "Page through the flows in a workspace, newest first, filtered by state.", category: "API reference" },
};
const ORDER: View[] = ["install", "flows", "approvals", "webhooks", "api-create", "api-get", "api-list"];

const API_HOST = "https://api.northwind.example";

type Lang = "curl" | "typescript" | "python";
const LANGS: { value: Lang; label: string; language: string }[] = [
  { value: "curl", label: "cURL", language: "bash" },
  { value: "typescript", label: "TypeScript", language: "ts" },
  { value: "python", label: "Python", language: "python" },
];

interface Param {
  name: string;
  type: string;
  required?: boolean;
  text: string;
}

interface Endpoint {
  method: "GET" | "POST";
  path: string;
  /** The OAuth scope the key needs. */
  scope: string;
  params: Param[];
  /** Where the params go: the JSON body, the path or the query string. */
  paramsIn: "body" | "path" | "query";
  samples: Record<Lang, string>;
  response: string;
  status: string;
}

/** Demo endpoints for the fictional Northwind Flow API. */
const API: Record<ApiView, Endpoint> = {
  "api-create": {
    method: "POST",
    path: "/v2/flows",
    scope: "flows:write",
    paramsIn: "body",
    params: [
      { name: "template", type: "string", required: true, text: "Id of the template to copy, e.g. tpl_vendor_review." },
      { name: "title", type: "string", required: true, text: "Shown in the dashboard and in reminders. Up to 120 characters." },
      { name: "owner", type: "string", text: "Member id for the first step. Defaults to the template's owner." },
      { name: "due", type: "date", text: "Due date of the whole flow, as YYYY-MM-DD." },
    ],
    samples: {
      curl: `curl ${API_HOST}/v2/flows \\
  -H "Authorization: Bearer $NORTHWIND_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "template": "tpl_vendor_review",
    "title": "Review Harbor Supply contract",
    "owner": "mem_4k2r9",
    "due": "2027-01-15"
  }'`,
      typescript: `import { Northwind } from "@northwind/flow";

const nw = new Northwind(process.env.NORTHWIND_KEY!);

const flow = await nw.flows.create({
  template: "tpl_vendor_review",
  title: "Review Harbor Supply contract",
  owner: "mem_4k2r9",
  due: "2027-01-15",
});`,
      python: `import os
from northwind import Northwind

nw = Northwind(os.environ["NORTHWIND_KEY"])

flow = nw.flows.create(
    template="tpl_vendor_review",
    title="Review Harbor Supply contract",
    owner="mem_4k2r9",
    due="2027-01-15",
)`,
    },
    status: "201 Created",
    response: `{
  "id": "flw_8d1c0a",
  "title": "Review Harbor Supply contract",
  "state": "running",
  "steps": [
    { "id": "stp_1", "name": "Legal read", "owner": "mem_4k2r9", "state": "open" }
  ],
  "due": "2027-01-15",
  "created": "2026-12-21T09:30:00Z"
}`,
  },
  "api-get": {
    method: "GET",
    path: "/v2/flows/{id}",
    scope: "flows:read",
    paramsIn: "path",
    params: [{ name: "id", type: "string", required: true, text: "The flow id, starting with flw_." }],
    samples: {
      curl: `curl ${API_HOST}/v2/flows/flw_8d1c0a \\
  -H "Authorization: Bearer $NORTHWIND_KEY"`,
      typescript: `const flow = await nw.flows.get("flw_8d1c0a");`,
      python: `flow = nw.flows.get("flw_8d1c0a")`,
    },
    status: "200 OK",
    response: `{
  "id": "flw_8d1c0a",
  "title": "Review Harbor Supply contract",
  "state": "waiting",
  "steps": [
    { "id": "stp_1", "name": "Legal read", "state": "done" },
    { "id": "stp_2", "name": "Finance sign-off", "owner": "mem_77qa1", "state": "open" }
  ]
}`,
  },
  "api-list": {
    method: "GET",
    path: "/v2/flows",
    scope: "flows:read",
    paramsIn: "query",
    params: [
      { name: "state", type: "\"running\" | \"waiting\" | \"done\"", text: "Only flows in this state." },
      { name: "limit", type: "integer", text: "Flows per page, 1 to 100. Default 25." },
      { name: "after", type: "string", text: "The next_cursor from the previous page." },
    ],
    samples: {
      curl: `curl "${API_HOST}/v2/flows?state=waiting&limit=2" \\
  -H "Authorization: Bearer $NORTHWIND_KEY"`,
      typescript: `const page = await nw.flows.list({ state: "waiting", limit: 2 });`,
      python: `page = nw.flows.list(state="waiting", limit=2)`,
    },
    status: "200 OK",
    response: `{
  "data": [
    { "id": "flw_8d1c0a", "title": "Review Harbor Supply contract", "state": "waiting" },
    { "id": "flw_2b77e4", "title": "Onboard Lena Ortiz", "state": "waiting" }
  ],
  "next_cursor": "cur_flw_2b77e4"
}`,
  },
};
const isApi = (v: View): v is ApiView => v in API;

const CATEGORIES = [
  { id: "install", title: "Get started", text: "Install the SDK and run your first flow in five minutes." },
  { id: "flows", title: "Work", text: "Flows, steps, owners and approvals, the daily surface of the product." },
  { id: "webhooks", title: "Connect", text: "Webhooks and the API, for the tools your team already uses." },
];

const API_TOC: TocItem[] = [
  { id: "parameters", text: "Parameters", depth: 2 },
  { id: "request", text: "Request", depth: 2 },
  { id: "response", text: "Response", depth: 2 },
];

const TOC: TocItem[] = [
  { id: "before", text: "Before you start", depth: 2 },
  { id: "steps", text: "Steps", depth: 2 },
  { id: "next", text: "Next steps", depth: 2 },
];

const title = (v: View) => (v === "home" ? "Overview" : PAGES[v].title);
const link = (v?: View) => (v ? { href: `#/${v}`, title: title(v) } : null);

const Mark = () => (
  <span className="flex items-center gap-2 font-semibold tracking-[-0.01em]">
    <span aria-hidden className="grid size-6 place-items-center rounded-md bg-foreground text-[12px] font-semibold text-background">N</span>
    Northwind Docs
  </span>
);

const SearchIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden className="size-4 shrink-0">
    <circle cx="7" cy="7" r="4.5" />
    <path d="M10.5 10.5L13.5 13.5" />
  </svg>
);

/** The HTTP verb: quiet after a sidebar label, filled (`solid`) at the start of the request line. */
function MethodTag({ method, solid }: { method: Endpoint["method"]; solid?: boolean }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-[5px] font-mono font-semibold tracking-wide",
        solid ? "bg-foreground px-1.5 py-0.5 text-[11px] text-background" : "ms-auto px-1 text-[10px] text-muted-foreground",
      )}
    >
      {method}
    </span>
  );
}

const CopyGlyph = ({ done }: { done: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3.5">
    {done ? <path d="m3.5 8.5 3 3 6-7" /> : <><rect x="5.25" y="5.25" width="8" height="8" rx="1.75" /><path d="M10.75 5.25V4A1.75 1.75 0 0 0 9 2.25H4A1.75 1.75 0 0 0 2.25 4v5A1.75 1.75 0 0 0 4 10.75h1.25" /></>}
  </svg>
);

/** The request line: verb and full URL with a copy button; on a narrow screen the host truncates before the path. */
function RequestLine({ endpoint }: { endpoint: Endpoint }) {
  const [copied, setCopied] = useState<"" | "ok" | "failed">("");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = async () => {
    window.clearTimeout(timer.current);
    try {
      await writeClipboard(API_HOST + endpoint.path);
      setCopied("ok");
    } catch {
      setCopied("failed");
    }
    timer.current = window.setTimeout(() => setCopied(""), 1600);
  };
  return (
    <div className="mt-6 flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-muted/40 py-1.5 ps-2.5 pe-1.5">
        <MethodTag method={endpoint.method} solid />
        <code dir="ltr" className="flex min-w-0 flex-1 font-mono text-[13px]">
          <span className="min-w-0 truncate text-muted-foreground">{API_HOST}</span>
          <span className="shrink-0">{endpoint.path}</span>
        </code>
        <button
          type="button"
          onClick={copy}
          aria-label="Copy the endpoint URL"
          className={cn("grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground pointer-coarse:size-9", focusRing)}
        >
          <CopyGlyph done={copied === "ok"} />
        </button>
        <span role="status" className="sr-only">
          {copied === "ok" ? "Endpoint URL copied" : copied === "failed" ? "Copy failed" : ""}
        </span>
      </div>
      <p className="text-[13px] text-muted-foreground">
        Needs a key with <code className="rounded bg-muted px-1 py-0.5 font-mono text-[12px] text-foreground">{endpoint.scope}</code> · returns {endpoint.status}
      </p>
    </div>
  );
}

const H2 = "scroll-mt-20 font-heading text-[22px] font-semibold tracking-[-0.01em]";

/** One API reference page: parameters, a request sample in the reader's language, the response. */
function ApiPage({ endpoint, lang, onLang, uid }: { endpoint: Endpoint; lang: Lang; onLang: (lang: Lang) => void; uid: string }) {
  const tabsLabel = useId();
  const where = endpoint.paramsIn === "body" ? "JSON body" : endpoint.paramsIn === "path" ? "Path" : "Query string";
  return (
    <article className="flex flex-col gap-5 pt-2 text-[15px] leading-7">
      <RequestLine endpoint={endpoint} />
      <h2 id={`${uid}-parameters`} className={cn(H2, "mt-4")}>
        Parameters
      </h2>
      <div>
        <p className="text-[13px] font-medium text-muted-foreground">{where}</p>
        <ul className="mt-2 divide-y divide-border border-y border-border">
          {endpoint.params.map((p) => (
            <li key={p.name} className="flex flex-col gap-1 py-3">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <code className="font-mono text-[13.5px] font-semibold">{p.name}</code>
                <span className="font-mono text-[12px] text-muted-foreground">{p.type}</span>
                {p.required && <span className="rounded-full border border-border px-1.5 text-[11px] leading-[18px] font-medium">Required</span>}
              </div>
              <p className="text-[14px] leading-6 text-muted-foreground">{p.text}</p>
            </li>
          ))}
        </ul>
      </div>
      <h2 id={`${uid}-request`} className={cn(H2, "mt-4")}>
        Request
      </h2>
      <Tabs value={lang} onValueChange={(v) => onLang(v as Lang)} size="sm">
        <p id={tabsLabel} className="sr-only">
          Request sample language
        </p>
        <TabsList aria-labelledby={tabsLabel}>
          {LANGS.map((l) => (
            <TabsTrigger key={l.value} value={l.value}>
              {l.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {LANGS.map((l) => (
          <TabsContent key={l.value} value={l.value} className="mt-3">
            <CodeBlock code={endpoint.samples[l.value]} language={l.language} aria-label={`${l.label} request`} />
          </TabsContent>
        ))}
      </Tabs>
      <h2 id={`${uid}-response`} className={cn(H2, "mt-4")}>
        Response
      </h2>
      <CodeBlock code={endpoint.response} language="json" label={endpoint.status} aria-label={`Response, ${endpoint.status}`} />
    </article>
  );
}

const renderMark = (page: DocsPage) => (isApi(page.id as View) ? <MethodTag method={API[page.id as ApiView].method} /> : <DocsMark page={page} />);

export interface DocsSiteTemplateProps {
  /** The element that scrolls, when the site is shown inside a box instead of the window. */
  scrollRoot?: HTMLElement | null;
  /** The page to start on. Default "home"; "api-create", "api-get" or "api-list" opens the API reference. */
  defaultView?: View;
  className?: string;
  children?: ReactNode;
}

export function DocsSiteTemplate({ scrollRoot, defaultView = "home", className }: DocsSiteTemplateProps) {
  const [view, setView] = useState<View>(defaultView);
  // The request sample language: one choice for every API page, so it carries as the reader moves on.
  const [lang, setLang] = useState<Lang>("curl");
  const at = ORDER.indexOf(view);
  const sections = useMemo(() => SECTIONS, []);
  // Heading ids carry the instance, so two sites on one page (docs examples) never share an outline target.
  const uid = useId();
  const api = isApi(view);
  const toc = useMemo(() => (api ? API_TOC : TOC).map((t) => ({ ...t, id: `${uid}-${t.id}` })), [api, uid]);
  const rootRef = useRef<HTMLDivElement>(null);
  const switched = useRef(false);
  /** Demo links switch pages here; in your app they are real routes. */
  const onClick = (e: MouseEvent) => {
    const a = (e.target as Element).closest?.("a[href^='#/']");
    if (!a) return;
    e.preventDefault();
    const next = (a.getAttribute("href") ?? "").slice(2);
    switched.current = true;
    setView(next ? (next as View) : "home");
  };
  // A new page opens at its top, as a route change would (the pager sits at the bottom of the old one). The link that
  // was pressed can leave with the old page (Next on the last page but one): hand focus to the new page's title
  // instead of letting it fall to the document.
  useEffect(() => {
    if (!switched.current) return;
    switched.current = false;
    const root = rootRef.current;
    if (!root) return;
    const top = root.getBoundingClientRect().top;
    if (scrollRoot) {
      const offset = top - scrollRoot.getBoundingClientRect().top;
      if (offset < 0) scrollRoot.scrollBy(0, offset);
    } else if (top < 0) window.scrollBy(0, top);
    if (root.contains(document.activeElement)) return;
    const heading = root.querySelector<HTMLElement>("h1");
    if (!heading) return;
    // A focus target only, not a control: no ring around the title.
    heading.tabIndex = -1;
    heading.style.outline = "none";
    heading.focus({ preventScroll: true });
  }, [view, scrollRoot]);
  return (
    <div ref={rootRef} onClickCapture={onClick} className={className}>
      <SiteHeader
        onHome={() => setView("home")}
        variant="minimal"
        compact
        solid
        brand={<Mark />}
        brandLabel="Northwind Docs"
        nav={[{ label: "Docs", href: "#/" }, { label: "API", href: "#/api-create" }]}
        currentHref={isApi(view) ? "#/api-create" : "#/"}
        search={{ onOpen: () => {} }}
        cta={{ label: "Dashboard", href: "#" }}
        scrollRoot={scrollRoot}
        containerClassName="max-w-[1440px]"
      />
      {view === "home" ? (
        <main className="mx-auto w-full max-w-5xl px-5 py-16 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <h1 className="font-heading text-balance text-[36px] leading-[44px] font-semibold tracking-[-0.02em] sm:text-[48px] sm:leading-[56px]">How can we help?</h1>
            <p className="mt-4 text-balance text-[16px] leading-7 text-muted-foreground">Guides and references for Northwind Flow, from the first install to webhooks.</p>
            <button
              type="button"
              className="mt-8 flex h-12 w-full items-center gap-3 rounded-xl border border-border bg-card px-4 text-left text-[14px] text-muted-foreground shadow-xs outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <SearchIcon />
              <span className="flex-1">Search the docs</span>
              <kbd className="rounded border border-border px-1.5 py-0.5 text-[11.5px]">⌘K</kbd>
            </button>
          </div>
          <ul className="mt-14 grid gap-4 sm:grid-cols-3">
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                <a href={`#/${c.id}`} className="flex h-full flex-col gap-2 rounded-2xl border border-border bg-card p-5 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/40 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring">
                  <span className="text-[16px] font-semibold">{c.title}</span>
                  <span className="text-[14px] leading-6 text-muted-foreground">{c.text}</span>
                </a>
              </li>
            ))}
          </ul>
        </main>
      ) : (
        <DocsLayout
          sidebar={<DocsSidebar sections={sections} current={view} label="Docs" storageKey="template-docs-site" renderMark={renderMark} />}
          toc={<DocsToc items={toc} />}
          footer={<DocsPager prev={link(ORDER[at - 1])} next={link(ORDER[at + 1])} />}
        >
          <DocsPageHeader
            title={PAGES[view].title}
            lead={PAGES[view].lead}
            breadcrumb={[{ label: "Docs", href: "#/" }, { label: PAGES[view].category }, { label: PAGES[view].title }]}
            prev={link(ORDER[at - 1])}
            next={link(ORDER[at + 1])}
          />
          {isApi(view) ? (
            <ApiPage key={view} endpoint={API[view]} lang={lang} onLang={setLang} uid={uid} />
          ) : (
            <article className="flex flex-col gap-6 pt-8 text-[15px] leading-7">
              <h2 id={`${uid}-before`} className="font-heading text-[22px] font-semibold tracking-[-0.01em]">Before you start</h2>
              <p>You need a Northwind workspace and an API key. Create both from the dashboard in a minute.</p>
              <DocsCallout tone="info" title="Using a test workspace?">
                Keys from a test workspace only work against test flows. Nothing reaches real people.
              </DocsCallout>
              <h2 id={`${uid}-steps`} className="font-heading text-[22px] font-semibold tracking-[-0.01em]">Steps</h2>
              <DocsSteps>
                <DocsStep title="Install the SDK">
                  <CommandBlock commands={{ npm: "npm install @northwind/flow", pnpm: "pnpm add @northwind/flow", yarn: "yarn add @northwind/flow", bun: "bun add @northwind/flow" }} />
                </DocsStep>
                <DocsStep title="Send your first event">
                  <p>Create a client with your key and start a flow from a template.</p>
                </DocsStep>
                <DocsStep title="Check the result">
                  <p>Open the flow in the dashboard. Each step shows its owner, state and history.</p>
                </DocsStep>
              </DocsSteps>
              <h2 id={`${uid}-next`} className="font-heading text-[22px] font-semibold tracking-[-0.01em]">Next steps</h2>
              <p>Read about approvals to route a step to a person, or add a webhook to follow a flow from your own app.</p>
            </article>
          )}
        </DocsLayout>
      )}
    </div>
  );
}
