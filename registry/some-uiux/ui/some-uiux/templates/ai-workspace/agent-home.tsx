"use client";

/**
 * AgentHomeTemplate: the start page of an AI workspace on the App Shell. One tab per agent, a greeting that counts
 * what needs you this week from the shared dataset, the composer, quick asks, previous chats and suggested apps.
 * Asking opens the chat: when two customers match, the agent asks which one with Clarify Choice, reads the records
 * in Thinking State, answers with sources in an AI Answer and hands back the brief it wrote as a File Result.
 *
 * The run is scripted from the dataset in `scriptRun`; replace it with your agent.
 */
import { useEffect, useRef, useState } from "react";
import { AiAnswer, type AnswerSource } from "@/components/ui/some-uiux/ai-answer/ai-answer";
import { Button } from "@/components/ui/some-uiux/button";
import { ChatComposer, type ComposerAgent, type ComposerModel } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { ClarifyChoice } from "@/components/ui/some-uiux/clarify-choice/clarify-choice";
import { FileResult } from "@/components/ui/some-uiux/file-result/file-result";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { ThinkingState, type ThinkingStep } from "@/components/ui/some-uiux/thinking-state/thinking-state";
import { cn } from "@/lib/some-uiux/utils";
import {
  AGENTS,
  CUSTOMERS,
  INVOICES,
  ME,
  TODAY,
  agent,
  contractOf,
  customer,
  daysLate,
  eventsOf,
  fmtDate,
  openInvoicesOf,
  overdue,
  person,
  renewalsWithin,
  sum,
  usd,
  type AgentId,
} from "./ai-workspace-data";
import { AgentMark, CompanyTile, GLYPHS, WorkspaceShell, glyph, useRoute, type QuickChatConfig, type Route, type Screen } from "./ai-workspace-shell";

/* ── The scripted run ── */

export interface ChatScript {
  /** Two or more customers matched: the agent asks which one first. */
  clarify?: { question: string; options: string[] };
  /** The run once the customer is known (or right away). */
  run: (customerId?: string) => { steps: ThinkingStep[]; text: string; sources: AnswerSource[]; file?: { name: string; meta: string } };
}

const matching = (q: string) => CUSTOMERS.filter((c) => q.toLowerCase().includes(c.name.split(" ")[0].toLowerCase()));

/** Works out the agent's answer from the shared dataset. Replace it with a call to your agent. */
export function scriptRun(question: string, links: (r: Route) => string | undefined): ChatScript {
  const found = matching(question);
  const wantsFile = /pdf|brief/i.test(question);
  const lateTotal = sum(overdue().map((i) => i.amount));

  const brief = (id?: string) => {
    const c = customer(id ?? found[0].id);
    const k = contractOf(c.id);
    const open = openInvoicesOf(c.id);
    const late = open.filter((i) => i.status === "Overdue");
    const oldest = Math.max(0, ...late.map(daysLate));
    const mail = eventsOf(c.id)[0];
    const steps: ThinkingStep[] = [
      { id: "s1", kind: "search", title: `Found ${c.name} in Customers`, detail: `${k?.status === "Expiring" ? "Renewal" : "Customer"}, owner ${person(c.owner).name}, ${usd(k?.arr ?? 0)} a year` },
      { id: "s2", kind: "read", title: `Read contract ${k?.id ?? "-"} and ${INVOICES.filter((i) => i.customer === c.id).length} invoices` },
      { id: "s3", kind: "read", title: "Read 6 emails and 2 call notes from the last 30 days" },
      ...(wantsFile ? [{ id: "s4", kind: "step" as const, title: "Wrote a 2 page brief as a PDF" }] : []),
    ];
    const lines = [
      `${c.name} renews on **${k ? fmtDate(k.renews) : "-"}** at ${usd(k?.arr ?? 0)} a year [1].${open.length ? ` ${open.length} invoice${open.length === 1 ? " is" : "s are"} open, **${usd(sum(open.map((i) => i.amount)))}** in all${late.length ? `, the oldest ${oldest} days late` : ""} [2].` : " Nothing is open on the ledger [2]."}`,
      "",
      `- ${c.contact.name} wrote on ${fmtDate(mail.at.slice(0, 10), false)}: ${mail.body} Nobody has replied yet [3].`,
      "- Usage is up since the summer, mostly route planning [1].",
      `- Open the call with ${late.length ? "the overdue invoices" : "the renewal"}, then the seat count.`,
    ];
    return {
      steps,
      text: lines.join("\n"),
      sources: [
        { title: c.name, site: "Customers", url: links({ screen: "customers", view: "record", id: c.id }) },
        { title: open.length ? open.map((i) => i.id).join(", ") : "No open invoices", site: "Invoices", url: links({ screen: "invoices" }) },
        { title: `Re: ${mail.title.toLowerCase()}`, site: "Emails", excerpt: mail.body },
      ],
      file: wantsFile ? { name: `${c.name.split(" ")[0].toLowerCase()}-brief.pdf`, meta: "2 pages" } : undefined,
    };
  };

  if (found.length > 1)
    return {
      clarify: { question: `${found.length} customers match “${found[0].name.split(" ")[0]}”. Which one is the call with?`, options: found.map((c) => c.id) },
      run: brief,
    };
  if (found.length === 1) return { run: () => brief(found[0].id) };

  if (/renew/i.test(question)) {
    const due = renewalsWithin(60);
    return {
      run: () => ({
        steps: [
          { id: "s1", kind: "search", title: "Listed contracts that renew in the next 60 days" },
          { id: "s2", kind: "read", title: `Read ${due.length} contracts and their open invoices` },
        ],
        text: [`${due.length} contracts renew before the end of the year's first weeks [1]:`, "", ...due.map((k) => `- **${customer(k.customer).name}**, ${fmtDate(k.renews)}, ${usd(k.arr)} a year`), "", "Both owners have a call booked this month [2]."].join("\n"),
        sources: [
          { title: "Contracts expiring in 60 days", site: "Dashboard", url: links({ screen: "dashboard" }) },
          { title: "Upcoming calls", site: "Calendar" },
        ],
      }),
    };
  }
  if (/invoice|overdue|chase|late/i.test(question)) {
    const oldest = [...overdue()].sort((a, b) => daysLate(b) - daysLate(a)).slice(0, 3);
    return {
      run: () => ({
        steps: [
          { id: "s1", kind: "search", title: `Found ${overdue().length} overdue invoices` },
          { id: "s2", kind: "step", title: "Drafted three reminders for you to send" },
        ],
        text: [`${overdue().length} invoices are late, **${usd(lateTotal)}** in all [1]. The three oldest:`, "", ...oldest.map((i) => `- ${i.id}, ${customer(i.customer).name}, ${usd(i.amount)}, ${daysLate(i)} days late`), "", "The reminders are drafts in Mailroom; nothing was sent [2]."].join("\n"),
        sources: [
          { title: "Overdue invoices", site: "Invoices", url: links({ screen: "invoices" }) },
          { title: "Drafts", site: "Mailroom" },
        ],
      }),
    };
  }
  return {
    run: () => ({
      steps: [
        { id: "s1", kind: "search", title: "Read this week's renewals, invoices and meetings" },
        { id: "s2", kind: "think", title: "Put them in order" },
      ],
      text: [`This week: ${renewalsWithin(60).length} renewals to prepare and ${overdue().length} late invoices (${usd(lateTotal)}) [1].`, "", "- Start with the renewals: both have a call booked.", "- Then the oldest late invoice, " + `${[...overdue()].sort((a, b) => daysLate(b) - daysLate(a))[0].id}.`, "- The rest can wait until Thursday [2]."].join("\n"),
      sources: [
        { title: "Dashboard", site: "Dashboard", url: links({ screen: "dashboard" }) },
        { title: "Calendar, this week", site: "Calendar" },
      ],
    }),
  };
}

/* ── Home data ── */

const QUICK_ASKS = ["Summarise a customer", "Draft a payment reminder", "Score new leads", "Add a note"];
const PREVIOUS: { q: string; agents: AgentId[]; when: string }[] = [
  { q: "Which renewals land before the end of the year?", agents: ["ada"], when: "Yesterday" },
  { q: "Chase the three oldest overdue invoices", agents: ["basil"], when: "Yesterday" },
  { q: "Plan next week around the Calgary site visit", agents: ["cleo", "ada"], when: "Mon" },
  { q: "Why did Sunpeak Cycles go quiet?", agents: ["ada", "rook"], when: "Fri" },
];
const APPS: { name: string; tag: string; icon: keyof typeof GLYPHS; line: string }[] = [
  { name: "Payments", tag: "Finance", icon: "payments", line: "Take card and bank payments on any invoice and match them to the ledger." },
  { name: "Mailroom", tag: "Inbox", icon: "mailroom", line: "One shared inbox per team, with agent drafts waiting for a person to send." },
  { name: "Calendar", tag: "You", icon: "calendar", line: "Meetings from every member, with notes and follow-ups filed to the customer." },
  { name: "Sheets", tag: "Data", icon: "sheets", line: "Spreadsheets that read customers, invoices and contracts live." },
];
const MODELS: ComposerModel[] = [
  { id: "balanced", name: "Balanced", detail: "Good for most asks", icon: glyph(GLYPHS.agents) },
  { id: "quick", name: "Quick", detail: "Short answers, fast", icon: glyph(GLYPHS.agents) },
  { id: "deep", name: "Thorough", detail: "Reads more before it answers", icon: glyph(GLYPHS.agents) },
];

/* ── The screen ── */

export type ChatStage = "clarify" | "thinking" | "answer" | "file";

export interface AgentHomeScreenProps {
  route: Route;
  onNavigate: (route: Route) => void;
  installed: Screen[];
  defaultAgent?: AgentId;
  /** With route view "chat": the step the chat opens on. Default "clarify". */
  defaultStage?: ChatStage;
}

const BRIEF_Q = "Brief me on Kestrel before tomorrow's call, as a PDF I can print.";

export function AgentHomeScreen({ route, onNavigate, installed, defaultAgent = "ada", defaultStage = "clarify" }: AgentHomeScreenProps) {
  const [tab, setTab] = useState<AgentId>(defaultAgent);
  const [draft, setDraft] = useState("");
  const [model, setModel] = useState("balanced");
  const [listening, setListening] = useState(false);
  const [question, setQuestion] = useState(BRIEF_Q);
  // The chat: picked customer, how many steps are shown, then answer and file.
  const opening = route.view === "chat" ? defaultStage : "clarify";
  const [picked, setPicked] = useState<string | undefined>(opening === "clarify" ? undefined : matching(BRIEF_Q)[0]?.id);
  const [shownSteps, setShownSteps] = useState(opening === "clarify" ? 0 : opening === "thinking" ? 2 : 9);
  const [answered, setAnswered] = useState(opening === "answer" || opening === "file");
  const [fileReady, setFileReady] = useState(opening === "file");
  const [streamed, setStreamed] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const links = (r: Route) => (installed.includes(r.screen) ? `#/${r.screen}${r.id ? `/${r.id}` : ""}` : undefined);
  const script = scriptRun(question, links);
  const needsPick = !!script.clarify && !picked;
  const result = needsPick ? undefined : script.run(picked);
  const a = agent(tab);
  const renewals = renewalsWithin(60).length;
  const late = overdue();

  const play = (total: number) => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setStreamed(true);
    setShownSteps(0);
    setAnswered(false);
    setFileReady(false);
    for (let i = 1; i <= total; i++) timers.current.push(setTimeout(() => setShownSteps(i), 650 * i));
    timers.current.push(setTimeout(() => setAnswered(true), 650 * total + 500));
    timers.current.push(setTimeout(() => setFileReady(true), 650 * total + 2600));
  };

  const ask = (q: string) => {
    const text = q.trim();
    if (!text) return;
    setQuestion(text);
    setDraft("");
    setPicked(undefined);
    const found = matching(text);
    const words = text.split(/\s+/);
    onNavigate({ screen: "agents", view: "chat", id: found.length ? `${found[0].name.split(" ")[0]} brief` : words.slice(0, 4).join(" ") + (words.length > 4 ? "…" : "") });
    const s = scriptRun(text, links);
    if (s.clarify) {
      setShownSteps(0);
      setAnswered(false);
      setFileReady(false);
    } else play(s.run().steps.length);
  };

  const pick = (id: string) => {
    setPicked(id);
    play(script.run(id).steps.length);
  };

  const steps = (result?.steps ?? []).slice(0, shownSteps).map((s, i, all) => ({ ...s, status: i < all.length - 1 || answered ? ("done" as const) : ("running" as const) }));
  const thinking = !!result && !answered;
  const composerAgents: ComposerAgent[] = AGENTS.map((g) => ({ id: g.id, name: g.name, role: g.role, icon: <AgentMark agent={g} /> }));

  const composer = (
    <ChatComposer
      value={draft}
      onValueChange={setDraft}
      placeholder={route.view === "chat" ? `Reply to ${a.name}` : "Brief me on Kestrel before tomorrow's call"}
      onSubmit={(m) => ask(m.text)}
      agents={composerAgents}
      agent={tab}
      onAgentChange={(id) => setTab(id as AgentId)}
      models={MODELS}
      model={model}
      onModelChange={setModel}
      modeMenu={false}
      footer={false}
      dictation={{ listening, onToggle: () => setListening((l) => !l), transcript: listening ? "Listening…" : undefined }}
      className="max-w-none"
    />
  );

  return (
    <div className="flex min-h-full flex-col">
      <Tabs value={tab} onValueChange={(v) => setTab(v as AgentId)} className="sticky top-14 z-20 border-b bg-background/95 px-3 backdrop-blur-md sm:px-5">
        <div className="flex items-center gap-2">
          <TabsList aria-label="Agents" className="min-w-0 flex-1 border-b-0">
            {AGENTS.map((g) => (
              <TabsTrigger key={g.id} value={g.id} icon={<AgentMark agent={g} size={14} />}>
                {g.name}
              </TabsTrigger>
            ))}
          </TabsList>
          <Button variant="ghost" size="sm" icon={glyph(GLYPHS.plus)} className="shrink-0 text-muted-foreground max-sm:hidden">
            Add agent
          </Button>
        </div>
      </Tabs>

      {route.view !== "chat" ? (
        <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-10 px-4 pt-10 pb-12 sm:px-6 sm:pt-14">
          <section aria-labelledby="agent-greeting" className="mx-auto flex w-full max-w-[680px] flex-col items-center gap-3 text-center">
            <AgentMark agent={a} size={40} />
            <h1 id="agent-greeting" className="mt-2 text-[26px] leading-8 font-semibold tracking-[-0.015em] sm:text-[30px]">
              Good morning, {ME.name.split(" ")[0]}
            </h1>
            <p className="text-[14.5px] text-muted-foreground">
              I am {a.name}, your {a.role}. {renewals} renewals and {late.length} late invoices ({usd(sum(late.map((i) => i.amount)))}) need you this week.
            </p>
            <div className="mt-4 w-full text-left">{composer}</div>
            <ul className="mt-1 flex flex-wrap justify-center gap-2" aria-label="Quick asks">
              {QUICK_ASKS.map((q) => (
                <li key={q}>
                  <button type="button" onClick={() => setDraft(q === "Summarise a customer" ? "Summarise Kestrel" : q)} className="rounded-[9px] border bg-background px-3 py-1.5 text-[13px] font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
                    {q}
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="previous-chats" className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between">
              <h2 id="previous-chats" className="text-[15px] font-semibold">
                Previous chats
              </h2>
              <a href="#/agents/history" className="text-[13px] text-muted-foreground hover:text-foreground hover:underline">
                See all
              </a>
            </div>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {PREVIOUS.map((p) => (
                <li key={p.q}>
                  <button type="button" onClick={() => ask(p.q)} className="flex h-full w-full flex-col gap-3 rounded-xl border bg-card p-4 text-left outline-none hover:border-foreground/20 focus-visible:ring-2 focus-visible:ring-ring">
                    <span className="flex w-full items-center justify-between">
                      <span className="flex gap-1">
                        {p.agents.map((id) => (
                          <AgentMark key={id} agent={agent(id)} size={14} />
                        ))}
                      </span>
                      <span className="text-[12.5px] text-muted-foreground">{p.when}</span>
                    </span>
                    <span className="text-[13.5px] leading-5">{p.q}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="suggested-apps" className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between">
              <h2 id="suggested-apps" className="text-[15px] font-semibold">
                Suggested apps
              </h2>
              <a href="#/apps" className="text-[13px] text-muted-foreground hover:text-foreground hover:underline">
                App library
              </a>
            </div>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {APPS.map((app) => (
                <li key={app.name} className="flex flex-col gap-2.5 rounded-xl border bg-card p-4">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-7 place-items-center rounded-[8px] bg-muted [&_svg]:size-4">{glyph(GLYPHS[app.icon])}</span>
                    <h3 className="flex-1 text-[14px] font-medium">{app.name}</h3>
                    <span className="rounded-[6px] bg-muted px-1.5 py-0.5 text-[11.5px] text-muted-foreground">{app.tag}</span>
                  </div>
                  <p className="text-[13px] leading-5 text-muted-foreground">{app.line}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-[760px] flex-1 flex-col gap-5 px-4 pt-6 pb-4 sm:px-6">
          <h1 className="sr-only">Chat with {a.name}</h1>
          <ol className="flex flex-1 flex-col gap-5" aria-label="Conversation">
            <li className="ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-[14px]">{question}</li>
            {script.clarify && (
              <li className="flex gap-3">
                <AgentMark agent={a} className="mt-3" />
                <ClarifyChoice
                  className="min-w-0 flex-1"
                  question={script.clarify.question}
                  value={picked ?? null}
                  onChoose={pick}
                  options={script.clarify.options.map((id) => {
                    const c = customer(id);
                    return { id, label: c.name, detail: `${c.city}, ${c.country} · ${c.contact.name}`, meta: `${usd(contractOf(id)?.arr ?? 0)} ARR`, icon: <CompanyTile name={c.name} hue={c.hue} /> };
                  })}
                />
              </li>
            )}
            {script.clarify && picked && <li className="ml-auto rounded-2xl bg-muted px-3.5 py-2 text-[14px]">{customer(picked).name}</li>}
            {result && shownSteps > 0 && (
              <li className="flex gap-3">
                <AgentMark agent={a} className="mt-2.5" />
                <div className="flex min-w-0 flex-1 flex-col gap-4">
                  <ThinkingState steps={steps} status={thinking ? "thinking" : "done"} elapsed={thinking ? undefined : 14} variant="compact" defaultOpen collapseOnDone={false} />
                  {answered && (
                    <>
                      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3" aria-label={`${result.sources.length} sources`}>
                        {result.sources.map((s, i) => (
                          <li key={s.site} className="flex flex-col gap-1 rounded-lg border bg-card px-3 py-2.5">
                            <span className="flex justify-between text-[12px] text-muted-foreground">
                              {s.site}
                              <span className="tabular-nums">{i + 1}</span>
                            </span>
                            <span className="line-clamp-2 text-[13px] font-medium">{s.title}</span>
                          </li>
                        ))}
                      </ul>
                      <AiAnswer question={question} text={result.text} sources={result.sources} status="done" reveal={streamed} card={false} sourceTarget="_self" meta="Answered in 14s" onSourceClick={(s) => s.url && onNavigate(routeOf(s.url))} />
                      {result.file && <FileResult name={result.file.name} meta={result.file.meta} location="Documents" size={184_320} status={fileReady ? "ready" : "generating"} progressLabel="Writing the brief" onOpen={() => {}} onDownload={() => {}} />}
                    </>
                  )}
                </div>
              </li>
            )}
          </ol>
          <div className={cn("sticky bottom-0 bg-background pt-2 pb-2")}>{composer}</div>
        </div>
      )}
    </div>
  );
}

/** "#/customers/kestrel-freight" back to a route. */
export function routeOf(url: string): Route {
  const [screen, id] = url.replace(/^#\//, "").split("/") as [Screen, string | undefined];
  if (screen === "customers") return id ? { screen, view: "record", id } : { screen, view: "customers" };
  return { screen, id };
}

/* ── The template ── */

export interface AgentHomeTemplateProps {
  /** "home" (default) or "chat", the conversation on its first step. */
  defaultView?: "home" | "chat";
  /** The chat's opening step: "clarify" (default), "thinking", "answer" or "file". */
  defaultStage?: ChatStage;
  defaultAgent?: AgentId;
  /** Screens that exist in your app; the rest are dimmed in the sidebar. Default: only this one. */
  installed?: Screen[];
  layout?: "page" | "fill";
  embedded?: boolean;
  labelPrefix?: string;
  className?: string;
}

export const agentsQuick = (): QuickChatConfig => ({
  agent: "ada",
  context: `Looking at Agents · ${renewalsWithin(60).length} renewals and ${overdue().length} late invoices this week`,
  suggestions: ["What needs me before Friday?", "Which customer is most at risk?"],
  answer: (q) => {
    const late = [...overdue()].sort((a, b) => daysLate(b) - daysLate(a));
    return /risk/i.test(q)
      ? { text: `${customer(late[0].customer).name}: ${late.filter((i) => i.customer === late[0].customer).length} invoices late, the oldest ${daysLate(late[0])} days, and no reply in 21 days [1].`, sources: [{ title: "Overdue invoices", site: "Invoices" }] }
      : { text: `Before Friday: prepare ${renewalsWithin(60).length} renewals and chase ${late.length} late invoices, ${usd(sum(late.map((i) => i.amount)))} in all [1]. Today is ${fmtDate(TODAY, false)}.`, sources: [{ title: "This week", site: "Dashboard" }] };
  },
});

export function AgentHomeTemplate({ defaultView = "home", defaultStage, defaultAgent, installed = ["agents"], layout = "page", embedded, labelPrefix, className }: AgentHomeTemplateProps) {
  const [route, navigate] = useRoute({ screen: "agents", view: defaultView, id: defaultView === "chat" ? "Kestrel brief" : undefined }, installed);
  return (
    <WorkspaceShell route={route} installed={installed} onNavigate={navigate} crumb={route.view === "chat" ? (route.id ?? "Chat") : undefined} quick={agentsQuick()} layout={layout} embedded={embedded} labelPrefix={labelPrefix} className={className}>
      <AgentHomeScreen route={route} onNavigate={navigate} installed={installed} defaultAgent={defaultAgent} defaultStage={defaultStage} />
    </WorkspaceShell>
  );
}

export default AgentHomeTemplate;
