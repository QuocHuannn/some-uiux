"use client";
/** @registry name="ai-setup-wizard" type="block" title="AI Setup Wizard" description="A three-step card for switching on an AI assistant: connect knowledge sources and watch each sync, choose a model, tone and guardrails, try a question and watch the reply arrive with numbered sources, then go live with a drawn confirmation. Draft and Live status, per-row retry, cancel and remove, and a sample that plays itself until touched." */

/*
 * AI Setup Wizard. The steps share one grid cell inside a clipped viewport, so the card is always as tall as its
 * tallest step; the current step sits in place and the others wait 32px to either side, faded and inert, and slide
 * in on the glide curve. Each source row owns an AbortController and a single action button whose label follows the
 * row (Connect, Cancel, Remove, Retry), so keyboard focus never falls out of a row. The footer's primary button is
 * one element across every step for the same reason, and Back keeps its place when hidden. Test answers arrive whole
 * and are revealed in 3 to 6 word chunks every 34ms; citations fade in afterwards. The sample plays the full flow on
 * a clock that stops off screen and in hidden tabs, and ends for good at the first press or key inside the card.
 */

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { ArrowUp, Check, CircleAlert, CircleCheck, CircleDashed, Lock, Square } from "lucide-react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import {
  SAMPLE_GUARDRAILS,
  SAMPLE_MODELS,
  SAMPLE_QUESTIONS,
  SAMPLE_SOURCES,
  SAMPLE_TONES,
  chunkWords,
  formatCount,
  sampleAnswer,
  splitCitations,
  type WizardAnswer,
  type WizardConfig,
  type WizardGuardrail,
  type WizardModel,
  type WizardOption,
  type WizardSource,
} from "./ai-setup-wizard-data";

export type { WizardAnswer, WizardConfig, WizardGuardrail, WizardModel, WizardOption, WizardSource } from "./ai-setup-wizard-data";

export interface AiSetupWizardProps {
  /** The feature being switched on. */
  featureName?: string;
  /** One muted line under the title. */
  audience?: string;
  /** 24px mark before the title. null hides it. */
  logo?: ReactNode;
  sources?: WizardSource[];
  /** Three model cards. */
  models?: WizardModel[];
  tones?: WizardOption[];
  /** Up to three switches. */
  guardrails?: WizardGuardrail[];
  /** Up to three questions offered before the first test. */
  suggestions?: string[];
  defaultModelId?: string;
  defaultTone?: string;
  /** Connects and syncs one source. Call report(0..1) as it goes; reject to show the message with Retry. Simulated when omitted. */
  onConnect?: (source: WizardSource, sync: { report: (progress: number) => void; signal: AbortSignal }) => Promise<void>;
  /** Answers a test question with the unsaved config. The signal aborts on Stop. Without it only the sample can be tried; yours shows its setup there instead. */
  onAsk?: (question: string, context: { config: WizardConfig; signal: AbortSignal }) => Promise<WizardAnswer>;
  /** Turns the feature on. Reject to show the message with Try again. Simulated when omitted. */
  onGoLive?: (config: WizardConfig, context: { signal: AbortSignal }) => Promise<void>;
  /** 0, 1 and 2 for the steps, 3 for the live confirmation. */
  onStepChange?: (step: number) => void;
  /** Called when a sync finishes or is removed, or a setting changes. */
  onConfigChange?: (config: WizardConfig) => void;
  /** Plays the whole flow and loops while on screen, until the first press or key inside. Default true for the sample when no handler is passed; off with reduced motion. */
  autoPlay?: boolean;
  className?: string;
}

type SourceState = { kind: "idle" } | { kind: "connecting" } | { kind: "syncing"; progress: number } | { kind: "synced" } | { kind: "error"; message: string };

interface Test {
  id: number;
  question: string;
  phase: "asking" | "writing" | "done" | "stopped" | "error";
  chunks: string[];
  shown: number;
  citations: WizardAnswer["citations"];
  ms?: number;
  error?: string;
}

const STEPS = [
  { label: "Add knowledge", short: "Knowledge" },
  { label: "Shape answers", short: "Answers" },
  { label: "Try a question", short: "Try" },
];

/** A wait that rejects as soon as `signal` aborts. */
function wait(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const timer = setTimeout(resolve, ms);
  signal.addEventListener(
    "abort",
    () => {
      clearTimeout(timer);
      reject(signal.reason);
    },
    { once: true },
  );
  return promise;
}

/** Wall-clock milliseconds, read only from event handlers (kept outside the component for the purity lint). */
const clockNow = () => performance.now();

/** The demo sync: a short connect, then progress in uneven steps. */
async function simulateSync(source: WizardSource, report: (p: number) => void, signal: AbortSignal) {
  await wait(420, signal);
  const steps = 18 + (source.id.length % 5) * 3;
  for (let i = 0; i <= steps; i++) {
    report(i / steps);
    await wait(55 + ((i * 37) % 40), signal);
  }
}

type ScriptStep = { wait: number; run: string; until?: "synced" | "answered" | "live" };
const SCRIPT: ScriptStep[] = [
  { wait: 1000, run: "connect:0" },
  { wait: 450, run: "connect:1" },
  { wait: 450, run: "connect:3" },
  { wait: 700, until: "synced", run: "step:1" },
  { wait: 1000, run: "model:1" },
  { wait: 800, run: "tone:2" },
  { wait: 800, run: "guard:1" },
  { wait: 1000, run: "step:2" },
  { wait: 900, run: "ask:0" },
  { wait: 2400, until: "answered", run: "live" },
  { wait: 3400, until: "live", run: "reset" },
];

export function AiSetupWizard(props: AiSetupWizardProps) {
  // The sample company sets up its assistant when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { featureName: "Copperline Assist", audience: "Copperline help desk · 22 agents", sources: SAMPLE_SOURCES, models: SAMPLE_MODELS, tones: SAMPLE_TONES, guardrails: SAMPLE_GUARDRAILS, suggestions: SAMPLE_QUESTIONS });
  return <AiSetupWizardView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function AiSetupWizardView({ data, sample }: { data: AiSetupWizardProps; sample: boolean }) {
  const {
    featureName = "your assistant",
    audience,
    logo,
    sources = NONE,
    models = NONE,
    tones = NONE,
    guardrails = NONE,
    suggestions = NONE,
    defaultModelId,
    defaultTone,
    onConnect,
    onAsk,
    onGoLive,
    onStepChange,
    onConfigChange,
    autoPlay = sample && !onConnect && !onAsk && !onGoLive,
    className,
  } = data;
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const inView = useInView(root, "0px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();

  const initialGuards = () => Object.fromEntries(guardrails.slice(0, 3).map((g) => [g.id, !!g.defaultOn]));
  const [srcState, setSrcState] = useState<Record<string, SourceState>>({});
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  // Nothing picked yet means the first choice, also when the choices come after mount.
  const [pickedModel, setModelId] = useState(defaultModelId);
  const modelId = pickedModel ?? models[0]?.id ?? "";
  const questionRef = useRef<HTMLInputElement>(null);
  const [pickedTone, setTone] = useState(defaultTone);
  const tone = pickedTone ?? tones[0]?.value ?? "";
  const [flipped, setGuards] = useState<Record<string, boolean>>({});
  const guards = { ...initialGuards(), ...flipped };
  const [test, setTest] = useState<Test | null>(null);
  const [question, setQuestion] = useState("");
  const [isLive, setIsLive] = useState(false);
  const [going, setGoing] = useState<{ kind: "idle" } | { kind: "saving" } | { kind: "error"; message: string }>({ kind: "idle" });
  const [announce, setAnnounce] = useState("");
  // The self-playing sample stays silent; anything the reader does is announced.
  const quiet = useRef(false);
  const say = (message: string) => {
    if (!quiet.current) setAnnounce(message);
  };
  const [touched, setTouched] = useState(false);
  const ctls = useRef(new Map<string, AbortController>());
  const testCtl = useRef<AbortController | null>(null);
  const liveCtl = useRef<AbortController | null>(null);
  const nextTest = useRef(1);
  const primaryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const map = ctls.current;
    return () => {
      map.forEach((c) => c.abort());
      testCtl.current?.abort();
      liveCtl.current?.abort();
    };
  }, []);

  const stateOf = (id: string): SourceState => srcState[id] ?? { kind: "idle" };
  const synced = sources.filter((s) => stateOf(s.id).kind === "synced");
  const busy = sources.filter((s) => ["connecting", "syncing"].includes(stateOf(s.id).kind));
  // Only three cards render, so selection, keys and the summary work on those three.
  const shownModels = models.slice(0, 3);
  const model = shownModels.find((m) => m.id === modelId) ?? shownModels[0];
  const toneLabel = tones.find((t) => t.value === tone)?.label ?? tone;
  const shownGuards = guardrails.slice(0, 3);
  const guardsOn = shownGuards.filter((g) => guards[g.id]);
  const config: WizardConfig = { sources: synced.map((s) => s.id), modelId: model?.id ?? "", tone, guardrails: guards };
  const simulatedNote = (handler: unknown) => (handler ? "" : " Simulated.");

  // Report config changes after they land, never from inside a state updater.
  const configKey = JSON.stringify(config);
  const latest = useRef({ onConfigChange, config });
  useEffect(() => {
    latest.current = { onConfigChange, config };
  });
  const reportedKey = useRef(configKey);
  useEffect(() => {
    if (reportedKey.current === configKey) return;
    reportedKey.current = configKey;
    latest.current.onConfigChange?.(latest.current.config);
  }, [configKey]);

  const setRow = (id: string, s: SourceState) => setSrcState((prev) => ({ ...prev, [id]: s }));

  const connect = (source: WizardSource) => {
    ctls.current.get(source.id)?.abort();
    const ctl = new AbortController();
    ctls.current.set(source.id, ctl);
    setRow(source.id, { kind: "connecting" });
    say(`Connecting ${source.name}.`);
    const report = (p: number) => {
      if (!ctl.signal.aborted) setRow(source.id, { kind: "syncing", progress: Math.min(1, Math.max(0, p)) });
    };
    (onConnect ? onConnect(source, { report, signal: ctl.signal }) : simulateSync(source, report, ctl.signal)).then(
      () => {
        if (ctl.signal.aborted) return;
        ctls.current.delete(source.id);
        setRow(source.id, { kind: "synced" });
        say(`${source.name} synced, ${formatCount(source.total)} ${source.noun}.${simulatedNote(onConnect)}`);
      },
      (err: unknown) => {
        if (ctl.signal.aborted) return;
        ctls.current.delete(source.id);
        const message = err instanceof Error && err.message ? err.message : "The sync stopped.";
        setRow(source.id, { kind: "error", message });
        say(`${source.name} failed. ${message}`);
      },
    );
  };

  const rowAction = (source: WizardSource) => {
    const s = stateOf(source.id);
    if (s.kind === "idle" || s.kind === "error") connect(source);
    else if (s.kind === "connecting" || s.kind === "syncing") {
      ctls.current.get(source.id)?.abort();
      ctls.current.delete(source.id);
      setRow(source.id, { kind: "idle" });
      say(`Stopped syncing ${source.name}.`);
    } else {
      setRow(source.id, { kind: "idle" });
      say(`Removed ${source.name}.`);
    }
  };

  const go = (next: number) => {
    setStep(next);
    setReached((r) => Math.max(r, Math.min(next, 2)));
    onStepChange?.(next);
    say(next === 3 ? `${featureName} is on.` : `Step ${next + 1} of 3: ${STEPS[next]!.label}.`);
  };

  /* ── Test question ── */

  const ask = (q: string) => {
    const text = q.trim();
    if (!text) return;
    testCtl.current?.abort();
    const ctl = new AbortController();
    testCtl.current = ctl;
    const id = nextTest.current++;
    const started = clockNow();
    setQuestion("");
    setTest({ id, question: text, phase: "asking", chunks: [], shown: 0, citations: [] });
    say(`Asking ${model?.name ?? "the model"}.`);
    const call = onAsk ? onAsk(text, { config, signal: ctl.signal }) : wait(900, ctl.signal).then(() => sampleAnswer(text, config.sources, sources));
    call.then(
      (a) => {
        if (ctl.signal.aborted) return;
        const chunks = chunkWords(a.text);
        const ms = Math.round(clockNow() - started);
        setTest({ id, question: text, phase: "writing", chunks, shown: 0, citations: a.citations, ms });
      },
      (err: unknown) => {
        if (ctl.signal.aborted) return;
        const message = err instanceof Error && err.message ? err.message : "No answer came back.";
        setTest((t) => (t && t.id === id ? { ...t, phase: "error", error: message } : t));
        say(`The test failed. ${message}`);
      },
    );
  };

  const latest2 = useRef({ reduced, onAsk });
  useEffect(() => {
    latest2.current = { reduced, onAsk };
  });
  // Reveal the answer one chunk per 34ms; all at once with reduced motion.
  const writingId = test?.phase === "writing" ? test.id : 0;
  useEffect(() => {
    if (!writingId) return;
    const timer = setInterval(() => {
      setTest((t) => {
        if (!t || t.id !== writingId || t.phase !== "writing") return t;
        const shown = latest2.current.reduced ? t.chunks.length : t.shown + 1;
        return shown >= t.chunks.length ? { ...t, shown: t.chunks.length, phase: "done" } : { ...t, shown };
      });
    }, 34);
    return () => clearInterval(timer);
  }, [writingId]);
  const doneId = test?.phase === "done" ? test.id : 0;
  const doneCites = test?.phase === "done" ? test.citations.length : 0;
  useEffect(() => {
    if (!doneId) return;
    const n = doneCites;
    say(`Answer ready with ${n} ${n === 1 ? "citation" : "citations"}.${simulatedNote(latest2.current.onAsk)}`);
  }, [doneId, doneCites]);

  const stop = () => {
    testCtl.current?.abort();
    setTest((t) => (t ? { ...t, phase: "stopped" } : t));
    say("Stopped.");
  };
  const streaming = test?.phase === "asking" || test?.phase === "writing";

  /* ── Go live ── */

  const goLive = () => {
    if (going.kind === "saving") return;
    liveCtl.current?.abort();
    const ctl = new AbortController();
    liveCtl.current = ctl;
    setGoing({ kind: "saving" });
    say(isLive ? "Saving changes." : `Turning on ${featureName}.`);
    (onGoLive ? onGoLive(config, { signal: ctl.signal }) : wait(800, ctl.signal)).then(
      () => {
        if (ctl.signal.aborted) return;
        setGoing({ kind: "idle" });
        setIsLive(true);
        go(3);
        if (!onGoLive) say(`${featureName} is on. Simulated, nothing was changed.`);
      },
      (err: unknown) => {
        if (ctl.signal.aborted) return;
        const message = err instanceof Error && err.message ? err.message : "It could not be turned on.";
        setGoing({ kind: "error", message });
        say(`Couldn't turn it on. ${message}`);
      },
    );
  };

  const resetAll = () => {
    ctls.current.forEach((c) => c.abort());
    ctls.current.clear();
    testCtl.current?.abort();
    liveCtl.current?.abort();
    setSrcState({});
    setStep(0);
    setReached(0);
    setModelId(defaultModelId);
    setTone(defaultTone);
    setGuards({});
    setTest(null);
    setQuestion("");
    setIsLive(false);
    setGoing({ kind: "idle" });
  };

  const primary = () => {
    if (step === 0) {
      if (!synced.length) {
        say("Sync a source before moving on.");
        return;
      }
      go(1);
    } else if (step === 1) go(2);
    else if (step === 2) goLive();
    else go(0);
  };
  // Test answers come from onAsk, or from the script of the sample.
  const canTest = sample || !!onAsk;
  const blocked = step === 0 && !!data.sources && !synced.length;
  const primaryLabel = step === 3 ? "Edit setup" : step === 2 ? (going.kind === "error" ? "Try again" : isLive ? "Save changes" : "Turn on") : "Next";

  /* ── Sample autoplay ── */

  const playing = autoPlay && !touched && !reduced && inView && visible;
  useEffect(() => {
    quiet.current = playing;
  });
  const touch = () => {
    quiet.current = false;
    setTouched(true);
  };
  const script = useRef({ step: 0, elapsed: 0 });
  const flipGuard = (id: string) => setGuards((g) => ({ ...g, [id]: !guards[id] }));
  const pickModel = (id: string) => setModelId(id);
  const pickTone = (value: string) => setTone(value);
  const acts = useRef({ connect, go, goLive, ask, resetAll, pickModel, pickTone, flipGuard, sources, models, tones, shownGuards, suggestions, synced: false, answered: false, live: false });
  useEffect(() => {
    acts.current = { connect, go, goLive, ask, resetAll, pickModel, pickTone, flipGuard, sources, models, tones, shownGuards, suggestions, synced: busy.length === 0 && synced.length > 0, answered: test?.phase === "done", live: step === 3 };
  });
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const s = script.current;
      const a = acts.current;
      const cur = SCRIPT[s.step]!;
      // A step that waits on a condition starts its clock once the condition holds.
      if (!cur.until || a[cur.until]) s.elapsed += dt;
      if (s.elapsed >= cur.wait) {
        const [verb, arg] = cur.run.split(":");
        const i = Number(arg);
        if (verb === "connect" && a.sources[i]) a.connect(a.sources[i]);
        if (verb === "step") a.go(i);
        if (verb === "live") a.goLive();
        if (verb === "model" && a.models[i]) a.pickModel(a.models[i].id);
        if (verb === "tone" && a.tones[i]) a.pickTone(a.tones[i].value);
        if (verb === "guard" && a.shownGuards[i]) a.flipGuard(a.shownGuards[i].id);
        if (verb === "ask" && a.suggestions[i]) a.ask(a.suggestions[i]);
        if (verb === "reset") a.resetAll();
        s.step = (s.step + 1) % SCRIPT.length;
        s.elapsed = 0;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  /* ── Model cards (radio group) ── */

  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const onCardKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = shownModels.length;
    const map: Record<string, number> = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 };
    const target = map[e.key];
    if (target === undefined) return;
    e.preventDefault();
    const j = (target + n) % n;
    setModelId(shownModels[j]!.id);
    cards.current[j]?.focus();
  };

  const submitTest = (e: FormEvent) => {
    e.preventDefault();
    // A new question replaces the one streaming; an empty field means Stop.
    if (question.trim()) ask(question);
    else if (streaming) stop();
  };

  /* ── Footer meta ── */

  const footerMeta: { key: string; node: ReactNode; tone?: "error" } =
    going.kind === "error" && step === 2
      ? { key: "go-error", node: going.message, tone: "error" }
      : step === 0
        ? busy.length
          ? { key: `sync-${busy.length}`, node: `Syncing ${busy.length} ${busy.length === 1 ? "source" : "sources"}` }
          : synced.length
            ? { key: `ready-${synced.length}`, node: `${synced.length} of ${sources.length} sources ready` }
            : { key: "none", node: data.sources ? "Answers need at least one source" : "No sources to connect" }
        : step === 1
          ? { key: `cfg-${modelId}-${tone}-${guardsOn.length}`, node: [[model?.name, toneLabel && `${model ? "in a" : "A"} ${toneLabel.toLowerCase()} tone`].filter(Boolean).join(" "), shownGuards.length > 0 && `${guardsOn.length} of ${shownGuards.length} rules on`].filter(Boolean).join(", ") }
          : step === 2
            ? test?.phase === "done" && test.ms !== undefined
              ? { key: `ms-${test.id}`, node: `${model?.name ?? "It"} replied in ${(test.ms / 1000).toFixed(1)}s` }
              : { key: "try", node: canTest ? "Try a question before turning it on" : "Check the setup, then turn it on" }
            : { key: "live", node: "On for the whole team" };

  const recap = (className: string) => (
    <dl className={cn("grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-[10px] p-3 text-left text-[12.5px] shadow-[inset_0_0_0_1px_var(--border)]", className)}>
      <dt className="text-muted-foreground">Knowledge</dt>
      <dd className="truncate">{synced.length ? synced.map((s) => s.name).join(", ") : "None"}</dd>
      {model && <dt className="text-muted-foreground">Model</dt>}
      {model && <dd className="truncate">{model.name}</dd>}
      {toneLabel && <dt className="text-muted-foreground">Tone</dt>}
      {toneLabel && <dd className="truncate">{toneLabel}</dd>}
      <dt className="text-muted-foreground">Rules</dt>
      <dd>{guardsOn.length ? guardsOn.map((g) => g.label).join("; ") : "None"}</dd>
    </dl>
  );

  return (
    <section
      ref={root}
      aria-labelledby={`${uid}-title`}
      onPointerDownCapture={() => touch()}
      onKeyDownCapture={() => touch()}
      onFocusCapture={() => touch()}
      onKeyDown={(e) => {
        if (e.key === "Escape" && streaming) {
          e.preventDefault();
          stop();
        }
      }}
      className={cn("@container w-full max-w-[600px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      <header className="flex items-start gap-3 px-4 pt-4 @min-[480px]:px-6 @min-[480px]:pt-5">
        {logo !== null && (logo || sample) && (
          <span aria-hidden="true" className="mt-0.5 flex size-6 shrink-0 items-center justify-center text-foreground [&_svg]:size-6">
            {logo ?? <CopperlineMark />}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 id={`${uid}-title`} className="truncate text-[15px] font-semibold leading-6">
            Turn on {featureName}
          </h3>
          {audience && <p className="truncate text-[12.5px] leading-5 text-muted-foreground">{audience}</p>}
        </div>
        <span className={cn("inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium shadow-[inset_0_0_0_1px_var(--border)]", isLive ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>
          <SwapText value={isLive}>
            <span className="flex items-center gap-1.5 [&_svg]:size-3.5">
              {isLive ? <CircleCheck aria-hidden="true" /> : <CircleDashed aria-hidden="true" />}
              {isLive ? "Active" : "Inactive"}
            </span>
          </SwapText>
        </span>
      </header>

      <ol className="mt-4 grid grid-cols-3 gap-2 px-4 @min-[480px]:px-6" aria-label="Setup steps">
        {STEPS.map((s, i) => {
          const done = reached > i || step === 3 || (i < step);
          const current = step === i;
          const available = i <= reached && step !== i;
          return (
            <li key={s.label}>
              <button
                type="button"
                disabled={i > reached && step !== 3}
                aria-current={current ? "step" : undefined}
                onClick={() => available && go(i)}
                className={cn("group block w-full rounded-[6px] pb-1 text-left disabled:cursor-default", focusRing)}
              >
                <span aria-hidden="true" className="block h-0.5 overflow-hidden rounded-full bg-border">
                  <span className={cn("block h-full origin-left bg-foreground transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", done || current ? "scale-x-100" : "scale-x-0")} />
                </span>
                <span className={cn("mt-2 flex items-center gap-1.5 text-[12.5px] leading-5", current ? "font-medium text-foreground" : done ? "text-foreground" : "text-muted-foreground")}>
                  <span aria-hidden="true" className={cn("relative flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] tabular-nums shadow-[inset_0_0_0_1px_currentColor]", done && !current && "bg-foreground text-background shadow-none")}>
                    <SwapText value={done && !current}>{done && !current ? <Check className="size-2.5 stroke-[3]" /> : i + 1}</SwapText>
                  </span>
                  <span className="truncate @max-[479px]:hidden">{s.label}</span>
                  <span className="truncate @min-[480px]:hidden">{s.short}</span>
                  {done && !current && <span className="sr-only">, done</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] overflow-hidden">
        {/* Step 1: knowledge */}
        <Pane index={0} step={step}>
          {sources.length === 0 && <p className="rounded-[10px] px-3 py-6 text-center text-[13px] text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)]">No sources yet.</p>}
          {sources.length > 0 && <div className="flex items-center justify-between text-[12.5px] text-muted-foreground">
            <span>Sources</span>
            <span className="tabular-nums">
              {synced.length} of {sources.length} ready
            </span>
          </div>}
          {sources.length > 0 && <ul className="mt-2 divide-y divide-border overflow-hidden rounded-[10px] shadow-[inset_0_0_0_1px_var(--border)]">
            {sources.map((s) => {
              const st = stateOf(s.id);
              const progress = st.kind === "syncing" ? st.progress : st.kind === "synced" ? 1 : 0;
              const label = st.kind === "idle" ? "Connect" : st.kind === "error" ? "Retry" : st.kind === "synced" ? "Remove" : "Cancel";
              return (
                <li key={s.id} className="relative flex min-h-14 items-center gap-3 px-3 py-2">
                  <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-5 [&_svg]:stroke-[1.6]">
                    {s.mark}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium leading-5">{s.name}</p>
                    <SwapText value={st.kind} className="block min-w-0 max-w-full truncate text-[12px] leading-4 text-muted-foreground">
                      {st.kind === "connecting" ? (
                        <ShimmerText text="Connecting" variant="sweep" duration={1.2} />
                      ) : st.kind === "syncing" ? (
                        <span className="tabular-nums">
                          Reading {s.noun}, {formatCount(Math.round(progress * s.total))} so far
                        </span>
                      ) : st.kind === "synced" ? (
                        <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                          <Check aria-hidden="true" className="size-3" />
                          Ready, {formatCount(s.total)} {s.noun}
                        </span>
                      ) : st.kind === "error" ? (
                        <span className="flex items-center gap-1 text-red-700 dark:text-red-400">
                          <CircleAlert aria-hidden="true" className="size-3 shrink-0" />
                          <span className="truncate">{st.message}</span>
                        </span>
                      ) : (
                        `${s.description}, ${formatCount(s.total)} ${s.noun}`
                      )}
                    </SwapText>
                  </div>
                  {st.kind === "syncing" && <span className="hidden text-[12px] tabular-nums text-muted-foreground @min-[400px]:inline">{Math.round(progress * 100)}%</span>}
                  <Button variant={st.kind === "idle" || st.kind === "error" ? "secondary" : "ghost"} size="sm" aria-label={`${label} ${s.name}`} onClick={() => rowAction(s)} className="w-[76px] shrink-0">
                    {label}
                  </Button>
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5">
                    <span
                      className={cn("block h-full origin-left bg-foreground transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none", st.kind === "syncing" || st.kind === "connecting" ? "opacity-100" : "opacity-0")}
                      style={{ transform: `scaleX(${progress})` }}
                    />
                  </span>
                </li>
              );
            })}
          </ul>}
          <p className="mt-2.5 flex items-center gap-1.5 text-[12px] text-muted-foreground">
            <Lock aria-hidden="true" className="size-3 shrink-0" />
            Read-only access. Agents only see answers from what they could open themselves.
          </p>
        </Pane>

        {/* Step 2: behavior */}
        <Pane index={1} step={step}>
          {!shownModels.length && !tones.length && !shownGuards.length && <p className="rounded-[10px] px-3 py-6 text-center text-[13px] text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)]">Nothing to choose here.</p>}
          {shownModels.length > 0 && <p id={`${uid}-model`} className="mb-2 text-[12.5px] text-muted-foreground">
            Model
          </p>}
          {shownModels.length > 0 && <div role="radiogroup" aria-labelledby={`${uid}-model`} className="mb-3 grid grid-cols-3 gap-2">
            {shownModels.map((m, i) => {
              const checked = m.id === model?.id;
              return (
                <button
                  key={m.id}
                  ref={(el) => {
                    cards.current[i] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  aria-label={m.note ? `${m.name}, ${m.note}` : m.name}
                  tabIndex={checked ? 0 : -1}
                  onClick={() => setModelId(m.id)}
                  onKeyDown={(e) => onCardKey(e, i)}
                  className={cn(
                    "relative flex min-h-[76px] flex-col items-start rounded-[10px] p-3 text-left transition-[box-shadow,background-color] duration-150",
                    checked ? "bg-muted shadow-[inset_0_0_0_1.5px_var(--foreground)]" : "shadow-[inset_0_0_0_1px_var(--border)] hover:bg-muted/60",
                    focusRing,
                  )}
                >
                  <span aria-hidden="true" className="flex size-4 items-center justify-center text-primary [&_svg]:size-4">
                    {m.mark ?? <SparkGlyph />}
                  </span>
                  <span className="mt-2 text-[13px] font-medium leading-[18px]">{m.name}</span>
                  {m.note && <span className="text-[12px] leading-4 text-muted-foreground">{m.note}</span>}
                  {checked && (
                    <span aria-hidden="true" className="absolute right-2.5 top-2.5 flex size-4 items-center justify-center rounded-full bg-foreground text-background">
                      <Check className="size-2.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>}
          {(tones.length > 0 || shownGuards.length > 0) && <div className="divide-y divide-border rounded-[10px] shadow-[inset_0_0_0_1px_var(--border)]">
            {tones.length > 0 && <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 px-3 py-1.5">
              <span className="text-[13.5px]">Tone</span>
              <SegmentedControl aria-label="Tone" size="sm" value={tone} onValueChange={setTone} options={tones} />
            </div>}
            {shownGuards.map((g) => (
              <label key={g.id} className="flex min-h-11 cursor-pointer items-center justify-between gap-3 px-3 py-1.5">
                <span className="min-w-0 text-[13.5px]">{g.label}</span>
                <Switch aria-label={g.label} checked={!!guards[g.id]} onCheckedChange={(on) => setGuards((prev) => ({ ...prev, [g.id]: on }))} />
              </label>
            ))}
          </div>}
        </Pane>

        {/* Step 3: test */}
        <Pane index={2} step={step}>
          {!canTest && recap("w-full")}
          {canTest && <form onSubmit={submitTest} className="flex h-11 items-center gap-2 rounded-[10px] pl-3 pr-1.5 shadow-[inset_0_0_0_1px_var(--border)] focus-within:shadow-[inset_0_0_0_1px_var(--ring)]">
            <input
              ref={questionRef}
              aria-label="Question to try"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask what a customer might ask"
              className="h-full min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-muted-foreground @min-[480px]:text-[14px]"
            />
            <Button type="submit" size="sm" aria-label={streaming ? "Stop the answer" : "Ask"} icon={streaming ? <Square className="fill-current" /> : <ArrowUp />} aria-disabled={(!streaming && !question.trim()) || undefined} className={cn(!streaming && !question.trim() && "opacity-50")} />
          </form>}
          {canTest && <div className="mt-3 h-[188px] overflow-y-auto rounded-[10px] bg-muted/50 p-3">
            {!test ? (
              <div>
                <p className="text-[12.5px] text-muted-foreground">{suggestions.length || data.suggestions ? "Questions agents get every week" : "The answer shows here."}</p>
                <ul className="mt-2 flex flex-col items-start gap-1.5">
                  {suggestions.slice(0, 3).map((q) => (
                    <li key={q}>
                      <button
                        type="button"
                        onClick={() => {
                          ask(q);
                          // The chips go away once a question is asked; the field is the next stable place.
                          questionRef.current?.focus();
                        }}
                        className={cn("rounded-full bg-card px-3 py-1 text-left text-[13px] shadow-[inset_0_0_0_1px_var(--border)] hover:bg-background", focusRing)}>
                        {q}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <section aria-label={`Answer to ${test.question}`} aria-busy={streaming}>
                <p className="text-[13.5px] font-medium">{test.question}</p>
                {test.phase === "asking" ? (
                  <p className="mt-1.5 text-[13.5px] text-muted-foreground">
                    <ShimmerText text={`${model?.name ?? "The model"} is reading your sources`} variant="sweep" duration={1.3} />
                  </p>
                ) : test.phase === "error" ? (
                  <p className="mt-1.5 flex items-start gap-1.5 text-[13.5px] text-red-700 dark:text-red-400">
                    <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                    {test.error}
                  </p>
                ) : (
                  <>
                    <p className="mt-1.5 text-pretty text-[13.5px] leading-[1.6]">
                      {test.chunks.slice(0, test.shown).map((c, ci) => (
                        <span key={ci} className="animate-[su-ai-setup-wizard-fade_140ms_ease-out_both] motion-reduce:animate-none">
                          {splitCitations(c).map((p, pi) =>
                            typeof p === "number" ? (
                              <span key={pi} className="mx-0.5 inline-flex h-4 min-w-4 -translate-y-px items-center justify-center rounded-[4px] bg-card px-1 align-middle text-[10.5px] font-medium tabular-nums shadow-[inset_0_0_0_1px_var(--border)]">
                                <span className="sr-only">source </span>
                                {p}
                              </span>
                            ) : (
                              <span key={pi}>{p}</span>
                            ),
                          )}
                        </span>
                      ))}
                      {test.phase === "stopped" && <span className="ml-1 text-muted-foreground">(stopped)</span>}
                    </p>
                    {test.phase === "done" && test.citations.length > 0 && (
                      <ol className="mt-3 space-y-1 border-t border-border pt-2.5" aria-label="Citations">
                        {test.citations.map((c, i) => {
                          const src = sources.find((s) => s.id === c.sourceId);
                          return (
                            <li key={i} style={{ animationDelay: `${i * 40}ms` }} className="flex min-w-0 items-center gap-2 text-[12.5px] animate-[su-ai-setup-wizard-fade_160ms_ease-out_both] motion-reduce:animate-none">
                              <span className="w-3 shrink-0 text-right tabular-nums text-muted-foreground">{i + 1}</span>
                              <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-3.5">
                                {src?.mark}
                              </span>
                              <span className="min-w-0 flex-1 truncate">{c.title}</span>
                              {src && <span className="shrink-0 text-muted-foreground @max-[399px]:hidden">{src.name}</span>}
                            </li>
                          );
                        })}
                      </ol>
                    )}
                  </>
                )}
              </section>
            )}
          </div>}
        </Pane>

        {/* Live confirmation */}
        <Pane index={3} step={step}>
          <div className="flex h-full flex-col items-center justify-center py-4 text-center">
            <svg viewBox="0 0 48 48" className="size-12 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle key={`c-${step}`} cx="24" cy="24" r="21" pathLength={1} strokeDasharray="1" className={cn(step === 3 && "animate-[su-ai-setup-wizard-draw_520ms_var(--su-ease-out)_both] motion-reduce:animate-none")} />
              <path key={`p-${step}`} d="M15 24.5l6 6 12-13" pathLength={1} strokeDasharray="1" className={cn(step === 3 && "animate-[su-ai-setup-wizard-draw_320ms_var(--su-ease-out)_380ms_both] motion-reduce:animate-none")} />
            </svg>
            <p className="mt-3 text-[15px] font-semibold first-letter:uppercase">{featureName} is on</p>
            <p className="mt-1 text-[13px] text-muted-foreground">Agents see suggested answers in every new conversation.</p>
            {recap("mt-4 w-full max-w-[360px]")}
          </div>
        </Pane>
      </div>

      <footer className="mt-4 flex items-center gap-2 border-t border-border px-4 py-3 @min-[480px]:px-6">
        <div className="min-w-0 flex-1 @max-[399px]:hidden">
          <SwapText value={footerMeta.key} className="min-w-0 max-w-full">
            <span className={cn("flex min-w-0 items-center gap-1.5 text-[12.5px]", footerMeta.tone === "error" ? "text-red-700 dark:text-red-400" : "text-muted-foreground")}>
              {footerMeta.tone === "error" && <CircleAlert aria-hidden="true" className="size-3.5 shrink-0" />}
              <span className="truncate">{footerMeta.node}</span>
            </span>
          </SwapText>
        </div>
        <span className="flex-1 @min-[400px]:hidden" />
        <Button
          variant="ghost"
          onClick={() => {
            // Back disappears on the first step: hand focus to the primary button, which never moves.
            if (step === 1) primaryRef.current?.focus();
            go(step - 1);
          }}
          className={cn((step === 0 || step === 3) && "invisible")}
        >
          Previous
        </Button>
        <Button ref={primaryRef} onClick={primary} loading={going.kind === "saving"} aria-disabled={blocked || undefined} className={cn(blocked && "opacity-50")}>
          {primaryLabel}
        </Button>
      </footer>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}

function Pane({ index, step, children }: { index: number; step: number; children: ReactNode }) {
  const active = index === step;
  return (
    <div
      aria-hidden={active ? undefined : true}
      inert={!active}
      className={cn(
        "min-w-0 px-4 [grid-area:1/1] transition-[transform,opacity,visibility] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none @min-[480px]:px-6",
        active ? "translate-x-0 opacity-100" : cn("invisible opacity-0", index < step ? "-translate-x-8" : "translate-x-8"),
      )}
    >
      {children}
    </div>
  );
}

/** The sample company's mark: a wheel drawn with currentColor. */
function CopperlineMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
      <path d="M12 3v6.8M12 14.2V21M3 12h6.8M14.2 12H21" strokeWidth="1.2" />
    </svg>
  );
}

function SparkGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 1.5c.3 2.9 1.6 4.2 4.5 4.5-2.9.3-4.2 1.6-4.5 4.5-.3-2.9-1.6-4.2-4.5-4.5 2.9-.3 4.2-1.6 4.5-4.5Z" />
      <path d="M12.5 10c.15 1.3.7 1.85 2 2-1.3.15-1.85.7-2 2-.15-1.3-.7-1.85-2-2 1.3-.15 1.85-.7 2-2Z" opacity=".6" />
    </svg>
  );
}
