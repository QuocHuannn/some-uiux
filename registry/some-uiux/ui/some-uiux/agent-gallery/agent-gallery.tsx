"use client";
/**
 * Agent Gallery: a catalog card of ready-made AI agents. Narrow it by team or search, glance at an example run, and
 * install without leaving the card: choose a workspace, allow each app its access, and a check
 * mark confirms it. Every card keeps one fixed height, so the grid never jumps between steps.
 */

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowRight, Check, CircleAlert, Download, Eye, Search, Star, X } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { MotionStyle, prefersReducedMotion, useFlip } from "@/lib/some-uiux/motion";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { sampleAgents, sampleCategories, sampleWorkspaces, type AgentTemplate, type AgentWorkspace } from "./agent-gallery-data";

export { sampleAgents, sampleCategories, sampleWorkspaces } from "./agent-gallery-data";
export type { AgentApp, AgentTemplate, AgentWorkspace } from "./agent-gallery-data";

export interface AgentGalleryProps {
  agents?: AgentTemplate[];
  /** Team chips in order; an All chip comes first. */
  categories?: string[];
  /** "all" or one of the categories. */
  category?: string;
  defaultCategory?: string;
  onCategoryChange?: (category: string) => void;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** With one workspace, or none, the first install step is skipped. Without any, onInstall gets one with an empty id and name. */
  workspaces?: AgentWorkspace[];
  installed?: string[];
  defaultInstalled?: string[];
  onInstalledChange?: (installed: string[]) => void;
  /** Performs the install once access is granted; a rejection shows the error step. Cancel, Escape and unmounting abort it. */
  onInstall?: (agent: AgentTemplate, workspace: AgentWorkspace, signal: AbortSignal) => Promise<void>;
  onPreview?: (agent: AgentTemplate) => void;
  onOpen?: (agent: AgentTemplate) => void;
  title?: string;
  /** One line under the heading; an empty string hides it. */
  description?: string;
  className?: string;
}

type Step = "summary" | "preview" | "workspace" | "grant" | "error" | "done";

const CONNECT_GAP = 340;
const SIM_INSTALL_MS = 1200;
const OUT_MS = 100;

function Spark() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 1.5l1.6 4.9 4.9 1.6-4.9 1.6L8 14.5l-1.6-4.9L1.5 8l4.9-1.6z" />
    </svg>
  );
}

const listWords = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const shortCount = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));
const matches = (a: AgentTemplate, q: string) => {
  const t = q.trim().toLowerCase();
  return !t || [a.name, a.job, a.model.name, ...a.apps.map((x) => x.name)].some((s) => s.toLowerCase().includes(t));
};

const NO_WORKSPACE: AgentWorkspace = { id: "", name: "" };

export function AgentGallery(props: AgentGalleryProps) {
  // The sample catalog shows when no data is given. With agents given, their own teams make the chips.
  const data = orSample(props, { agents: sampleAgents, categories: sampleCategories, workspaces: sampleWorkspaces });
  return <AgentGalleryView key={data === props ? "data" : "sample"} data={data} />;
}

function AgentGalleryView({ data }: { data: AgentGalleryProps }) {
  const {
    agents = NONE,
    categories = [...new Set(agents.map((a) => a.category))],
    category: categoryProp,
    defaultCategory = "all",
    onCategoryChange,
    query: queryProp,
    defaultQuery = "",
    onQueryChange,
    workspaces = NONE,
    installed: installedProp,
    defaultInstalled = [],
    onInstalledChange,
    onInstall,
    onPreview,
    onOpen,
    title = "Agent library",
    description = "Ready-made agents for each team, installed from this card.",
    className,
  } = data;
  const id = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLUListElement>(null);
  const reduced = useReducedMotion();
  const [ownCategory, setOwnCategory] = useState(defaultCategory);
  const category = categoryProp ?? ownCategory;
  const [ownQuery, setOwnQuery] = useState(defaultQuery);
  const query = queryProp ?? ownQuery;
  const [ownInstalled, setOwnInstalled] = useState(defaultInstalled);
  const installed = installedProp ?? ownInstalled;
  const [say, setSay] = useState("");

  const setCategory = (c: string) => {
    if (categoryProp === undefined) setOwnCategory(c);
    onCategoryChange?.(c);
  };
  const setQuery = (q: string) => {
    if (queryProp === undefined) setOwnQuery(q);
    onQueryChange?.(q);
  };

  const shown = useMemo(() => agents.filter((a) => (category === "all" || a.category === category) && matches(a, query)), [agents, category, query]);
  const elsewhere = useMemo(() => {
    if (shown.length || !query.trim() || category === "all") return null;
    const counts = new Map<string, number>();
    for (const a of agents) if (matches(a, query)) counts.set(a.category, (counts.get(a.category) ?? 0) + 1);
    const best = [...counts.entries()].sort((x, y) => y[1] - x[1])[0];
    return best ? { category: best[0], count: best[1] } : null;
  }, [shown.length, query, category, agents]);

  // Result counts are announced once typing settles.
  useEffect(() => {
    if (!query.trim()) return;
    const t = setTimeout(() => setSay(`${shown.length} agent${shown.length === 1 ? "" : "s"} match “${query.trim()}”.`), 450);
    return () => clearTimeout(t);
  }, [query, shown.length]);

  useFlip(gridRef, { disabled: reduced });

  const markInstalled = (agentId: string) => {
    const next = installed.includes(agentId) ? installed : [...installed, agentId];
    if (installedProp === undefined) setOwnInstalled(next);
    onInstalledChange?.(next);
  };

  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape" && query) {
      e.preventDefault();
      setQuery("");
    }
  };

  return (
    <section aria-labelledby={`${id}-title`} className={cn("@container w-full max-w-[760px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}>
      <MotionStyle />
      <header className="flex flex-col gap-3 px-4 pt-4 @min-[440px]:px-5 @min-[560px]:flex-row @min-[560px]:items-start @min-[560px]:justify-between">
        <div className="min-w-0">
          <h3 id={`${id}-title`} className="text-[15px] font-semibold leading-6 tracking-[-0.01em]">
            {title}
          </h3>
          {description && <p className="text-[12.5px] leading-5 text-muted-foreground">{description}</p>}
        </div>
        <Input
          ref={searchRef}
          size="sm"
          icon={<Search />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onSearchKey}
          placeholder="Look up by name, app or model"
          aria-label="Search agents"
          className="w-full @min-[560px]:w-60"
          trailing={
            query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  searchRef.current?.focus({ preventScroll: true });
                }}
                className={cn("inline-flex size-5 items-center justify-center rounded-full text-muted-foreground hover:text-foreground [&_svg]:size-3.5", focusRing)}
              >
                <X aria-hidden="true" />
              </button>
            ) : undefined
          }
        />
      </header>
      {categories.length > 0 && <div className="mt-3 overflow-x-auto px-4 pb-1 [mask-image:linear-gradient(to_right,black_calc(100%-20px),transparent)] [scrollbar-width:none] @min-[440px]:px-5 @min-[600px]:[mask-image:none]">
        <SegmentedControl aria-label="Team" size="sm" className="w-max" value={category} onValueChange={setCategory} options={[{ value: "all", label: "All" }, ...categories.map((c) => ({ value: c, label: c }))].map((o) => ({ ...o, label: <span className="whitespace-nowrap">{o.label}</span> }))} />
      </div>}

      <div className="px-4 pb-4 pt-3 @min-[440px]:px-5">
        {shown.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <p className="text-[13px] leading-5 text-muted-foreground">{query.trim() ? `No agent${category === "all" ? "" : ` in ${category}`} matches “${query.trim()}”.` : "No agents here yet."}</p>
            {elsewhere && (
              <Button
                size="sm"
                variant="secondary"
                iconRight={<ArrowRight />}
                onClick={() => {
                  setCategory(elsewhere.category);
                  setSay(`Showing ${elsewhere.count} in ${elsewhere.category}.`);
                  // This button leaves with the empty state: focus goes back to search.
                  searchRef.current?.focus({ preventScroll: true });
                }}
              >
                Show {elsewhere.count} in {elsewhere.category}
              </Button>
            )}
          </div>
        ) : (
          <ul ref={gridRef} className="grid grid-cols-1 gap-3 @min-[600px]:grid-cols-2">
            {shown.map((a) => (
              <li key={a.id} data-su-flip={a.id} className="min-w-0 animate-[su-agent-gallery-in_200ms_ease-out] motion-reduce:animate-none">
                <AgentCard
                  agent={a}
                  installed={installed.includes(a.id)}
                  workspaces={workspaces}
                  onInstall={onInstall}
                  onPreview={onPreview}
                  onOpen={onOpen}
                  onInstalled={() => markInstalled(a.id)}
                  announce={setSay}
                  reduced={reduced}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {say}
      </p>
    </section>
  );
}

function AppTile({ mark, className }: { mark?: ReactNode; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("inline-flex size-6 shrink-0 items-center justify-center rounded-[7px] bg-muted text-foreground/75 [&_svg]:size-3.5 dark:bg-muted/70", className)}>
      {mark ?? <Spark />}
    </span>
  );
}

function AgentCard({
  agent,
  installed,
  workspaces,
  onInstall,
  onPreview,
  onOpen,
  onInstalled,
  announce,
  reduced,
}: {
  agent: AgentTemplate;
  installed: boolean;
  workspaces: AgentWorkspace[];
  onInstall?: AgentGalleryProps["onInstall"];
  onPreview?: (agent: AgentTemplate) => void;
  onOpen?: (agent: AgentTemplate) => void;
  onInstalled: () => void;
  announce: (msg: string) => void;
  reduced: boolean;
}) {
  const cardId = useId();
  const card = useRef<HTMLElement>(null);
  const [step, setStep] = useState<Step>("summary");
  const [shownStep, setShownStep] = useState<Step>("summary");
  const [leaving, setLeaving] = useState(false);
  const [workspace, setWorkspace] = useState(workspaces[0]?.id ?? "");
  const [connected, setConnected] = useState(0);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState("");
  const abort = useRef<AbortController | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const wantFocus = useRef(false);
  // No workspaces: the install still runs, and hands on one without a name.
  const ws = workspaces.find((w) => w.id === workspace) ?? workspaces[0] ?? NO_WORKSPACE;

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(
    () => () => {
      abort.current?.abort();
      timers.current.forEach(clearTimeout);
    },
    [],
  );

  // Steps crossfade in place: the old one fades out, then the new one fades in.
  useEffect(() => {
    if (step === shownStep) return;
    const quick = prefersReducedMotion();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the fade out starts on the frame the step changes
    setLeaving(!quick);
    const t = setTimeout(() => {
      setShownStep(step);
      setLeaving(false);
    }, quick ? 0 : OUT_MS);
    return () => clearTimeout(t);
  }, [step, shownStep]);
  // After a step the person chose, focus moves to that step's main control; back on the summary it returns to Install (or Open).
  useEffect(() => {
    if (leaving || !wantFocus.current) return;
    wantFocus.current = false;
    // Never pull focus back from somewhere else on the page.
    const active = document.activeElement;
    if (active && active !== document.body && !card.current?.contains(active)) return;
    card.current?.querySelector<HTMLElement>(shownStep === "summary" ? "[data-su-return]" : "[data-su-main]")?.focus({ preventScroll: true });
  }, [shownStep, leaving]);

  const go = (s: Step) => {
    wantFocus.current = true;
    setStep(s);
  };

  const cancel = () => {
    abort.current?.abort();
    clearTimers();
    setConnecting(false);
    setConnected(0);
    if (step === "grant" && connecting) announce(`Cancelled installing ${agent.name}.`);
    go("summary");
  };

  const startInstall = () => {
    if (installed) return;
    go(workspaces.length > 1 ? "workspace" : "grant");
  };

  const allow = () => {
    if (connecting) return;
    setConnecting(true);
    setConnected(0);
    setError("");
    const ctrl = new AbortController();
    abort.current = ctrl;
    const quick = prefersReducedMotion();
    announce(`Connecting ${listWords(agent.apps.map((a) => a.name))}.`);
    agent.apps.forEach((_, i) => timers.current.push(setTimeout(() => setConnected(i + 1), quick ? 0 : CONNECT_GAP * (i + 1))));
    timers.current.push(
      setTimeout(
        async () => {
          try {
            if (onInstall) await onInstall(agent, ws, ctrl.signal);
            else {
              const { promise, resolve, reject } = Promise.withResolvers<void>();
              const t = setTimeout(resolve, quick ? 200 : SIM_INSTALL_MS);
              ctrl.signal.addEventListener("abort", () => (clearTimeout(t), reject(ctrl.signal.reason)), { once: true });
              await promise;
            }
            if (ctrl.signal.aborted) return;
            setConnecting(false);
            onInstalled();
            announce(`${agent.name} is installed${ws.name && ` in ${ws.name}`}.${onInstall ? "" : " Simulated, nothing was connected."}`);
            go("done");
          } catch (e) {
            if (ctrl.signal.aborted) return;
            setConnecting(false);
            const msg = e instanceof Error && e.message ? e.message : "The workspace did not answer.";
            setError(msg);
            announce(`${agent.name} could not be installed. ${msg}`);
            go("error");
          }
        },
        quick ? 0 : CONNECT_GAP * (agent.apps.length + 1),
      ),
    );
  };

  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== "Escape" || step === "summary") return;
    e.stopPropagation();
    cancel();
  };

  const view = shownStep;
  const main = { "data-su-main": "" };
  const stepBody = (() => {
    switch (view) {
      case "summary":
        return (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1">
                {agent.apps.map((a) => (
                  <AppTile key={a.name} mark={a.mark} />
                ))}
              </span>
              <span className="flex min-w-0 items-center gap-1.5 text-[12px] leading-4 text-muted-foreground">
                <span aria-hidden="true" className="inline-flex size-3.5 shrink-0 items-center justify-center text-primary [&_svg]:size-3">
                  {agent.model.mark ?? <Spark />}
                </span>
                <span className="truncate">{agent.model.name}</span>
              </span>
            </div>
            <h4 id={`${cardId}-name`} className="mt-3 truncate text-[14px] font-semibold leading-5">
              {agent.name}
            </h4>
            <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-5 text-muted-foreground">{agent.job}</p>
            <p className="sr-only">Connects to {listWords(agent.apps.map((a) => a.name))}.</p>
            <div className="mt-auto flex items-center justify-between gap-2 pt-2">
              <span className="flex items-center gap-3 text-[12px] leading-4 text-muted-foreground tabular-nums">
                {installed ? (
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                    <Check aria-hidden="true" className="size-3.5" />
                    Installed
                  </span>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1" aria-label={`Rated ${agent.rating.toFixed(1)} out of 5`}>
                      <Star aria-hidden="true" className="size-3 fill-current" />
                      {agent.rating.toFixed(1)}
                    </span>
                    <span className="inline-flex items-center gap-1" aria-label={`${agent.installs.toLocaleString("en-US")} installs`}>
                      <Download aria-hidden="true" className="size-3" />
                      {shortCount(agent.installs)}
                    </span>
                  </>
                )}
              </span>
              <span className={cn("flex items-center gap-1.5", !installed && "transition-[opacity,transform] duration-160 ease-out motion-reduce:transition-none [@media(hover:hover)]:translate-y-0.5 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/card:translate-y-0 [@media(hover:hover)]:group-hover/card:opacity-100 [@media(hover:hover)]:group-focus-within/card:translate-y-0 [@media(hover:hover)]:group-focus-within/card:opacity-100")}>
                {installed ? (
                  <Button size="xs" variant="secondary" data-su-return="" onClick={() => (onOpen ? onOpen(agent) : announce(`Opening ${agent.name} is simulated in this preview.`))}>
                    Open
                  </Button>
                ) : (
                  <>
                    {agent.preview?.length ? (
                      <Button
                        size="xs"
                        variant="ghost"
                        icon={<Eye />}
                        onClick={() => {
                          onPreview?.(agent);
                          go("preview");
                        }}
                        aria-label={`Preview ${agent.name}`}
                      >
                        Preview
                      </Button>
                    ) : null}
                    <Button size="xs" data-su-return="" onClick={startInstall} aria-label={`Install ${agent.name}`}>
                      Install
                    </Button>
                  </>
                )}
              </span>
            </div>
          </div>
        );
      case "preview":
        return (
          <div className="flex h-full flex-col">
            <p className="text-[12px] font-medium leading-4 text-muted-foreground">Sample run · {agent.name}</p>
            <ol className="mt-2 flex flex-col gap-1.5">
              {(agent.preview ?? []).slice(0, 3).map((s, i) => (
                <li key={i} className="flex items-start gap-2 text-[12.5px] leading-5">
                  <span aria-hidden="true" className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-medium tabular-nums">
                    {i + 1}
                  </span>
                  <span className="min-w-0 line-clamp-1">{s}</span>
                </li>
              ))}
            </ol>
            <div className="mt-auto flex justify-end gap-1.5 pt-2">
              <Button size="xs" variant="ghost" onClick={cancel}>
                Back
              </Button>
              {!installed && (
                <Button size="xs" {...main} onClick={startInstall}>
                  Install
                </Button>
              )}
            </div>
          </div>
        );
      case "workspace":
        return (
          <div className="flex h-full flex-col">
            <p id={`${cardId}-ws`} className="text-[12px] font-medium leading-4 text-muted-foreground">
              Install {agent.name} in
            </p>
            <WorkspacePicker labelledBy={`${cardId}-ws`} workspaces={workspaces} value={workspace} onChange={setWorkspace} />
            <div className="mt-auto flex justify-end gap-1.5 pt-2">
              <Button size="xs" variant="ghost" onClick={cancel}>
                Cancel
              </Button>
              <Button size="xs" iconRight={<ArrowRight />} onClick={() => go("grant")}>
                Continue
              </Button>
            </div>
          </div>
        );
      case "grant":
        return (
          <div className="flex h-full flex-col">
            <p className="text-[12px] font-medium leading-4 text-muted-foreground">
              {agent.name} asks for{workspaces.length > 1 ? ` · ${ws.name}` : ""}
            </p>
            <ul aria-label={`Access ${agent.name} asks for`} className="-mr-2 mt-2 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-2">
              {agent.apps.map((a, i) => {
                const done = connecting ? i < connected : false;
                const busy = connecting && i === connected;
                return (
                  <li key={a.name} className="flex items-center gap-2.5">
                    <AppTile mark={a.mark} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-medium leading-4">{a.name}</span>
                      <span className="block truncate text-[12px] leading-4 text-muted-foreground">{a.scope}</span>
                    </span>
                    <span className="inline-flex size-4 shrink-0 items-center justify-center">
                      {done && <Check aria-hidden="true" className="size-3.5 text-emerald-700 animate-[su-agent-gallery-check_200ms_ease-out] motion-reduce:animate-none dark:text-emerald-400" />}
                      {busy && <Spinner label="" className="size-3.5 text-muted-foreground" />}
                    </span>
                    <span className="sr-only">{done ? ", connected" : busy ? ", connecting" : ""}</span>
                  </li>
                );
              })}
            </ul>
            <div className="flex shrink-0 justify-end gap-1.5 pt-2">
              <Button size="xs" variant="ghost" onClick={cancel}>
                Cancel
              </Button>
              <Button size="xs" {...main} onClick={allow} aria-busy={connecting || undefined}>
                <span className="grid [&>*]:[grid-area:1/1]">
                  <span aria-hidden={connecting || undefined} className={cn("whitespace-nowrap", connecting && "invisible")}>
                    Allow and install
                  </span>
                  <span aria-hidden={!connecting || undefined} className={cn("inline-flex items-center justify-center gap-1.5 whitespace-nowrap", !connecting && "invisible")}>
                    <Spinner label="" className="size-3" />
                    Connecting
                  </span>
                </span>
              </Button>
            </div>
          </div>
        );
      case "error":
        return (
          <div className="flex h-full flex-col">
            <p className="flex items-center gap-1.5 text-[13px] font-medium leading-5 text-red-700 dark:text-red-400">
              <CircleAlert aria-hidden="true" className="size-4" />
              Could not install
            </p>
            <p className="mt-1 line-clamp-3 text-[12.5px] leading-5 text-muted-foreground">{error}</p>
            <div className="mt-auto flex justify-end gap-1.5 pt-2">
              <Button size="xs" variant="ghost" onClick={cancel}>
                Cancel
              </Button>
              <Button
                size="xs"
                {...main}
                onClick={() => {
                  wantFocus.current = true;
                  setStep("grant");
                  allow();
                }}
              >
                Try again
              </Button>
            </div>
          </div>
        );
      case "done":
        return (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-400" data-su-m="pop">
              <Check aria-hidden="true" className="size-4.5" strokeWidth={2.5} />
            </span>
            <p className="text-[13.5px] font-medium leading-5">{agent.name} is ready</p>
            <p className="text-[12px] leading-4 text-muted-foreground">Installed in {ws?.name ?? "your workspace"}</p>
            <div className="flex gap-1.5 pt-1">
              <Button size="xs" variant="ghost" onClick={() => go("summary")}>
                Done
              </Button>
              <Button size="xs" {...main} onClick={() => (onOpen ? onOpen(agent) : announce(`Opening ${agent.name} is simulated in this preview.`))}>
                Open
              </Button>
            </div>
          </div>
        );
    }
  })();

  return (
    <article ref={card} aria-labelledby={`${cardId}-name`} onKeyDown={onKey} className="group/card relative h-[184px] rounded-[12px] bg-card p-3.5 shadow-[0_0_0_1px_var(--border)] transition-shadow duration-160 hover:shadow-[0_0_0_1px_var(--border),0_4px_14px_-6px_rgb(0_0_0/0.12)]">
      {view !== "summary" && (
        <span id={`${cardId}-name`} className="sr-only">
          {agent.name}
        </span>
      )}
      <div key={view} className={cn("h-full transition-opacity motion-reduce:transition-none", leaving ? "pointer-events-none opacity-0 duration-100" : "opacity-100 duration-160", !leaving && !reduced && view !== "summary" && "animate-[su-agent-gallery-in_160ms_ease-out]")} inert={leaving || undefined}>
        {stepBody}
      </div>
    </article>
  );
}

function WorkspacePicker({ labelledBy, workspaces, value, onChange }: { labelledBy: string; workspaces: AgentWorkspace[]; value: string; onChange: (v: string) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const index = Math.max(0, workspaces.findIndex((w) => w.id === value));
  const move = (e: KeyboardEvent<HTMLButtonElement>) => {
    const n = workspaces.length;
    const to = e.key === "ArrowDown" || e.key === "ArrowRight" ? (index + 1) % n : e.key === "ArrowUp" || e.key === "ArrowLeft" ? (index - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    onChange(workspaces[to]!.id);
    refs.current[to]?.focus();
  };
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="-mx-1 mt-1 flex max-h-[104px] flex-col gap-1 overflow-y-auto p-1">
      {workspaces.map((w, i) => {
        const on = i === index;
        return (
          <button
            key={w.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            data-su-main={on ? "" : undefined}
            onClick={() => onChange(w.id)}
            onKeyDown={move}
            className={cn("flex items-center gap-2.5 rounded-[9px] px-2.5 py-1.5 text-left transition-colors", on ? "bg-muted shadow-[0_0_0_1px_var(--border)]" : "hover:bg-muted/60", focusRing)}
          >
            <span aria-hidden="true" className={cn("inline-flex size-3.5 shrink-0 items-center justify-center rounded-full border", on ? "border-primary" : "border-muted-foreground/50")}>
              {on && <span className="size-1.5 rounded-full bg-primary" />}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[12.5px] font-medium leading-4">{w.name}</span>
              {w.detail && <span className="block truncate text-[12px] leading-4 text-muted-foreground">{w.detail}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
