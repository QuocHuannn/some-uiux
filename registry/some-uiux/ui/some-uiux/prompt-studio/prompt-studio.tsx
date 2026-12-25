"use client";
/**
 * Prompt Studio: edit, try and ship one prompt template. Next to the title sit a version chip (history, compare with
 * production, promote, undo) and a model chip with a thinking level. {{variables}} show as colored chips that matching
 * fields fill per test case; Run writes a reply at the bottom with time, tokens and cost.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, CircleAlert, Copy, GitCompareArrows, Play, RotateCcw, Square, Undo2 } from "lucide-react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { Popover } from "@/components/ui/some-uiux/popover";
import { PromptEditor } from "@/components/ui/some-uiux/prompt-editor/prompt-editor";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { MotionStyle, prefersReducedMotion, SwapText } from "@/lib/some-uiux/motion";
import { cn, focusRing, NONE, orSample, writeClipboard } from "@/lib/some-uiux/utils";
import {
  createSimulatedRunner,
  estimateTokens,
  formatCost,
  relativeDay,
  render,
  SAMPLE_CASES,
  SAMPLE_MODELS,
  SAMPLE_NOW,
  SAMPLE_VERSIONS,
  variablesIn,
  wordDiff,
  type StudioCase,
  type StudioModel,
  type StudioRunRequest,
  type StudioThinking,
  type StudioVersion,
} from "./prompt-studio-data";

export { createSimulatedRunner, render, variablesIn, wordDiff } from "./prompt-studio-data";
export type { StudioCase, StudioModel, StudioRunRequest, StudioThinking, StudioVersion } from "./prompt-studio-data";

export interface PromptStudioProps {
  name?: string;
  /** Saved versions, newest first. */
  versions?: StudioVersion[];
  /** The version open in the editor. Default: the newest. */
  versionId?: string;
  /** The version production serves. Default: none; for the sample, the open version. */
  productionId?: string | null;
  /** The draft to open with. Default: the open version's text. */
  template?: { system: string; user: string };
  /** Order of the variables for colors and fields; names found in the text are added after. */
  variables?: string[];
  testCases?: StudioCase[];
  models?: StudioModel[];
  defaultModel?: string;
  defaultThinking?: StudioThinking;
  /** Reference time for relative dates. Default: fixed for the sample; plain dates otherwise. */
  now?: string | number | Date;
  /** Runs the prompt. Return the reply or text deltas; throw to show Run failed with Retry. Without it only the sample runs, simulated. */
  onRun?: (request: StudioRunRequest, signal: AbortSignal) => Promise<string | AsyncIterable<string>> | AsyncIterable<string>;
  /** Fires on promote; undo fires it again with the two ids reversed. */
  onPromote?: (versionId: string, previousId: string | null) => void;
  onTemplateChange?: (template: { system: string; user: string }) => void;
  className?: string;
}

const TONES = ["var(--chart-1, oklch(0.585 0.2 277))", "var(--chart-3, oklch(0.66 0.14 160))", "var(--chart-4, oklch(0.74 0.15 75))", "var(--chart-5, oklch(0.62 0.19 20))"];
const THINK: { value: StudioThinking; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

type RunState = { status: "idle" } | { status: "thinking" | "writing" | "done" | "stopped" | "error"; text: string; chunks: string[]; ms: number; tokensIn: number; tokensOut: number; cost: number; simulated: boolean; error?: string };

function isIterable(x: unknown): x is AsyncIterable<string> {
  return !!x && typeof (x as AsyncIterable<string>)[Symbol.asyncIterator] === "function";
}

export function PromptStudio(props: PromptStudioProps) {
  // The sample prompt shows when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { name: "Class change reply", versions: SAMPLE_VERSIONS, testCases: SAMPLE_CASES, models: SAMPLE_MODELS, template: undefined });
  return <Studio key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function Studio({ data, sample }: { data: PromptStudioProps; sample: boolean }) {
  const {
    name = "Prompt",
    versions = NONE,
    versionId: versionIdProp,
    productionId: productionProp,
    template,
    variables: variablesProp,
    testCases = NONE,
    models = NONE,
    defaultModel,
    defaultThinking,
    now: nowProp,
    onRun,
    onPromote,
    onTemplateChange,
    className,
  } = data;
  const id = useId();
  // Replies come from onRun, or from the script of the sample.
  const canRun = sample || !!onRun;
  const now = nowProp !== undefined ? new Date(nowProp).getTime() : sample ? SAMPLE_NOW : undefined;

  // Versions, cases and models can come after mount.
  const [openId, setOpenId] = useState<string>();
  const first = useMemo(() => versions.find((v) => v.id === versionIdProp) ?? versions[0], [versions, versionIdProp]);
  const open = useMemo(() => versions.find((v) => v.id === openId) ?? first, [versions, openId, first]);
  const [promoted, setProduction] = useState<string | null>();
  const production = promoted !== undefined ? promoted : productionProp !== undefined ? productionProp : sample ? (first?.id ?? null) : null;
  const [lastPromotion, setLastPromotion] = useState<{ to: string; from: string | null } | null>(null);
  const [typed, setDraft] = useState<{ system: string; user: string } | null>(null);
  const system = (typed ?? template ?? open)?.system ?? "";
  const user = (typed ?? template ?? open)?.user ?? "";
  const draft = useMemo(() => ({ system, user }), [system, user]);
  const [tab, setTab] = useState<"system" | "user">("system");
  const [compare, setCompare] = useState(false);
  const [pickedCase, setCaseId] = useState<string | null>(null);
  const testCase = useMemo(() => testCases.find((c) => c.id === pickedCase) ?? testCases[0], [testCases, pickedCase]);
  const caseId = testCase?.id ?? null;
  const [values, setValues] = useState<Record<string, Record<string, string>>>({});
  const [focusVar, setFocusVar] = useState<string | null>(null);
  const [modelId, setModelId] = useState(defaultModel);
  const model = models.find((m) => m.id === modelId) ?? models[0];
  const [pickedThinking, setThinking] = useState(defaultThinking);
  const thinking: StudioThinking = pickedThinking ?? model?.defaultThinking ?? "medium";
  // The first ones there stay open: a version or case somebody else saves meanwhile must not take their place under a draft.
  if (openId === undefined && first && (versionIdProp === undefined || first.id === versionIdProp)) setOpenId(first.id);
  if (pickedCase === null && testCase) setCaseId(testCase.id);
  if (modelId === undefined && model) setModelId(model.id);
  const [run, setRun] = useState<RunState>({ status: "idle" });
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [copied, setCopied] = useState(false);
  const versionChip = useRef<HTMLButtonElement>(null);
  const runButton = useRef<HTMLButtonElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const abort = useRef<AbortController | null>(null);
  const raf = useRef(0);
  const simulated = useMemo(() => createSimulatedRunner(), []);
  const latest = useRef({ onRun, onPromote, onTemplateChange });
  useLayoutEffect(() => {
    latest.current = { onRun, onPromote, onTemplateChange };
  });
  useEffect(
    () => () => {
      abort.current?.abort();
      cancelAnimationFrame(raf.current);
      clearTimeout(copyTimer.current);
    },
    [],
  );

  const vars = useMemo(() => {
    const found = variablesIn(draft.system, draft.user);
    const order = [...(variablesProp ?? []), ...found.filter((v) => !(variablesProp ?? []).includes(v))];
    return order;
  }, [draft, variablesProp]);
  const tone = (v: string) => TONES[Math.max(0, vars.indexOf(v)) % TONES.length];
  const caseValues = useMemo(() => ({ ...testCase?.values, ...values[testCase?.id ?? "__free"] }), [testCase, values]);
  const missing = vars.filter((v) => !caseValues[v]?.trim());

  const setDraftPart = (part: "system" | "user", text: string) => {
    setDraft((d) => {
      const from = d ?? draft;
      if (from[part] === text) return d;
      const next = { ...from, [part]: text };
      latest.current.onTemplateChange?.(next);
      return next;
    });
  };

  const setValue = (v: string, text: string) => {
    const key = caseId ?? "__free";
    setValues((all) => ({ ...all, [key]: { ...(all[key] ?? {}), [v]: text } }));
  };

  // Every chip of a variable flashes when its field changes.
  const root = useRef<HTMLDivElement>(null);
  const flash = (v: string) => {
    if (prefersReducedMotion()) return;
    root.current?.querySelectorAll<HTMLElement>(`.su-prompt-var[data-variable="${v}"]`).forEach((el) => {
      el.animate([{ boxShadow: `0 0 0 3px color-mix(in srgb, ${tone(v)} 45%, transparent)` }, { boxShadow: "0 0 0 0 transparent" }], { duration: 520, easing: "ease-out" });
    });
  };

  const openVersion = (v: StudioVersion) => {
    setOpenId(v.id);
    setDraft({ system: v.system, user: v.user });
    latest.current.onTemplateChange?.({ system: v.system, user: v.user });
    setCompare(false);
    setStatus(`Opened ${v.label}${v.id === production ? ", the production version" : ""}.`);
  };
  const promote = (to: string) => {
    const from = production;
    if (to === from) return;
    setProduction(to);
    setLastPromotion({ to, from });
    latest.current.onPromote?.(to, from);
    setStatus(`${versions.find((v) => v.id === to)?.label ?? to} is now in production.`);
  };
  const undoPromotion = () => {
    if (!lastPromotion) return;
    setProduction(lastPromotion.from);
    if (lastPromotion.from) latest.current.onPromote?.(lastPromotion.from, lastPromotion.to);
    setStatus(`Production is back on ${versions.find((v) => v.id === lastPromotion.from)?.label ?? "the previous version"}.`);
    setLastPromotion(null);
    // The undo control goes away: focus the promote row if it was used in the history, else the version chip.
    const panel = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>("[data-su-popover]");
    requestAnimationFrame(() => (panel?.querySelector<HTMLElement>("[data-su-promote]") ?? versionChip.current)?.focus({ preventScroll: true }));
  };

  const productionVersion = versions.find((v) => v.id === production);
  const edited = !!open && (draft.system !== open.system || draft.user !== open.user);

  const start = useCallback(async () => {
    abort.current?.abort();
    cancelAnimationFrame(raf.current);
    const ctrl = new AbortController();
    abort.current = ctrl;
    const rendered = { system: render(draft.system, caseValues), user: render(draft.user, caseValues) };
    const req: StudioRunRequest = { template: draft, rendered, values: caseValues, model: model?.id ?? "", thinking, caseId, versionId: open?.id ?? "" };
    const isSim = !latest.current.onRun;
    const tokensIn = estimateTokens(rendered.system + rendered.user);
    const began = performance.now();
    setRun(() => ({ status: "thinking", text: "", chunks: [], ms: 0, tokensIn, tokensOut: 0, cost: 0, simulated: isSim }));
    setStatus(`Running${isSim ? " a simulated reply" : ""}${model ? ` with ${model.name}` : ""}.`);
    const cost = (out: number) => ((model?.input ?? 0) * tokensIn + (model?.output ?? 0) * out) / 1_000_000;
    try {
      const result = latest.current.onRun ? latest.current.onRun(req, ctrl.signal) : simulated(req, ctrl.signal);
      const source = isIterable(result) ? result : await result;
      if (ctrl.signal.aborted) return;
      const reduced = prefersReducedMotion();
      let buffer = "";
      let shown = "";
      let ended = false;
      let last = 0;
      let acc = 0;
      let first = true;
      const drained = new Promise<void>((resolve) => {
        const frame = (t: number) => {
          acc += last ? Math.min(64, t - last) : 40;
          last = t;
          if (acc >= 40 || reduced) {
            acc = 0;
            const words = buffer.match(/\S+\s*/g) ?? [];
            if (words.length) {
              const n = reduced ? words.length : Math.min(words.length, 3 + Math.floor(words.length / 12) + (first ? 0 : 1));
              first = false;
              const chunk = words.slice(0, n).join("");
              buffer = buffer.slice(chunk.length);
              shown += chunk;
              const text = shown;
              const out = estimateTokens(text);
              setRun((r) => (r.status === "idle" ? r : { ...r, status: "writing", text, chunks: [...r.chunks, chunk], tokensOut: out, cost: cost(out), ms: performance.now() - began }));
            }
          }
          if (ended && !buffer) return resolve();
          raf.current = requestAnimationFrame(frame);
        };
        raf.current = requestAnimationFrame(frame);
      });
      if (typeof source === "string") buffer += source;
      else
        for await (const d of source) {
          if (ctrl.signal.aborted) return;
          buffer += d;
        }
      ended = true;
      await drained;
      if (ctrl.signal.aborted) return;
      setRun((r) => (r.status === "idle" ? r : { ...r, status: "done", ms: performance.now() - began }));
      setStatus(`Reply ready${isSim ? " (simulated)" : ""}.`);
    } catch (e) {
      if (ctrl.signal.aborted) return;
      cancelAnimationFrame(raf.current);
      const message = e instanceof Error && e.message ? e.message : "The run failed.";
      setRun((r) => (r.status === "idle" ? r : { ...r, status: "error", error: message, ms: performance.now() - began }));
      setStatus(`Run failed. ${message}`);
    }
  }, [caseId, caseValues, draft, model, open, simulated, thinking]);

  const stop = () => {
    abort.current?.abort();
    cancelAnimationFrame(raf.current);
    setRun((r) => (r.status === "idle" ? r : { ...r, status: "stopped" }));
    setStatus("Stopped. The reply so far is kept.");
  };
  const running = run.status === "thinking" || run.status === "writing";

  const leaveCompare = () => {
    setCompare(false);
    setStatus("Back to editing.");
    // "Back to editing" unmounts with compare: focus the active tab.
    requestAnimationFrame(() => document.getElementById(tabId(tab))?.focus({ preventScroll: true }));
  };

  const onCardKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      e.stopPropagation();
      if (!running && canRun) void start();
    } else if (e.key === "Escape" && compare && !versionsOpen && !modelOpen) {
      leaveCompare();
    }
  };

  // One style rule per variable: its color, and a dashed outline while it has no value.
  const scope = id.replace(/[^\w-]/g, "");
  const chipCss = vars
    .map((v) => {
      const t = tone(v);
      const miss = missing.includes(v);
      const active = focusVar === v;
      return `[data-su-ps="${scope}"] .su-prompt-var[data-variable="${v}"]{background:color-mix(in srgb,${t} ${active ? 26 : 15}%,transparent);color:color-mix(in srgb,${t} 55%,var(--foreground));box-shadow:${miss ? `inset 0 0 0 1px color-mix(in srgb,${t} 70%,transparent)` : "none"};outline:${miss ? `1px dashed color-mix(in srgb,${t} 80%,var(--foreground))` : "none"};outline-offset:-1px}`;
    })
    .join("");

  const panelId = (t: "system" | "user") => `${id}-${t}-panel`;
  const tabId = (t: "system" | "user") => `${id}-${t}-tab`;

  return (
    <div ref={root} data-su-ps={scope} onKeyDownCapture={onCardKey} className={cn("@container w-full max-w-[760px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}>
      <MotionStyle />
      <style>{chipCss}</style>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pb-3 pt-4 @min-[480px]:px-5">
        <h3 className="min-w-0 flex-1 basis-40 truncate text-[15px] font-semibold leading-6 tracking-[-0.01em]">{name}</h3>
        <div className="flex flex-wrap items-center gap-1.5">
          {versions.length > 0 && <Popover
            open={versionsOpen}
            onOpenChange={setVersionsOpen}
            align="end"
            aria-label="Versions"
            className="w-[min(340px,calc(100vw-16px))] p-1"
            trigger={
              <button ref={versionChip} type="button" className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium shadow-[0_0_0_1px_var(--border)] hover:bg-muted", focusRing)}>
                <SwapText value={`${open?.id}-${edited}`}>
                  {open?.label}
                  {edited ? " (edited)" : ""}
                </SwapText>
                <span className={cn("rounded-full px-1.5 text-[10.5px] leading-4", open?.id === production ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400" : "bg-muted text-muted-foreground")}>
                  {open?.id === production ? "Production" : open?.id === versions[0]?.id ? "Latest" : "Older"}
                </span>
                <ChevronDown aria-hidden="true" className="size-3.5 text-muted-foreground" />
              </button>
            }
          >
            <VersionList
              versions={versions}
              openId={open?.id}
              production={production}
              now={now}
              onOpen={(v) => {
                openVersion(v);
                setVersionsOpen(false);
                versionChip.current?.focus({ preventScroll: true });
              }}
            />
            <div className="mt-1 flex flex-col gap-0.5 border-t border-border p-1 pt-1.5">
              <button
                type="button"
                disabled={!productionVersion}
                onClick={() => {
                  setCompare(true);
                  setVersionsOpen(false);
                  versionChip.current?.focus({ preventScroll: true });
                  setStatus(`Comparing the draft with ${productionVersion?.label} in production. Escape returns to editing.`);
                }}
                className={cn("flex h-8 items-center gap-2 rounded-[8px] px-2 text-start text-[13px] hover:bg-muted disabled:opacity-50", focusRing)}
              >
                <GitCompareArrows aria-hidden="true" className="size-4 text-muted-foreground" />
                {`Compare draft with ${productionVersion?.label ?? "production"}`}
              </button>
              <button
                type="button"
                data-su-promote=""
                aria-disabled={!open || open.id === production || undefined}
                onClick={() => open && open.id !== production && promote(open.id)}
                className={cn("flex h-8 items-center gap-2 rounded-[8px] px-2 text-start text-[13px] hover:bg-muted aria-disabled:cursor-default aria-disabled:opacity-50 aria-disabled:hover:bg-transparent", focusRing)}
              >
                <Check aria-hidden="true" className="size-4 text-muted-foreground" />
                {open?.id === production ? `${open?.label} is in production` : `Promote ${open?.label} to production`}
              </button>
              {lastPromotion && (
                <button type="button" onClick={undoPromotion} className={cn("flex h-8 items-center gap-2 rounded-[8px] px-2 text-start text-[13px] hover:bg-muted", focusRing)}>
                  <Undo2 aria-hidden="true" className="size-4 text-muted-foreground" />
                  {`Undo, put ${versions.find((v) => v.id === lastPromotion.from)?.label ?? "the previous version"} back`}
                </button>
              )}
              <p className="px-2 pb-1 pt-0.5 text-[11.5px] text-muted-foreground">{productionVersion ? `Production serves ${productionVersion.label}.` : "Nothing is in production."}</p>
            </div>
          </Popover>}
          <Popover
            open={modelOpen}
            onOpenChange={setModelOpen}
            align="end"
            aria-label={models.length ? "Model" : "Thinking"}
            className="w-[min(280px,calc(100vw-16px))] p-1"
            trigger={
              <button type="button" className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium shadow-[0_0_0_1px_var(--border)] hover:bg-muted", focusRing)}>
                <SwapText value={`${model?.id}-${thinking}`}>
                  {model?.name}
                  <span className={cn("font-normal", model && "ml-1.5")}>{!model && "Thinking: "}</span>
                  <span className="font-normal text-muted-foreground">{THINK.find((t) => t.value === thinking)?.label}</span>
                </SwapText>
                <ChevronDown aria-hidden="true" className="size-3.5 text-muted-foreground" />
              </button>
            }
          >
            <ModelList
              models={models}
              value={model?.id}
              onChange={(m) => {
                setModelId(m.id);
                setThinking(m.defaultThinking ?? "medium");
                setStatus(`${m.name}, ${m.defaultThinking ?? "medium"} thinking.`);
              }}
            />
            <div className={cn("px-2 pb-2 pt-2.5", models.length > 0 && "mt-1 border-t border-border")}>
              <p className="mb-1.5 text-[11.5px] font-medium text-muted-foreground">Thinking</p>
              <SegmentedControl aria-label="Thinking" size="sm" className="w-full" value={thinking} onValueChange={(v) => setThinking(v as StudioThinking)} options={THINK} />
            </div>
          </Popover>
        </div>
      </header>

      <div className="px-4 @min-[480px]:px-5">
        <div className="flex items-center justify-between gap-2">
          <SegmentedControl
            role="tablist"
            aria-label="Message"
            size="sm"
            value={tab}
            onValueChange={(v) => setTab(v as "system" | "user")}
            options={[
              { value: "system", label: "System", id: tabId("system"), controls: panelId("system") },
              { value: "user", label: "User", id: tabId("user"), controls: panelId("user") },
            ]}
          />
          {compare && (
            <Button size="xs" variant="ghost" onClick={leaveCompare}>
              Back to editing
            </Button>
          )}
        </div>
        <div className="mt-2 grid">
          {(["system", "user"] as const).map((t) => (
            <div
              key={t}
              id={panelId(t)}
              role="tabpanel"
              aria-labelledby={tabId(t)}
              inert={tab !== t || undefined}
              className={cn("[grid-area:1/1] min-w-0", tab !== t && "invisible")}
            >
              {compare && productionVersion ? (
                <CompareView before={productionVersion[t]} after={draft[t]} label={productionVersion.label} />
              ) : (
                <PromptEditor
                  value={draft[t]}
                  onChange={(md) => setDraftPart(t, md)}
                  variables={vars}
                  label={`${t === "system" ? "System" : "User"} message`}
                  placeholder={t === "system" ? "How the model should behave" : "What you ask, with {{variables}}"}
                  minHeight="7.5rem"
                  maxHeight="16rem"
                />
              )}
            </div>
          ))}
        </div>

        {vars.length > 0 && (
          <fieldset className="mt-3">
            <legend className="sr-only">Variable values</legend>
            <div className="grid grid-cols-1 gap-2 @min-[340px]:grid-cols-2 @min-[560px]:grid-cols-4">
              {vars.map((v) => (
                <label key={v} className="flex min-w-0 flex-col gap-1">
                  <span className="flex items-center gap-1.5 text-[11.5px] font-medium" style={{ color: `color-mix(in srgb, ${tone(v)} 60%, var(--foreground))` }}>
                    <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full" style={{ background: tone(v) }} />
                    <span className="truncate font-mono">{v}</span>
                    {missing.includes(v) && <span className="sr-only">, empty</span>}
                  </span>
                  <input
                    value={caseValues[v] ?? ""}
                    onChange={(e) => {
                      setValue(v, e.target.value);
                      flash(v);
                    }}
                    onFocus={() => setFocusVar(v)}
                    onBlur={() => setFocusVar(null)}
                    placeholder="Empty"
                    className="h-8 w-full min-w-0 rounded-[8px] bg-background px-2.5 text-[13px] shadow-[0_0_0_1px_var(--border)] outline-none placeholder:text-muted-foreground/80 focus-visible:shadow-[0_0_0_1px_var(--ring),0_0_0_3px_color-mix(in_srgb,var(--ring)_25%,transparent)]"
                  />
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {testCases.length > 0 && (
            <div className="min-w-0 @max-[479px]:w-full @max-[479px]:[&>*]:w-full">
              <SegmentedControl
                aria-label="Test case"
                size="sm"
                value={caseId ?? ""}
                onValueChange={(v) => {
                  setCaseId(v);
                  setStatus(`Loaded the ${testCases.find((c) => c.id === v)?.label} case.`);
                }}
                options={testCases.map((c) => ({ value: c.id, label: c.label }))}
              />
            </div>
          )}
          {canRun && <div className="ml-auto flex items-center gap-2 @max-[479px]:ml-0 @max-[479px]:w-full">
            <span aria-hidden="true" className="hidden items-center gap-0.5 text-[11.5px] text-muted-foreground @min-[480px]:inline-flex">
              <Kbd size="sm">⌘</Kbd>
              <Kbd size="sm">Enter</Kbd>
            </span>
            {/* One button that turns into Stop and back, so keyboard focus stays on it. */}
            <Button
              ref={runButton}
              size="sm"
              variant={running ? "secondary" : "primary"}
              icon={running ? <Square className="fill-current" /> : <Play className="fill-current" />}
              onClick={() => (running ? stop() : void start())}
              className="min-w-24 @max-[479px]:flex-1"
              aria-keyshortcuts={running ? undefined : "Meta+Enter Control+Enter"}
            >
              {running ? "Stop" : "Run"}
            </Button>
          </div>}
        </div>
      </div>

      {!canRun && <div className="pb-4" />}
      {canRun && <RunPanel
        run={run}
        priced={!!model}
        model={model?.name ?? ""}
        copied={copied}
        onCopy={async () => {
          if (run.status === "idle") return;
          await writeClipboard(run.text);
          setCopied(true);
          setStatus("Reply copied.");
          clearTimeout(copyTimer.current);
          copyTimer.current = setTimeout(() => setCopied(false), 1500);
        }}
        onRetry={() => {
          void start();
          // Retry goes away with the error: keep focus on the Run / Stop button.
          requestAnimationFrame(() => runButton.current?.focus({ preventScroll: true }));
        }}
      />}
      {lastPromotion && !versionsOpen && (
        <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-2 text-[12.5px] @min-[480px]:px-5 animate-[su-prompt-studio-in_160ms_ease-out] motion-reduce:animate-none">
          <span className="flex min-w-0 items-center gap-1.5">
            <Check aria-hidden="true" className="size-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <span className="truncate">{`${versions.find((v) => v.id === lastPromotion.to)?.label} is in production`}</span>
          </span>
          <Button size="xs" variant="ghost" icon={<Undo2 />} onClick={undoPromotion}>
            Undo
          </Button>
        </div>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
    </div>
  );
}

function VersionList({ versions, openId, production, now, onOpen }: { versions: StudioVersion[]; openId?: string; production: string | null; now?: number; onOpen: (v: StudioVersion) => void }) {
  const list = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);
  // The Production badge slides to whichever row now holds production.
  useLayoutEffect(() => {
    const row = production ? list.current?.querySelector<HTMLElement>(`[data-su-version="${production}"]`) : null;
    const m = marker.current;
    if (!m) return;
    if (!row) {
      m.style.opacity = "0";
      return;
    }
    m.style.transition = placed.current && !prefersReducedMotion() ? "translate var(--su-dur-glide, 410ms) var(--su-ease-glide, cubic-bezier(.2,.8,.2,1)), opacity 150ms" : "none";
    m.style.translate = `0 ${row.offsetTop + 8}px`;
    m.style.opacity = "1";
    placed.current = true;
  }, [production]);
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
    const rows = [...(list.current?.querySelectorAll<HTMLElement>("[role=radio]") ?? [])];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const to = e.key === "Home" ? 0 : e.key === "End" ? rows.length - 1 : (at + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length;
    e.preventDefault();
    rows[to]?.focus();
  };
  return (
    <div ref={list} role="radiogroup" aria-label="Open a version" onKeyDown={onKey} className="relative max-h-72 overflow-y-auto">
      <span ref={marker} aria-hidden="true" style={{ opacity: 0 }} className="pointer-events-none absolute right-9 top-0 z-10 rounded-full bg-emerald-500/12 px-1.5 text-[10.5px] font-medium leading-4 text-emerald-700 dark:text-emerald-400">
        Production
      </span>
      {versions.map((v) => {
        const checked = v.id === openId;
        return (
          <div
            key={v.id}
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            data-su-version={v.id}
            onClick={() => onOpen(v)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpen(v);
              }
            }}
            className={cn("flex cursor-default items-start gap-2.5 rounded-[8px] px-2 py-2 outline-none hover:bg-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", checked && "bg-muted/60")}
          >
            <Avatar label={v.author.name} src={v.author.avatar} size="xs" shape="circle" decorative className="mt-0.5" />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-1.5 pr-[76px] text-[13px] leading-5">
                <span className="font-semibold">{v.label}</span>
                <span className="truncate">{v.message}</span>
              </span>
              <span className="block truncate text-[11.5px] leading-4 text-muted-foreground">{`${v.author.name} \u00b7 ${relativeDay(v.createdAt, now)}`}</span>
              {v.id === production && <span className="sr-only">, in production</span>}
            </span>
            <Check aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", !checked && "invisible")} />
          </div>
        );
      })}
    </div>
  );
}

function ModelList({ models, value, onChange }: { models: StudioModel[]; value?: string; onChange: (m: StudioModel) => void }) {
  const list = useRef<HTMLDivElement>(null);
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const rows = [...(list.current?.querySelectorAll<HTMLElement>("[role=radio]") ?? [])];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const to = (at + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length;
    e.preventDefault();
    rows[to]?.focus();
    const m = models[to];
    if (m) onChange(m);
  };
  return (
    <div ref={list} role="radiogroup" aria-label="Model" onKeyDown={onKey}>
      {models.map((m) => {
        const checked = m.id === value;
        return (
          <div
            key={m.id}
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(m)}
            onKeyDown={(e) => {
              if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                onChange(m);
              }
            }}
            className="flex cursor-default items-center gap-2.5 rounded-[8px] px-2 py-1.5 outline-none hover:bg-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium leading-5">{m.name}</span>
              <span className="block text-[11.5px] leading-4 text-muted-foreground tabular-nums">{`$${m.input.toFixed(2)} in \u00b7 $${m.output.toFixed(2)} out per 1M tokens`}</span>
            </span>
            {m.mark}
            <Check aria-hidden="true" className={cn("size-4 shrink-0", !checked && "invisible")} />
          </div>
        );
      })}
    </div>
  );
}

function CompareView({ before, after, label }: { before: string; after: string; label: string }) {
  const parts = useMemo(() => wordDiff(before, after), [before, after]);
  const same = parts.every((p) => p.kind === "same");
  return (
    <div className="min-h-[7.5rem] whitespace-pre-wrap rounded-[9px] bg-muted/40 px-3.5 py-3 text-[14px] leading-relaxed shadow-[0_0_0_1px_var(--border)] animate-[su-prompt-studio-in_160ms_ease-out] motion-reduce:animate-none">
      <p className="mb-2 text-[11.5px] font-medium text-muted-foreground">{same ? `Same as ${label} in production` : `Changes from ${label} in production`}</p>
      {parts.map((p, k) =>
        p.kind === "same" ? (
          <span key={k}>{p.text}</span>
        ) : p.kind === "del" ? (
          <del key={k} className="rounded-[3px] bg-red-500/10 text-red-800 decoration-red-700/60 dark:text-red-300">
            <span className="sr-only">Removed: </span>
            <span aria-hidden="true">−</span>
            {p.text}
          </del>
        ) : (
          <ins key={k} className="rounded-[3px] bg-emerald-500/12 text-emerald-800 no-underline dark:text-emerald-300">
            <span className="sr-only">Added: </span>
            <span aria-hidden="true">+</span>
            {p.text}
          </ins>
        ),
      )}
    </div>
  );
}

function RunPanel({ priced, run, model, copied, onCopy, onRetry }: { priced: boolean; run: RunState; model: string; copied: boolean; onCopy: () => void; onRetry: () => void }) {
  // The panel keeps its height during a rerun until the new reply is longer, so it never collapses and regrows.
  const body = useRef<HTMLDivElement>(null);
  const hold = useRef(0);
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return;
    if (run.status === "thinking") el.style.minHeight = `${hold.current}px`;
    else if (run.status === "done" || run.status === "error" || run.status === "stopped") {
      el.style.minHeight = "";
      hold.current = el.offsetHeight;
    }
  }, [run.status]);
  if (run.status === "idle")
    return (
      <div className="mt-4 border-t border-border px-4 py-3 text-[12.5px] text-muted-foreground @min-[480px]:px-5">
        Replies show up here after a run.
      </div>
    );
  const label =
    run.status === "thinking" ? "Thinking" : run.status === "writing" ? "Writing" : run.status === "stopped" ? "Stopped" : run.status === "error" ? "Run failed" : run.simulated ? "Simulated reply" : "Reply";
  const live = run.status === "thinking" || run.status === "writing";
  return (
    <div className="mt-4 border-t border-border bg-muted/30 px-4 py-3 @min-[480px]:px-5 dark:bg-muted/20">
      <div className="flex items-center gap-2 text-[12px] font-medium">
        <span className="inline-flex size-3.5 items-center justify-center">
          {run.status === "error" ? (
            <CircleAlert aria-hidden="true" className="size-3.5 text-red-700 dark:text-red-400" />
          ) : run.status === "done" ? (
            <Check aria-hidden="true" strokeWidth={2.5} className="size-3.5 text-emerald-700 dark:text-emerald-400" />
          ) : run.status === "stopped" ? (
            <Square aria-hidden="true" className="size-3 fill-current text-muted-foreground" />
          ) : (
            <span aria-hidden="true" className="size-2 rounded-full bg-primary animate-pulse motion-reduce:animate-none" />
          )}
        </span>
        <SwapText value={label} className={cn(live && "text-muted-foreground")}>
          {label}
        </SwapText>
        <span className="truncate font-normal text-muted-foreground">{model && `\u00b7 ${model}`}</span>
      </div>
      <div ref={body} className="mt-2 text-[13.5px] leading-relaxed">
        {run.status === "error" ? (
          <div role="alert" className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 text-muted-foreground">{run.error}</p>
            <Button size="xs" variant="secondary" icon={<RotateCcw />} onClick={onRetry}>
              Retry
            </Button>
          </div>
        ) : run.status === "thinking" ? (
          <p className="text-muted-foreground">…</p>
        ) : (
          <p>
            {run.chunks.map((c, k) => (
              <span key={k} className="animate-[su-prompt-studio-in_150ms_ease-out] motion-reduce:animate-none">
                {c}
              </span>
            ))}
          </p>
        )}
      </div>
      <div className="mt-2 flex h-7 items-center gap-3 text-[11.5px] text-muted-foreground tabular-nums">
        <span>{`${(run.ms / 1000).toFixed(1)}s`}</span>
        <span>{`${run.tokensIn.toLocaleString("en-US")} in \u00b7 ${run.tokensOut.toLocaleString("en-US")} out`}</span>
        {priced && <span>{formatCost(run.cost)}</span>}
        {(run.status === "done" || run.status === "stopped") && run.text && (
          <Button size="xs" variant="ghost" icon={copied ? <Check /> : <Copy />} onClick={onCopy} className="ml-auto min-w-20 justify-start">
            {copied ? "Copied" : "Copy"}
          </Button>
        )}
      </div>
    </div>
  );
}

export default PromptStudio;
