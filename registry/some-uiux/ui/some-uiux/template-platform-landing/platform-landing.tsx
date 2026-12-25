"use client";
/** @registry name="template-platform-landing" type="block" title="Agent platform landing page" description="A framed landing page for a production agent platform, where one run walks the whole page: pick an agent and deploy it (or deploy with a failing eval and approve the agent's fix), its trace, the refund waiting on a person and the cost sit beside it; then versions and canaries, a trace with request logs and cited sources, a policy editor with a budget, a board of agents and people, customers, a runs-a-month price and a closing that ends the way you decided. Light and dark." */

/**
 * PlatformLandingTemplate: the Slipway landing. One concept: "one run, followed from deploy to the last token". The page
 * keeps a single agent run (lib/run): the hero's approval, the guardrails approval, the card on the workspace board and
 * the person's card are the same request, so deciding it anywhere moves the trace, the board, the graph and the closing.
 * The daily cap set in Guardrails sets the runs a day in Pricing; the failing-eval switch in the hero drops the v14 bar in
 * Runs. Everything reads a fixed clock, so nothing ticks on first render; Deploy plays the run on a virtual clock, and
 * under reduced motion or `?still=1` it lands at once. All copy lives in CONFIG; light and dark go through paletteCss.
 */
import { useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { createAgentRun, useAgentSnapshot, type AgentRun } from "@/lib/some-uiux/run";
import type { Actor, Approval } from "@/lib/some-uiux/types";
import { SiteHeader } from "@/components/ui/some-uiux/blocks/site/site-header";
import { wantsStill } from "@/components/ui/some-uiux/blocks/marketing/device-frame";
import { FooterBento } from "@/components/ui/some-uiux/blocks/marketing/footer-bento";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { TraceWaterfall } from "@/components/ui/some-uiux/trace-waterfall/trace-waterfall";
import { CostMeter } from "@/components/ui/some-uiux/cost-meter/cost-meter";
import { DeployRun } from "@/components/ui/some-uiux/deploy-run/deploy-run";
import type { Policy } from "@/components/ui/some-uiux/agent-policy/agent-policy-utils";
import { CARD, Customers, Eyebrow, Guardrails, Observability, ORANGE_BTN, POLICY, Pricing, RunChip, Runs, STAGE, Workspace } from "./platform-landing-sections";
import { ACTORS, DEPLOY_END, EVAL_FIX, PERSON, T0, decisionEvents, deployAt, runEvents } from "./platform-landing-utils";

/* ── Everything a buyer edits: brand and copy ── */

export const CONFIG = {
  brand: "Slipway",
  nav: [
    { label: "Runs", href: "#runs" },
    { label: "Observability", href: "#observability" },
    { label: "Guardrails", href: "#guardrails" },
    { label: "Workspace", href: "#workspace" },
    { label: "Pricing", href: "#pricing" },
  ],
  cta: "Deploy an agent",
  hero: {
    eyebrow: "Production runtime · Atlas 5 · v14",
    title: ["Agents in production.", "Followed run by run."],
    lead: (brand: string) => `${brand} deploys your agents, traces every call they make, stops them at the line you draw and bills you per run. One platform, from the first deploy to the last token.`,
    secondary: "Read the docs",
    strip: "Pick an agent and deploy it. The same run walks the whole page.",
  },
  agents: ["refund-agent", "triage-agent", "invoice-agent"],
  commit: "a41c07e · Tomas",
  closing: {
    waiting: { eyebrow: "run_4127 · waiting", title: ["Run waiting.", "On a person."], lead: "$640 refunded to order 88213 is waiting on a person. Deploy your own agent and follow its first run the same way." },
    approved: { eyebrow: "run_4127 · approved", title: ["Run done.", "Signed by a person."], lead: "Dana approved, and $640 went back to order 88213 in 0.6s. Deploy your own agent and follow its first run the same way." },
    denied: { eyebrow: "run_4127 · denied", title: ["Run stopped.", "By a person."], lead: "Dana denied the refund, so no money moved and the trace says why. Deploy your own agent and follow its first run the same way." },
  },
};

/* ── Palette: chalk and signal orange; dark = graphite with a warmer orange ── */

const LIGHT: PaletteVars = {
  "--background": "#f3f3f0",
  "--foreground": "#141413",
  "--card": "#ffffff",
  "--card-foreground": "#141413",
  "--popover": "#ffffff",
  "--popover-foreground": "#141413",
  "--muted": "#ebebe7",
  "--muted-foreground": "#5d5d58",
  "--border": "rgb(20 20 19 / 0.1)",
  "--input": "rgb(20 20 19 / 0.16)",
  "--secondary": "#ebebe7",
  "--secondary-foreground": "#141413",
  "--accent": "#ebebe7",
  "--accent-foreground": "#141413",
  "--primary": "#141413",
  "--primary-foreground": "#fafaf9",
  "--ring": "#c2410c",
  "--pf-accent": "#c2410c",
  "--pf-accent-ink": "#ffffff",
  "--pf-su": "#a33608",
  "--pf-stage": "#eef0ec",
  "--pf-grid": "rgb(20 20 19 / 0.045)",
  "--pf-band": "#f7e8dc",
};
const DARK: PaletteVars = {
  "--background": "#0e0f10",
  "--foreground": "#f1f1ef",
  "--card": "#17181a",
  "--card-foreground": "#f1f1ef",
  "--popover": "#17181a",
  "--popover-foreground": "#f1f1ef",
  "--muted": "#1f2022",
  "--muted-foreground": "#9a9a95",
  "--border": "rgb(255 255 255 / 0.08)",
  "--input": "rgb(255 255 255 / 0.14)",
  "--secondary": "#1f2022",
  "--secondary-foreground": "#f1f1ef",
  "--accent": "#1f2022",
  "--accent-foreground": "#f1f1ef",
  "--primary": "#f1f1ef",
  "--primary-foreground": "#141413",
  "--ring": "#ff7a3d",
  "--pf-accent": "#ff7a3d",
  "--pf-accent-ink": "#1c0b02",
  "--pf-su": "#ff7a3d",
  "--pf-stage": "#111213",
  "--pf-grid": "rgb(255 255 255 / 0.035)",
  "--pf-band": "#1c1512",
};
const PALETTE_CSS = paletteCss("platform-landing", LIGHT, DARK);

const PRICE = { input: 3, cached: 0.3, output: 15 };
const ATLAS: Actor = { id: "refund-agent", type: "agent", label: "refund-agent", model: "Atlas 5" } as Actor;

const onMotionChange = (cb: () => void) => {
  const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  mq?.addEventListener("change", cb);
  return () => mq?.removeEventListener("change", cb);
};
/** Still for shots and reduced motion: `?still=1` or prefers-reduced-motion. False on the server and while hydrating, so the HTML matches. */
const useStill = () => useSyncExternalStore(onMotionChange, wantsStill, () => false);

function Mark({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em]">
      <svg viewBox="0 0 16 16" aria-hidden className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="square">
        <path d="M2 3h12M4 3v10M12 3v10M4 7h8M6.5 7v4M9.5 7v4" />
      </svg>
      {name}
    </span>
  );
}

/* ── The deploy, played on a virtual clock ── */

interface DeployState {
  t: number;
  failing: boolean;
  fixed: boolean;
  playing: boolean;
  cancelled: boolean;
}

function useDeploy(still: boolean) {
  // The first frame is the reference moment: two steps done, the evals running, nothing moving.
  const [d, setD] = useState<DeployState>({ t: 4.1, failing: false, fixed: false, playing: false, cancelled: false });
  const run = deployAt(d.t, d.failing, d.fixed);
  useEffect(() => {
    if (!d.playing) return;
    const id = window.setInterval(() => {
      setD((s) => {
        const r = deployAt(s.t, s.failing, s.fixed);
        if (r.status !== "running") return { ...s, playing: false };
        return { ...s, t: Math.round((s.t + 0.1) * 10) / 10 };
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [d.playing]);
  const start = (failing: boolean) => setD(still ? { t: DEPLOY_END + 2, failing, fixed: false, playing: false, cancelled: false } : { t: 0, failing, fixed: false, playing: true, cancelled: false });
  const approveFix = () => setD((s) => (still ? { ...s, fixed: true, t: DEPLOY_END + 2 } : { ...s, fixed: true, playing: true }));
  const cancel = () => setD((s) => ({ ...s, playing: false, cancelled: true }));
  const status = d.cancelled && run.status === "running" ? ("cancelled" as const) : run.status;
  const steps = d.cancelled ? run.steps.map((s) => (s.status === "running" ? { ...s, status: "skipped" as const, endedAt: run.now } : s)) : run.steps;
  return { ...run, steps, status, d, start, approveFix, cancel, playing: d.playing };
}

/* ── The page ── */

export interface PlatformLandingTemplateProps {
  /** Product name in the header, the copy and the footer. Default CONFIG.brand ("Slipway"). */
  brand?: string;
  /** "auto" (default) follows the host page's theme; "light" or "dark" keeps one. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

export function PlatformLandingTemplate({ brand = CONFIG.brand, theme = "auto", className }: PlatformLandingTemplateProps) {
  const still = useStill();
  const run = useMemo<AgentRun>(() => createAgentRun(), []);
  // The run is stamped on the browser's clock after mount (the board times its cards against it); the first paint is empty.
  const [base, setBase] = useState(T0);
  useEffect(() => {
    const b = Date.now() - 40_000;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setBase(b);
    run.emit(runEvents(b));
  }, [run]);
  const snap = useAgentSnapshot(run);
  const approval: Approval | undefined = snap?.approvals.find((a) => a.id === "refund-88213");
  const decided = approval?.decision;
  // A decision made anywhere (hero, guardrails, board, the person's card) finishes the run the same way.
  useEffect(() => {
    if (decided) run.emit(decisionEvents(decided, base).filter((e) => e.type !== "approval.resolve"));
  }, [decided, run, base]);
  const spans = snap?.spans ?? [];
  const actors = snap?.actors ?? ACTORS;
  const [agent, setAgent] = useState(CONFIG.agents[0]!);
  const [failing, setFailing] = useState(false);
  const [cap, setCap] = useState(40);
  const [policy, setPolicy] = useState<Policy>(POLICY);
  const deploy = useDeploy(still);
  const evalFailing = deploy.d.failing && !deploy.d.fixed && deploy.status === "failed";
  const usage = decided === "approved" ? { input: 19_600, cached: 9_800, output: 2_330 } : { input: 18_400, cached: 9_800, output: 2_150 };
  const perRun = (usage.input * PRICE.input + usage.cached * PRICE.cached + usage.output * PRICE.output) / 1_000_000;
  const refundSpans = spans.filter((s) => s.from === "refund-agent");
  const close = CONFIG.closing[decided ?? "waiting"];
  const done = deployAt(DEPLOY_END, false);

  return (
    <div
      id="top"
      data-palette="platform-landing"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("relative isolate w-full overflow-x-clip bg-background font-[family-name:var(--pf-font)] text-foreground antialiased", theme === "dark" && "dark", className)}
      style={{ "--pf-font": "'Inter', 'Helvetica Neue', Helvetica, ui-sans-serif, system-ui, 'Segoe UI', Arial, sans-serif", "--su-accent": "var(--pf-su)" } as CSSProperties}
    >
      <style href="su-palette-platform-landing" precedence="default">
        {PALETTE_CSS}
      </style>
      <SiteHeader brand={<Mark name={brand} />} brandLabel={brand} nav={CONFIG.nav} signIn={{ label: "Sign in", href: "#" }} cta={{ label: CONFIG.cta, href: "#top" }} containerClassName="max-w-[1232px]" />
      <main className="mx-auto max-w-[1200px] border-x">
        {/* Hero head */}
        <section aria-labelledby="pf-hero">
          <div className="grid gap-8 border-b px-5 pt-12 pb-10 sm:px-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-end lg:gap-10 lg:pt-10 lg:pb-12 xl:grid-cols-[minmax(0,1fr)_420px]">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <RunChip />
                <Eyebrow>{CONFIG.hero.eyebrow}</Eyebrow>
              </div>
              <h1 id="pf-hero" className="mt-5 text-[42px] leading-[1] font-semibold tracking-[-0.05em] sm:text-[56px] xl:text-[64px]">
                {CONFIG.hero.title[0]}
                <br />
                <span className="text-muted-foreground">{CONFIG.hero.title[1]}</span>
              </h1>
            </div>
            <div>
              <p className="text-[14.5px] leading-[1.6] text-muted-foreground">{CONFIG.hero.lead(brand)}</p>
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <button type="button" onClick={() => deploy.start(failing)} className={cn(ORANGE_BTN, "h-10 px-4 text-[14px]")}>
                  {CONFIG.cta}
                </button>
                <a href="#runs" className={cn("rounded text-[14px] font-medium hover:underline", focusRing)}>
                  {CONFIG.hero.secondary}
                </a>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-3 border-b px-5 py-3 sm:px-10 lg:flex-row lg:items-center lg:justify-between">
            <p className="font-mono text-[11px] text-muted-foreground">{CONFIG.hero.strip}</p>
            <div className="flex flex-wrap items-center gap-2">
              <SegmentedControl size="sm" aria-label="Agent" value={agent} onValueChange={setAgent} options={CONFIG.agents.map((a) => ({ value: a, label: a }))} />
              <button type="button" onClick={() => deploy.start(failing)} className={cn(ORANGE_BTN, "h-7 rounded-[7px] px-2.5 text-[12.5px]")}>
                Deploy
              </button>
              <button type="button" aria-pressed={failing} onClick={() => setFailing((f) => !f)} className={cn("h-7 cursor-pointer rounded-[7px] px-2.5 text-[12.5px] text-muted-foreground hover:text-foreground aria-pressed:bg-foreground/[0.07] aria-pressed:text-foreground", focusRing)}>
                With a failing eval
              </button>
            </div>
          </div>

          <div className={cn(STAGE, "relative grid gap-5 px-5 py-10 sm:px-10 lg:px-[60px] lg:py-[60px] xl:grid-cols-[420px_minmax(0,1fr)] xl:gap-8")}>
            <svg aria-hidden className="pointer-events-none absolute top-[150px] left-[480px] hidden h-[260px] w-[60px] overflow-visible xl:block" fill="none">
              <path d="M0 0 C 30 30, 10 180, 52 250" stroke="var(--pf-accent)" strokeWidth="1.5" strokeDasharray="2 5" strokeLinecap="round" />
            </svg>
            <div className="relative min-w-0">
              <RunChip className="absolute -top-2.5 left-4 z-10" />
              <DeployRun
                title={`${agent} to production`}
                meta={CONFIG.commit}
                steps={deploy.steps}
                logs={deploy.logs}
                status={deploy.status}
                now={deploy.now}
                band={deploy.playing}
                agent={ATLAS}
                fix={deploy.status === "failed" && deploy.d.failing && !deploy.d.fixed ? { ...EVAL_FIX, requestedAt: deploy.now } : undefined}
                onApproveFix={deploy.approveFix}
                onDeclineFix={deploy.cancel}
                onCancel={deploy.status === "running" ? deploy.cancel : undefined}
                onRedeploy={() => deploy.start(failing)}
                result={`run_4127 · v14 · 3 regions`}
                className={CARD}
              />
            </div>
            <div className="min-w-0">
              <div className={cn(CARD, "overflow-hidden p-1")}>
                <TraceWaterfall spans={refundSpans} actors={actors} title="Trace · run_4127" toolbar={false} axisHint={false} now={base + 40_000} maxHeight={200} />
              </div>
              <div className="relative mt-4 grid gap-4 sm:grid-cols-2 xl:-mt-3 xl:px-3">
                <div className={cn(CARD, "p-1.5")}>
                  <ApprovalPrompt run={run} history={1} live={false} now={base + 38_000} labels={{ region: "Hero approval" }} className="[&_article]:border-0 [&_article]:shadow-none" />
                  <p className="flex items-center gap-2 border-t px-2.5 pt-2.5 pb-1 text-[12px] text-muted-foreground" role="status">
                    <span aria-hidden className="grid size-5 place-items-center rounded-full bg-foreground/[0.07] text-[9px] font-semibold text-foreground">
                      {PERSON.initials}
                    </span>
                    {decided ? `${PERSON.name} ${decided}` : `Waiting on ${PERSON.name}, ${PERSON.role.toLowerCase()}`}
                  </p>
                </div>
                <CostMeter label="run_4127 · Atlas 5" usage={usage} price={PRICE} budget={1} className={CARD} />
              </div>
            </div>
          </div>
        </section>

        <Runs agent={agent} failing={evalFailing} />
        <Observability spans={spans} actors={actors} now={base + 40_000} />
        <Guardrails run={run} now={base + 38_000} approval={approval} cap={cap} onCap={setCap} policy={policy} onPolicy={setPolicy} />
        <Workspace run={run} approval={approval} actors={actors} />
        <Customers />
        <Pricing cap={cap} perRun={perRun} />

        {/* Closing */}
        <section aria-labelledby="pf-close" className={cn(STAGE, "grid gap-10 px-5 py-14 sm:px-10 lg:grid-cols-[minmax(0,1fr)_520px] lg:items-center lg:px-[60px] lg:py-[72px]")}>
          <div aria-live="polite" className="min-w-0">
            <Eyebrow>{close.eyebrow}</Eyebrow>
            <h2 id="pf-close" className="mt-5 text-[44px] leading-[1] font-semibold tracking-[-0.05em] sm:text-[60px] lg:text-[68px]">
              {close.title[0]}
              <br />
              <span className="text-muted-foreground">{close.title[1]}</span>
            </h2>
            <p className="mt-5 max-w-[440px] text-[14px] leading-[1.6] text-muted-foreground">{close.lead}</p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <a href="#top" className={cn(ORANGE_BTN, "h-10 px-4 text-[14px]")}>
                {CONFIG.cta}
              </a>
              <a href="#runs" className={cn("rounded text-[14px] font-medium hover:underline", focusRing)}>
                {CONFIG.hero.secondary}
              </a>
            </div>
          </div>
          <div className={cn(CARD, "relative min-w-0 p-1.5")}>
            <RunChip className="absolute -top-2.5 left-4 z-10" />
            <DeployRun title={`${agent} v14, the run that ended`} meta={CONFIG.commit} steps={done.steps} logs={done.logs} status="done" now={done.now} band={false} result="run_4127 · v14 · 3 regions" className="border-0 shadow-none" />
            <dl className="grid grid-cols-3 gap-3 border-t px-3 pt-3 pb-1.5 text-[12px]">
              <div>
                <dt className="text-muted-foreground">Decision</dt>
                <dd className={cn("mt-0.5 font-mono", !decided && "text-(--pf-accent)")}>{decided ?? "waiting"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Calls</dt>
                <dd className="mt-0.5 font-mono">{refundSpans.length}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Cost</dt>
                <dd className="mt-0.5 font-mono">${perRun.toFixed(4)}</dd>
              </div>
            </dl>
          </div>
        </section>
      </main>
      <FooterBento
        brand={<Mark name={brand} />}
        brandLabel={brand}
        headline={
          <>
            Agents in production,
            <br />
            followed run by run.
          </>
        }
        origin="eu-west · us-east · ap-south"
        newsletter={{ title: "Release notes & runbooks", description: "Monthly notes on eval pipelines, guardrails, and production agent ops.", placeholder: "you@team.dev", buttonLabel: "Subscribe", note: "One dispatch a month. Unsubscribe anytime." }}
        columns={[
          { title: "Platform", links: [{ label: "Runs", href: "#runs" }, { label: "Observability", href: "#observability" }, { label: "Guardrails", href: "#guardrails" }, { label: "Workspace", href: "#workspace", badge: "Live" }] },
          { title: "Developers", links: [{ label: "Documentation", href: "#" }, { label: "Eval harness", href: "#" }, { label: "Trace API", href: "#" }, { label: "Pricing", href: "#pricing" }] },
          { title: "Company", links: [{ label: "Changelog", href: "#" }, { label: "Status", href: "#" }, { label: "Security", href: "#" }, { label: "Careers", href: "#" }] },
        ]}
        release={{ label: "Latest release", date: "Dec 2026", version: "v1.4", title: "Policy gates & trace diffs", highlights: ["Approve over-limit tool calls inline", "Compare eval pass rates across deploys"], href: "#", linkLabel: "Read the changelog" }}
        status={{ label: "Runtime status", headline: "All regions operational", href: "#", linkLabel: "Status page", uptime: "99.98% uptime · 3 regions · 30 days", bars: Array.from({ length: 30 }, (_, i) => (i === 17 ? "degraded" : "ok")) }}
        copyright={`© 2026 ${brand}. Demo content.`}
        legal={[
          { label: "Privacy", href: "#" },
          { label: "Terms", href: "#" },
          { label: "Security", href: "#" },
        ]}
        containerClassName="max-w-[1200px]"
      />
    </div>
  );
}

export default PlatformLandingTemplate;
