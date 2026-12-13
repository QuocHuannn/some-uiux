"use client";
/** @registry name="template-llm-playground" type="block" title="LLM Playground" description="A prompt playground: chat, complete, insert and edit modes, a model picker, temperature, maximum length and top P, presets you save, share and delete, the request as code in a sheet, and the answer streamed in with Stop and a history of runs." */

/**
 * Adapted from shadcn-ui/ui (MIT, © 2023 shadcn) apps/v4/app/(app)/examples/playground @4057453.
 *
 * LlmPlaygroundTemplate: a header with the preset picker, Save, View code, Share and more; the prompt for the current
 * mode with a Submit bar; and a settings column (a sheet below 1024px). The answer streams in from onGenerate (a
 * stand-in by default), stops at Stop, Escape or the maximum length, and every run goes into History. Cmd or
 * Ctrl+Enter submits. Under reduced motion the answer appears whole when it is done.
 */
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronDown, History, SlidersHorizontal, Square, Ellipsis, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { Menu, type MenuItem, type MenuSection } from "@/components/ui/some-uiux/menu";
import { Popover } from "@/components/ui/some-uiux/popover";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { ToastProvider, useToast } from "@/components/ui/some-uiux/toast";
import type { ModelOption } from "@/components/ui/some-uiux/model-picker/model-picker";
import {
  INSERT,
  MODELS,
  PRESETS,
  blankState,
  blocker,
  chunks,
  cloneState,
  demoGenerate,
  promptTokens,
  ruleBreaks,
  sameState,
  shareUrl,
  type GenerateRequest,
  type PlaygroundState,
  type Preset,
} from "./llm-playground-data";
import { Caret, CodeSheet, ConfirmDeleteDialog, FilterDialog, HistorySheet, MessageEditor, OutputPanel, SavePresetDialog, SettingsPanel, ShareBox, type HistoryRun } from "./llm-playground-parts";

export * from "./llm-playground-data";

export interface LlmPlaygroundTemplateProps {
  models?: ModelOption[];
  presets?: Preset[];
  /** The preset loaded first. null starts empty. Default the first preset. */
  defaultPreset?: string | null;
  /**
   * Your model call. Return text chunks as they arrive (an async iterable) or the whole answer. Stop the request when
   * the signal aborts. Default: a stand-in that streams a canned answer.
   */
  onGenerate?: (req: GenerateRequest & { presetId: string | null }) => AsyncIterable<string> | Promise<string>;
  /** For an app shown inside another page: no main landmark of its own. */
  embedded?: boolean;
  labelPrefix?: string;
  className?: string;
}

type Status = { kind: "idle" } | { kind: "waiting" } | { kind: "streaming" } | { kind: "done"; tokens: number; ms: number; cut: boolean } | { kind: "stopped"; tokens: number } | { kind: "error"; message: string };

const WIDE = "(min-width: 1024px)";
const ROOMY = "(min-width: 768px)";
const subscribeMedia = (cb: () => void) => {
  const mqs = [matchMedia(WIDE), matchMedia(ROOMY)];
  mqs.forEach((mq) => mq.addEventListener("change", cb));
  return () => mqs.forEach((mq) => mq.removeEventListener("change", cb));
};

export function LlmPlaygroundTemplate(props: LlmPlaygroundTemplateProps) {
  return (
    <ToastProvider>
      <Playground {...props} />
    </ToastProvider>
  );
}

function Playground({ models = MODELS, presets: initialPresets = PRESETS, defaultPreset, onGenerate = demoGenerate, embedded, labelPrefix, className }: LlmPlaygroundTemplateProps) {
  const toast = useToast();
  const wide = useSyncExternalStore(subscribeMedia, () => matchMedia(WIDE).matches, () => true);
  const roomy = useSyncExternalStore(subscribeMedia, () => matchMedia(ROOMY).matches, () => true);
  const firstId = defaultPreset === undefined ? (initialPresets[0]?.id ?? null) : defaultPreset;

  const [presets, setPresets] = useState(initialPresets);
  const [presetId, setPresetId] = useState<string | null>(firstId);
  const [state, setState] = useState<PlaygroundState>(() => {
    const p = initialPresets.find((x) => x.id === firstId);
    return p ? cloneState(p.state) : blankState();
  });
  const [output, setOutput] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [runs, setRuns] = useState<HistoryRun[]>([]);
  const [panel, setPanel] = useState<null | "settings" | "code" | "history" | "save" | "filter" | "delete" | "share">(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [warn, setWarn] = useState(true);
  const [saveKey, setSaveKey] = useState(0);
  const abort = useRef<AbortController | null>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);

  const preset = presets.find((p) => p.id === presetId) ?? null;
  const edited = preset ? !sameState(preset.state, state) : false;
  const reason = blocker(state, models);
  const busy = status.kind === "waiting" || status.kind === "streaming";
  const named = (n: string) => (labelPrefix ? `${labelPrefix} ${n}` : n);
  const tokens = useMemo(() => promptTokens(state), [state]);

  useEffect(() => () => abort.current?.abort(), []);

  const change = (patch: Partial<PlaygroundState>) => {
    setState((s) => ({ ...s, ...patch }));
    // A new mode starts without the previous mode's answer.
    if (patch.mode) {
      setOutput("");
      setStatus({ kind: "idle" });
    }
  };

  const load = (p: Preset | null) => {
    abort.current?.abort();
    setPresetId(p?.id ?? null);
    setState(p ? cloneState(p.state) : blankState());
    setOutput("");
    setStatus({ kind: "idle" });
  };

  const run = async () => {
    if (busy || reason) return;
    const ctrl = new AbortController();
    abort.current = ctrl;
    const snapshot = cloneState(state);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const started = performance.now();
    let text = "";
    let count = 0;
    let cut = false;
    setOutput("");
    setStatus({ kind: "waiting" });
    const finish = (final: Status) => {
      setOutput(text);
      setStatus(final);
      if (snapshot.mode === "chat" && text) setState((s) => ({ ...s, messages: [...s.messages, { id: `a${Date.now()}`, role: "assistant", content: text.trim() }] }));
      if (text) setRuns((r) => [{ id: `r${Date.now()}`, at: Date.now(), state: snapshot, output: text, tokens: count, presetName: preset?.name ?? "Untitled" }, ...r].slice(0, 30));
    };
    try {
      const result = onGenerate({ ...snapshot, signal: ctrl.signal, presetId });
      const stream: AsyncIterable<string> = typeof (result as AsyncIterable<string>)[Symbol.asyncIterator] === "function" ? (result as AsyncIterable<string>) : (async function* () { yield* chunks(await (result as Promise<string>)); })();
      for await (const c of stream) {
        if (ctrl.signal.aborted) break;
        if (count >= snapshot.maxTokens) {
          cut = true;
          ctrl.abort();
          break;
        }
        text += c;
        count += 1;
        if (count === 1) setStatus({ kind: "streaming" });
        if (!reduced) setOutput(text);
      }
      if (abort.current !== ctrl) return;
      finish(ctrl.signal.aborted && !cut ? { kind: "stopped", tokens: count } : { kind: "done", tokens: count, ms: performance.now() - started, cut });
    } catch (e) {
      if (abort.current !== ctrl) return;
      if (ctrl.signal.aborted) finish({ kind: "stopped", tokens: count });
      else {
        setOutput(text);
        setStatus({ kind: "error", message: e instanceof Error && e.message ? e.message : "The model did not answer." });
      }
    } finally {
      if (abort.current === ctrl) abort.current = null;
    }
  };

  const stop = () => abort.current?.abort();

  const restore = (r: HistoryRun) => {
    abort.current?.abort();
    setState(cloneState(r.state));
    setOutput(r.state.mode === "chat" ? "" : r.output);
    setStatus({ kind: "done", tokens: r.tokens, ms: 0, cut: false });
    setPanel(null);
    toast({ title: "Run restored", description: `${r.presetName}, ${r.tokens} tokens.` });
  };

  const savePreset = ({ name, description, asNew }: { name: string; description: string; asNew: boolean }) => {
    if (!asNew && preset && !preset.builtIn) {
      setPresets((all) => all.map((p) => (p.id === preset.id ? { ...p, name, description, state: cloneState(state) } : p)));
      toast({ title: "Preset updated", description: name, tone: "success" });
    } else {
      const id = `preset-${Date.now()}`;
      setPresets((all) => [...all, { id, name, description, state: cloneState(state) }]);
      setPresetId(id);
      toast({ title: "Preset saved", description: name, tone: "success" });
    }
    setPanel(null);
  };

  const deletePreset = () => {
    if (!preset) return;
    setPresets((all) => all.filter((p) => p.id !== preset.id));
    setPresetId(null);
    setPanel(null);
    toast({ title: "Preset deleted", description: preset.name });
  };

  // Escape stops a run; Cmd or Ctrl+Enter submits from anywhere in the app.
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !(e.target as HTMLElement).closest("dialog")) {
      e.preventDefault();
      void run();
    } else if (e.key === "Escape" && busy && !(e.target as HTMLElement).closest("dialog, [role='menu'], [role='listbox']")) {
      e.preventDefault();
      stop();
    }
  };

  const insertMarker = () => {
    const el = promptRef.current;
    const at = el ? el.selectionStart : state.prompt.length;
    const end = el ? el.selectionEnd : at;
    change({ prompt: state.prompt.slice(0, at) + INSERT + state.prompt.slice(end) });
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(at, at + INSERT.length);
    });
  };

  /* ── Header pieces ── */

  const presetSections: MenuSection[] = [
    { id: "built-in", label: "Presets", items: presets.filter((p) => p.builtIn).map((p) => ({ id: p.id, label: p.name, description: p.description, kind: "radio", checked: p.id === presetId })) },
    ...(presets.some((p) => !p.builtIn) ? [{ id: "saved", label: "Saved by you", items: presets.filter((p) => !p.builtIn).map((p): MenuItem => ({ id: p.id, label: p.name, description: p.description, kind: "radio", checked: p.id === presetId })) }] : []),
    { id: "new", items: [{ id: "__blank", label: "Start empty", kind: "radio", checked: presetId === null }] },
  ];

  const moreItems: MenuItem[] = [
    // From 768px Save, View code and Share are buttons in the header.
    ...(roomy ? [] : [{ id: "save", label: "Save preset" }, { id: "code", label: "View code" }, { id: "share", label: "Share" }]),
    { id: "history", label: `History${runs.length ? ` (${runs.length})` : ""}` },
    { id: "filter", label: "Answer check" },
    { id: "delete", label: "Delete preset", danger: true, disabled: !preset || !!preset.builtIn, description: preset?.builtIn ? "Built-in presets stay; save a copy instead" : undefined },
  ];
  const onMore = (item: MenuItem) => {
    if (item.id === "save") {
      setSaveKey((k) => k + 1);
      setPanel("save");
    } else setPanel(item.id as typeof panel);
  };

  const statusLine: ReactNode =
    status.kind === "waiting" ? (
      "Waiting for the first token…"
    ) : status.kind === "streaming" ? (
      "Writing…"
    ) : status.kind === "done" ? (
      <>
        {status.tokens} tokens{status.ms ? ` · ${(status.ms / 1000).toFixed(1)} s` : ""}
        {status.cut && <span className="text-amber-700 dark:text-amber-300"> · stopped at the maximum length</span>}
      </>
    ) : status.kind === "stopped" ? (
      `Stopped after ${status.tokens} tokens`
    ) : status.kind === "error" ? (
      <span className="text-red-600 dark:text-red-400">{status.message}</span>
    ) : reason ? (
      reason
    ) : (
      `About ${tokens.toLocaleString("en-US")} prompt tokens`
    );

  const answer = (
    <>
      {output}
      {busy && <Caret />}
    </>
  );
  const hasAnswer = busy || output.length > 0;
  const breaks = warn && status.kind === "done" && state.mode === "chat" ? ruleBreaks(state.system, output) : [];

  /* ── Editor per mode ── */

  let editor: ReactNode;
  if (state.mode === "chat") {
    editor = (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="su-pg-system" className="text-[12.5px] font-medium text-foreground/80">
            System
          </label>
          <Textarea id="su-pg-system" autosize minRows={3} maxRows={10} value={state.system} readOnly={busy} onChange={(e) => change({ system: e.target.value })} placeholder="How the assistant should behave: role, tone, rules, format." className="text-[14px] leading-[22px]" />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-[12.5px] font-medium text-foreground/80">Conversation</span>
          <MessageEditor
            messages={state.messages}
            onChange={(messages) => change({ messages })}
            disabled={busy}
            streaming={
              busy ? (
                <li aria-live="off" className="rounded-xl border border-dashed bg-muted/30 px-3 py-2.5" aria-busy="true">
                  <span className="mb-1 block text-[11.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">Assistant</span>
                  <p className="whitespace-pre-wrap break-words text-[14px] leading-[22px]">{answer}</p>
                </li>
              ) : null
            }
          />
        </div>
      </div>
    );
  } else if (state.mode === "complete") {
    editor = (
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="su-pg-prompt" className="text-[12.5px] font-medium text-foreground/80">
            Text to continue
          </label>
          <Textarea id="su-pg-prompt" ref={promptRef} autosize minRows={8} maxRows={22} value={state.prompt} readOnly={busy} onChange={(e) => change({ prompt: e.target.value })} placeholder="Start a paragraph and the model carries on from where you stop." className="text-[14px] leading-[22px]" />
        </div>
        {hasAnswer && (
          <OutputPanel
            title="Completion"
            busy={busy}
            actions={
              !busy && (
                <>
                  <Button variant="ghost" size="xs" onClick={() => (setOutput(""), setStatus({ kind: "idle" }))}>
                    Discard
                  </Button>
                  <Button variant="secondary" size="xs" onClick={() => (change({ prompt: state.prompt + output }), setOutput(""), setStatus({ kind: "idle" }))}>
                    Add to text
                  </Button>
                </>
              )
            }
          >
            <span className="text-muted-foreground">{state.prompt.length > 140 ? `…${state.prompt.slice(-140)}` : state.prompt}</span>
            <mark className="rounded-[3px] bg-[color-mix(in_srgb,var(--su-accent,var(--color-sky-500))_16%,transparent)] text-foreground">{output}</mark>
            {busy && <Caret />}
          </OutputPanel>
        )}
      </div>
    );
  } else if (state.mode === "insert") {
    const [before = "", after = ""] = state.prompt.split(INSERT);
    editor = (
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="su-pg-prompt" className="text-[12.5px] font-medium text-foreground/80">
              Text with a gap
            </label>
            <Button variant="ghost" size="xs" onClick={insertMarker} disabled={busy}>
              Add {INSERT} at the cursor
            </Button>
          </div>
          <Textarea id="su-pg-prompt" ref={promptRef} autosize minRows={7} maxRows={20} value={state.prompt} readOnly={busy} onChange={(e) => change({ prompt: e.target.value })} placeholder={`Write around the gap and put ${INSERT} where the model should write.`} className="font-mono text-[13px] leading-[22px]" />
        </div>
        <OutputPanel
          title="Result"
          busy={busy}
          empty={`Submit to fill ${INSERT}.`}
          actions={
            hasAnswer &&
            !busy && (
              <Button variant="secondary" size="xs" onClick={() => (change({ prompt: before + output.trim() + after }), setOutput(""), setStatus({ kind: "idle" }))}>
                Apply
              </Button>
            )
          }
        >
          {hasAnswer ? (
            <>
              <span className="text-muted-foreground">{before}</span>
              <mark className="rounded-[3px] bg-[color-mix(in_srgb,var(--su-accent,var(--color-sky-500))_16%,transparent)] text-foreground">{output}</mark>
              {busy && <Caret />}
              <span className="text-muted-foreground">{after}</span>
            </>
          ) : undefined}
        </OutputPanel>
      </div>
    );
  } else {
    editor = (
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="su-pg-prompt" className="text-[12.5px] font-medium text-foreground/80">
              Input
            </label>
            <Textarea id="su-pg-prompt" ref={promptRef} autosize minRows={7} maxRows={18} value={state.prompt} readOnly={busy} onChange={(e) => change({ prompt: e.target.value })} placeholder="The text to rewrite." className="text-[14px] leading-[22px]" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="su-pg-instruction" className="text-[12.5px] font-medium text-foreground/80">
              Instruction
            </label>
            <Textarea id="su-pg-instruction" autosize minRows={2} maxRows={6} value={state.instruction} readOnly={busy} onChange={(e) => change({ instruction: e.target.value })} placeholder="Fix the grammar." className="text-[14px] leading-[22px]" />
          </div>
        </div>
        <OutputPanel
          title="Output"
          busy={busy}
          empty="The rewrite shows here."
          actions={
            hasAnswer &&
            !busy && (
              <Button variant="secondary" size="xs" onClick={() => (change({ prompt: output.trim() }), setOutput(""), setStatus({ kind: "idle" }))}>
                Use as input
              </Button>
            )
          }
        >
          {hasAnswer ? answer : undefined}
        </OutputPanel>
      </div>
    );
  }

  const settings = <SettingsPanel state={state} models={models} onChange={change} edited={edited} onReset={preset ? () => setState(cloneState(preset.state)) : undefined} />;
  const Root = embedded ? "div" : "main";

  return (
    <Root onKeyDown={onKey} aria-label={embedded ? named("Playground") : undefined} className={cn("flex h-full min-h-0 w-full flex-col bg-background text-foreground", className)}>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3 sm:px-4">
        <h1 className="hidden shrink-0 text-[16px] font-semibold tracking-[-0.01em] sm:block">Playground</h1>
        <span aria-hidden="true" className="mx-1 hidden h-4 w-px bg-border sm:block" />
        <Menu
          aria-label="Presets"
          role="listbox"
          items={presetSections}
          width={300}
          onSelect={(item) => load(item.id === "__blank" ? null : (presets.find((p) => p.id === item.id) ?? null))}
          trigger={
            <button
              type="button"
              aria-label={`Preset: ${preset?.name ?? "Untitled"}${edited ? ", edited" : ""}`}
              className="flex h-8 min-w-0 max-w-[280px] items-center gap-2 rounded-[9px] px-2 text-[13.5px] font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <span className="truncate">{preset?.name ?? "Untitled"}</span>
              {edited && (
                <span className="shrink-0 rounded-md bg-muted px-1.5 text-[11.5px] font-normal text-muted-foreground" title="Changed since the preset was loaded">
                  Edited
                </span>
              )}
              <ChevronDown aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
            </button>
          }
        />
        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <div className="hidden items-center gap-1.5 md:flex">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSaveKey((k) => k + 1);
                setPanel("save");
              }}
            >
              Save
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setPanel("code")}>
              View code
            </Button>
            <Popover
              open={shareOpen}
              onOpenChange={setShareOpen}
              align="end"
              aria-label="Share preset"
              className="w-[min(420px,calc(100vw-24px))] p-3"
              trigger={
                <Button variant="secondary" size="sm">
                  Share
                </Button>
              }
            >
              <ShareBox url={shareUrl(presetId, state)} />
            </Popover>
          </div>
          {!wide && (
            <Button variant="secondary" size="sm" icon={<SlidersHorizontal />} onClick={() => setPanel("settings")} aria-label="Settings" className="md:w-auto md:px-3">
              <span className="hidden md:inline">Settings</span>
            </Button>
          )}
          <Menu aria-label="More actions" align="end" items={moreItems} onSelect={onMore} trigger={<Button variant="secondary" size="sm" aria-label="More actions" icon={<Ellipsis />} />} />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <section aria-label="Prompt" className="flex min-w-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
            <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 p-4 sm:p-5">
              {breaks.map((b) => (
                <p key={b.rule} role="note" className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/8 px-3 py-2 text-[12.5px] leading-[18px] text-amber-800 dark:text-amber-200">
                  <AlertTriangle aria-hidden="true" className="mt-px size-3.5 shrink-0" />
                  <span>
                    The answer mentions &ldquo;{b.word}&rdquo; and the system prompt says &ldquo;{b.rule}&rdquo;. Check the wording before you use it.
                  </span>
                </p>
              ))}
              {status.kind === "error" && (
                <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/5 py-2 pl-3 pr-2 text-[13px] text-red-700 dark:text-red-300">
                  <span>{status.message}</span>
                  <Button variant="secondary" size="sm" onClick={() => void run()}>
                    Try again
                  </Button>
                </div>
              )}
              {editor}
            </div>
          </div>
          <div className="flex min-h-14 shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-t px-3 py-2.5 sm:px-4">
            {busy ? (
              <Button variant="secondary" icon={<Square className="fill-current" />} onClick={stop}>
                Stop
                <Kbd size="sm" className="ml-1 hidden sm:inline-flex">
                  Esc
                </Kbd>
              </Button>
            ) : (
              <Button variant="primary" onClick={() => void run()} disabled={!!reason}>
                Submit
                <span className="ml-1 hidden gap-0.5 opacity-70 sm:inline-flex" aria-hidden="true">
                  <Kbd size="sm" tone="inverse">
                    ⌘
                  </Kbd>
                  <Kbd size="sm" tone="inverse">
                    ↵
                  </Kbd>
                </span>
              </Button>
            )}
            <Button variant="ghost" icon={<History />} aria-label={`History${runs.length ? `, ${runs.length} runs` : ""}`} onClick={() => setPanel("history")} />
            <p aria-live="polite" className={cn("ml-auto min-w-0 truncate text-right text-[12.5px] tabular-nums text-muted-foreground", reason && status.kind === "idle" && "text-amber-700 dark:text-amber-300")}>
              {statusLine}
            </p>
          </div>
        </section>
        {wide && (
          <aside aria-label={named("Settings")} className="w-[300px] shrink-0 overflow-y-auto border-l p-4 [scrollbar-width:thin]">
            {settings}
          </aside>
        )}
      </div>

      {!wide && (
        <Sheet open={panel === "settings"} onOpenChange={(o) => setPanel(o ? "settings" : null)} title="Settings" size="md">
          {settings}
        </Sheet>
      )}
      <CodeSheet open={panel === "code"} onOpenChange={(o) => setPanel(o ? "code" : null)} state={state} />
      <HistorySheet open={panel === "history"} onOpenChange={(o) => setPanel(o ? "history" : null)} runs={runs} models={models} onRestore={restore} />
      <SavePresetDialog
        key={saveKey}
        open={panel === "save"}
        onOpenChange={(o) => setPanel(o ? "save" : null)}
        initialName={preset ? (preset.builtIn ? `${preset.name} (copy)` : preset.name) : ""}
        initialDescription={preset?.description ?? ""}
        canUpdate={!!preset && !preset.builtIn}
        onSave={savePreset}
      />
      <FilterDialog open={panel === "filter"} onOpenChange={(o) => setPanel(o ? "filter" : null)} warn={warn} onWarn={setWarn} />
      {!roomy && (
        <Dialog open={panel === "share"} onOpenChange={(o) => setPanel(o ? "share" : null)} title="Share preset" sheet bodyClassName="px-4 pb-5 pt-1">
          <ShareBox url={shareUrl(presetId, state)} bare />
        </Dialog>
      )}
      <ConfirmDeleteDialog open={panel === "delete"} onOpenChange={(o) => setPanel(o ? "delete" : null)} name={preset?.name ?? ""} onConfirm={deletePreset} />
    </Root>
  );
}

export default LlmPlaygroundTemplate;
