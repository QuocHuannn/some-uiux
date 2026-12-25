"use client";
/**
 * Knowledge Base: the admin card behind a retrieval assistant. Each source moves through parse, chunk, embed and index
 * while its counts climb; when one breaks, the card says what went wrong and offers Retry or Remove. The second view tries a question:
 * the top chunks come back with scores and matched words, a reranker can reorder them in place, and each opens between
 * its neighbours.
 */

import { useEffect, useId, useMemo, useRef, useState, type DragEvent, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, BookOpen, Check, CircleAlert, File, FileText, FileType, Globe, Plus, RotateCcw, Search, SlidersHorizontal, Trash2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { Menu } from "@/components/ui/some-uiux/menu";
import { Popover } from "@/components/ui/some-uiux/popover";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { Switch } from "@/components/ui/some-uiux/switch";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Fold, MotionStyle, SwapText, TickNumber, prefersReducedMotion, useFlip } from "@/lib/some-uiux/motion";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import {
  ADDABLE,
  DEFAULT_SETTINGS,
  SAMPLE_TARGETS,
  STEPS,
  STEP_LABEL,
  advanceSource,
  localRetrieve,
  overall,
  sampleChunks,
  sampleEmbeddingModels,
  sampleSources,
  sampleSuggestions,
  terms,
  type IngestStep,
  type KnowledgeChunk,
  type KnowledgeSource,
  type SearchSettings,
  type RetrievalHit,
  type SourceKind,
} from "./knowledge-base-data";

export { DEFAULT_SETTINGS, localRetrieve, sampleChunks, sampleEmbeddingModels, sampleSources } from "./knowledge-base-data";
export type { IngestStep, KnowledgeChunk, KnowledgeSource, SearchSettings, RetrievalHit, SourceKind, SourceStatus } from "./knowledge-base-data";

export interface KnowledgeBaseProps {
  title?: string;
  /** Sources from your ingestion job; without any data the card runs its demo. */
  sources?: KnowledgeSource[];
  /** The corpus for the local word-matching retriever, used only without onSearch. */
  chunks?: KnowledgeChunk[];
  settings?: SearchSettings;
  defaultSettings?: Partial<SearchSettings>;
  onSettingsChange?: (settings: SearchSettings) => void;
  embeddingModels?: { value: string; label: string }[];
  /** Starter questions shown until someone searches. */
  suggestions?: string[];
  /** Return a wider pool than top k (twenty, say) so reranking has something to promote. Throw to show the error state. */
  onSearch?: (query: string, settings: SearchSettings) => Promise<RetrievalHit[]> | RetrievalHit[];
  onAddSource?: (request: { kind: SourceKind; file?: File }) => void;
  onRetrySource?: (id: string) => void;
  onRemoveSource?: (id: string) => void;
  onReindex?: (settings: SearchSettings) => void;
  defaultView?: "sources" | "retrieval";
  className?: string;
}

const KIND_ICON: Record<SourceKind, ReactNode> = { pdf: <FileText />, page: <BookOpen />, doc: <FileType />, web: <Globe />, file: <File /> };
const KIND_LABEL: Record<Exclude<SourceKind, "file">, string> = { pdf: "PDF upload", page: "Wiki page", doc: "Document", web: "Website crawl" };
const STEP_VERB: Record<IngestStep, string> = { parse: "Parsing", chunk: "Chunking", embed: "Embedding", index: "Indexing" };
const RERANK_MS = 650;

const fmtTokens = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n));
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
/** The wall clock and frame clock, read only in effects and handlers. */
const frameNow = () => performance.now();

/** Wraps the query's words in <mark> inside a chunk's text. */
function highlight(text: string, q: string[]): ReactNode[] {
  if (!q.length) return [text];
  return text.split(/(\s+)/).map((w, i) => {
    const t = terms(w)[0];
    return t && q.includes(t) ? (
      <mark key={i} className="rounded-[3px] bg-amber-300/45 px-px text-inherit dark:bg-amber-400/25">
        {w}
      </mark>
    ) : (
      <span key={i}>{w}</span>
    );
  });
}

export function KnowledgeBase(props: KnowledgeBaseProps) {
  // The demo library runs when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { sources: undefined, chunks: undefined, embeddingModels: sampleEmbeddingModels, suggestions: undefined });
  return <KnowledgeBaseView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function KnowledgeBaseView({ data, sample }: { data: KnowledgeBaseProps; sample: boolean }) {
  const demo = sample;
  const {
    title = demo ? "Library help desk" : "Knowledge base",
    sources: sourcesProp,
    chunks: chunksProp,
    settings: settingsProp,
    defaultSettings,
    onSettingsChange,
    embeddingModels = NONE,
    suggestions: suggestionsProp,
    onSearch,
    onAddSource,
    onRetrySource,
    onRemoveSource,
    onReindex,
    defaultView = "sources",
    className,
  } = data;
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(root, "0px");
  const visible = usePageVisible();

  const [own, setOwn] = useState<KnowledgeSource[]>(sampleSources);
  const sources = demo ? own : sourcesProp ?? NONE;
  const [corpus, setCorpus] = useState<KnowledgeChunk[]>(sampleChunks);
  const chunks = demo ? corpus : chunksProp ?? NONE;
  const [ownSettings, setOwnSettings] = useState<SearchSettings>({ ...DEFAULT_SETTINGS, ...defaultSettings });
  const settings = settingsProp ?? ownSettings;
  const [indexedWith, setIndexedWith] = useState({ chunkSize: settings.chunkSize, overlap: settings.overlap, embeddingModel: settings.embeddingModel });
  const [tab, setView] = useState(defaultView);
  const view = demo || chunksProp || onSearch ? tab : "sources";
  // Search reads your chunks, or asks onSearch.
  const canSearch = demo || !!chunksProp || !!onSearch;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [asked, setAsked] = useState("");
  const [phase, setPhase] = useState<"idle" | "searching" | "results" | "error">("idle");
  const [candidates, setCandidates] = useState<RetrievalHit[]>([]);
  const [reranking, setReranking] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [dragging, setDragging] = useState(false);
  const [say, setSay] = useState("");
  const engaged = useRef(new Set<string>());
  const sim = useRef(new Map<string, { target: { pages: number; chunks: number; tokens: number }; failAt?: { step: IngestStep; at: number; error: string }; chunks?: KnowledgeChunk[]; failedOnce?: boolean }>());
  const latest = useRef({ onSearch, onAddSource, onRetrySource, onRemoveSource, onReindex, onSettingsChange, demo });
  useEffect(() => {
    latest.current = { onSearch, onAddSource, onRetrySource, onRemoveSource, onReindex, onSettingsChange, demo };
  });

  const updateSettings = (patch: Partial<SearchSettings>) => {
    const next = { ...settings, ...patch };
    next.overlap = Math.min(next.overlap, Math.floor(next.chunkSize / 2));
    if (settingsProp === undefined) setOwnSettings(next);
    latest.current.onSettingsChange?.(next);
    return next;
  };

  /* ── Ingestion clock (simulation only): one frame loop while anything ingests, on screen, in a visible tab ── */
  const working = demo && own.some((s) => s.status !== "indexed" && s.status !== "failed");
  useEffect(() => {
    if (!working || !inView || !visible) return;
    let raf = 0;
    let last = frameNow();
    let pending = 0;
    const tick = (now: number) => {
      pending += Math.min(64, now - last);
      last = now;
      // Commit about 25 times a second.
      if (pending < 40) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const dt = pending;
      pending = 0;
      setOwn((list) =>
        list.map((s) => {
          if (s.status === "indexed" || s.status === "failed") return s;
          const plan = sim.current.get(s.id) ?? { target: SAMPLE_TARGETS[s.id] ?? { pages: s.pages || 8, chunks: s.chunks || 24, tokens: s.tokens || 9000 } };
          return advanceSource(s, dt, plan.target, plan.failedOnce ? undefined : plan.failAt);
        }),
      );
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [working, inView, visible]);

  // Milestones of sources the reader added: indexed (their chunks join the corpus) or failed.
  const seen = useRef(new Map<string, string>());
  useEffect(() => {
    for (const s of sources) {
      const was = seen.current.get(s.id);
      seen.current.set(s.id, s.status);
      if (was === s.status || was === undefined) continue;
      if (s.status === "indexed") {
        const extra = sim.current.get(s.id)?.chunks;
        if (demo && extra) setCorpus((c) => (c.some((x) => x.id === extra[0]?.id) ? c : [...c, ...extra]));
        if (engaged.current.has(s.id)) setSay(`${s.name} is indexed: ${plural(s.chunks, "chunk")}.`);
      } else if (s.status === "failed" && engaged.current.has(s.id)) setSay(`${s.name} failed at ${STEP_LABEL[s.failedStep ?? "parse"].toLowerCase()}. ${s.error ?? ""}`);
    }
  }, [sources, demo]);

  /* ── Sources actions ── */
  const focusRow = (sid: string | undefined) =>
    requestAnimationFrame(() => {
      const el = sid ? root.current?.querySelector<HTMLElement>(`[data-su-kb-source="${CSS.escape(sid)}"]`) : null;
      (el ?? addRef.current)?.focus({ preventScroll: true });
    });

  const addSource = (kind: SourceKind, file?: File) => {
    latest.current.onAddSource?.({ kind, file });
    if (!latest.current.demo) {
      setSay(file ? `Uploading ${file.name}.` : `Adding a ${kind === "file" ? "file" : KIND_LABEL[kind].toLowerCase()}.`);
      return;
    }
    const preset = kind === "file" ? undefined : ADDABLE[kind];
    const sid = `${kind}-${Math.round(frameNow())}-${own.length}`;
    const name = file?.name ?? preset?.name ?? "Untitled";
    sim.current.set(sid, {
      target: preset?.target ?? { pages: Math.max(1, Math.round((file?.size ?? 40000) / 30000)), chunks: Math.max(2, Math.round((file?.size ?? 40000) / 9000)), tokens: Math.max(600, Math.round((file?.size ?? 40000) / 4)) },
      failAt: preset?.failAt,
      chunks: preset?.chunks.map((c) => ({ ...c, sourceId: sid })),
    });
    engaged.current.add(sid);
    setOwn((list) => [{ id: sid, name, kind, pages: 0, chunks: 0, tokens: 0, status: "queued", progress: 0 }, ...list]);
    setView("sources");
    setSay(`${name} joined the list${file ? "; the file is only read on this page" : " as a sample"}.`);
  };

  const retry = (s: KnowledgeSource) => {
    latest.current.onRetrySource?.(s.id);
    if (latest.current.demo) {
      const plan = sim.current.get(s.id);
      if (plan) plan.failedOnce = true;
      engaged.current.add(s.id);
      setOwn((list) => list.map((x) => (x.id === s.id ? { ...x, status: x.failedStep ?? "parse", error: undefined, failedStep: undefined } : x)));
    }
    setSay(`Retrying ${s.name} from ${STEP_LABEL[s.failedStep ?? "parse"].toLowerCase()}.`);
    // Retry leaves with the failure: focus moves to the source row.
    focusRow(s.id);
  };

  const remove = (s: KnowledgeSource) => {
    latest.current.onRemoveSource?.(s.id);
    const i = sources.findIndex((x) => x.id === s.id);
    const neighbour = sources[i + 1] ?? sources[i - 1];
    if (latest.current.demo) setOwn((list) => list.filter((x) => x.id !== s.id));
    setSay(`Removed ${s.name}.`);
    focusRow(neighbour?.id);
  };

  const dirty = settings.chunkSize !== indexedWith.chunkSize || settings.overlap !== indexedWith.overlap || settings.embeddingModel !== indexedWith.embeddingModel;
  const reindex = () => {
    latest.current.onReindex?.(settings);
    setIndexedWith({ chunkSize: settings.chunkSize, overlap: settings.overlap, embeddingModel: settings.embeddingModel });
    setSettingsOpen(false);
    // The prompt leaves with the popover: focus goes back to the settings button.
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('[aria-label="Retrieval settings"][aria-haspopup], button[aria-label="Retrieval settings"]')?.focus({ preventScroll: true }));
    if (latest.current.demo) {
      setOwn((list) =>
        list.map((s) => {
          if (s.status !== "indexed") return s;
          // Smaller chunks mean more of them.
          const chunksNext = Math.max(1, Math.round((s.tokens / settings.chunkSize) * 1.12));
          sim.current.set(s.id, { ...(sim.current.get(s.id) ?? {}), target: { pages: s.pages, chunks: chunksNext, tokens: s.tokens }, failedOnce: true });
          engaged.current.add(s.id);
          return { ...s, status: "queued", progress: 0 };
        }),
      );
    }
    setSay("Re-indexing every source. Search uses the current index until each one finishes.");
  };

  /* ── Retrieval ── */
  const indexedIds = useMemo(() => new Set(sourcesProp || demo ? sources.filter((s) => s.status === "indexed").map((s) => s.id) : chunks.map((c) => c.sourceId)), [sources, sourcesProp, demo, chunks]);
  const suggestions = suggestionsProp ?? (demo ? sampleSuggestions : NONE as typeof sampleSuggestions).filter((sg) => indexedIds.has(sg.sourceId)).map((sg) => sg.question);
  const runId = useRef(0);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(searchTimer.current), []);
  const search = async (q: string) => {
    const text = q.trim();
    if (!text) return;
    const run = ++runId.current;
    setAsked(text);
    setQuery(text);
    setPhase("searching");
    setOpen(new Set());
    setError("");
    try {
      const hook = latest.current.onSearch;
      let out: RetrievalHit[];
      if (hook) out = await hook(text, settings);
      else {
        const { promise, resolve } = Promise.withResolvers<void>();
        searchTimer.current = setTimeout(resolve, prefersReducedMotion() ? 150 : 520);
        await promise;
        out = localRetrieve(text, chunks, settings, indexedIds);
      }
      if (run !== runId.current) return;
      setCandidates(out);
      setPhase("results");
      const n = Math.min(settings.topK, out.length);
      setSay(n ? `${plural(n, "chunk")} retrieved${settings.rerank ? ", reranked" : ""}.` : "Nothing matched in the indexed sources.");
    } catch (e) {
      if (run !== runId.current) return;
      setPhase("error");
      const msg = e instanceof Error && e.message ? e.message : "The retriever did not answer.";
      setError(msg);
      setSay(`Search failed. ${msg}`);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void search(query);
  };
  const clear = () => {
    runId.current++;
    setQuery("");
    setAsked("");
    setPhase("idle");
    setCandidates([]);
    inputRef.current?.focus({ preventScroll: true });
  };
  const onInputKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape" && (query || phase !== "idle")) {
      e.preventDefault();
      clear();
    }
  };

  const rerankTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(rerankTimer.current), []);
  const toggleRerank = (on: boolean) => {
    updateSettings({ rerank: on });
    clearTimeout(rerankTimer.current);
    if (on && phase === "results" && !prefersReducedMotion()) {
      setReranking(true);
      setSay("Reranking.");
      rerankTimer.current = setTimeout(() => {
        setReranking(false);
        setSay("Reranked. Rank changes are listed with each result.");
      }, RERANK_MS);
    } else {
      setReranking(false);
      if (phase === "results") setSay(on ? "Reranked." : "Back to similarity order.");
    }
  };

  const qTerms = useMemo(() => [...new Set(terms(asked))], [asked]);
  const bySimilarity = useMemo(() => [...candidates].sort((a, b) => b.similarity - a.similarity), [candidates]);
  const rerankOn = settings.rerank && !reranking;
  const ordered = useMemo(() => (rerankOn ? [...candidates].sort((a, b) => (b.relevance ?? b.similarity) - (a.relevance ?? a.similarity)) : bySimilarity).slice(0, settings.topK), [rerankOn, candidates, bySimilarity, settings.topK]);
  useFlip(listRef, { disabled: reduced });

  const sourceOf = (sid: string) => sources.find((s) => s.id === sid);
  const indexing = sources.filter((s) => s.status !== "indexed" && s.status !== "failed").length;
  const failed = sources.filter((s) => s.status === "failed").length;
  const totalChunks = demo || sourcesProp ? sources.reduce((n, s) => n + s.chunks, 0) : chunks.length;
  // The default setting names a sample model: beside your own data only a model you chose is named.
  const knownModel = embeddingModels.length > 0 || !!settingsProp || !!defaultSettings?.embeddingModel;
  const modelLabel = (embeddingModels.find((m) => m.value === settings.embeddingModel)?.label ?? settings.embeddingModel).split(",")[0];

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    for (const f of Array.from(e.dataTransfer.files)) addSource("file", f);
  };

  const iconButton = cn("inline-flex size-8 items-center justify-center rounded-[9px] bg-card text-muted-foreground shadow-[0_0_0_1px_var(--border)] transition-colors hover:text-foreground aria-expanded:text-foreground [&_svg]:size-4", focusRing);

  return (
    <section ref={root} aria-labelledby={`${id}-title`} className={cn("@container w-full max-w-[720px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}>
      <MotionStyle />
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-4 pt-4 @min-[440px]:px-5">
        <div className="min-w-0 flex-1 basis-44">
          <h3 id={`${id}-title`} className="text-[15px] font-semibold leading-6 tracking-[-0.01em] [overflow-wrap:anywhere]">
            {title}
          </h3>
          <p className="text-[12.5px] leading-5 text-muted-foreground tabular-nums">
            {knownModel && `${modelLabel}, `}{plural(totalChunks, "chunk")}{(demo || sourcesProp) && ` across ${plural(sources.length, "source")}`}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Popover
            aria-label="Retrieval settings"
            align="end"
            open={settingsOpen}
            onOpenChange={setSettingsOpen}
            className="w-72 p-4"
            trigger={
              <button type="button" className={iconButton} aria-label="Retrieval settings">
                <SlidersHorizontal aria-hidden="true" />
              </button>
            }
          >
            <div className="flex flex-col gap-4">
              <Slider label="Chunk size" min={128} max={2048} step={64} largeStep={4} value={settings.chunkSize} onValueChange={(v) => updateSettings({ chunkSize: v })} formatValue={(v) => `${v} tokens`} size="sm" />
              <Slider label="Overlap" min={0} max={Math.floor(settings.chunkSize / 2)} step={16} value={Math.min(settings.overlap, Math.floor(settings.chunkSize / 2))} onValueChange={(v) => updateSettings({ overlap: v })} formatValue={(v) => `${v} tokens`} size="sm" />
              <Slider label="Results to return" min={1} max={10} step={1} value={settings.topK} onValueChange={(v) => updateSettings({ topK: v })} size="sm" />
              <div className="flex flex-col gap-2.5">
                <Switch label="Hybrid search (keywords and vectors)" checked={settings.hybrid} onCheckedChange={(v) => updateSettings({ hybrid: v })} />
                <Switch label="Rerank results" checked={settings.rerank} onCheckedChange={toggleRerank} />
              </div>
              {embeddingModels.length > 0 && <label className="flex flex-col gap-1.5 text-[12.5px] font-medium">
                Embedding model
                <Select size="sm" options={embeddingModels} value={settings.embeddingModel} onChange={(e) => updateSettings({ embeddingModel: e.target.value })} />
              </label>}
              {dirty && (
                <div className="flex items-center justify-between gap-3 rounded-[10px] bg-muted/60 px-3 py-2">
                  <p className="text-[12px] leading-4 text-muted-foreground">Chunking or the model changed. Search keeps the old index until you re-index.</p>
                  <Button size="xs" icon={<RotateCcw />} onClick={reindex}>
                    Re-index
                  </Button>
                </div>
              )}
            </div>
          </Popover>
          <Menu
            aria-label="Add source"
            align="end"
            items={(Object.keys(KIND_LABEL) as Exclude<SourceKind, "file">[]).map((k) => ({ id: k, label: KIND_LABEL[k], icon: KIND_ICON[k] }))}
            onSelect={(item) => addSource(item.id as SourceKind)}
            trigger={
              <Button ref={addRef} size="sm" variant="secondary" icon={<Plus />}>
                Add source
              </Button>
            }
          />
        </div>
      </header>

      <div className="mt-3 flex items-center justify-between gap-3 border-b border-border px-4 pb-3 @min-[440px]:px-5">
        <SegmentedControl
          aria-label="View"
          size="sm"
          role="tablist"
          value={view}
          onValueChange={(v) => setView(v as "sources" | "retrieval")}
          options={[
            { value: "sources", id: `${id}-tab-sources`, controls: `${id}-panel-sources`, label: <span className="whitespace-nowrap">Sources <span className="tabular-nums text-muted-foreground">{sources.length}</span></span> },
            { value: "retrieval", id: `${id}-tab-retrieval`, controls: `${id}-panel-retrieval`, label: <span className="whitespace-nowrap">Try a question</span> },
          ].slice(0, canSearch ? 2 : 1)}
        />
        <span className="flex shrink-0 items-center gap-3 text-[12.5px] leading-5 @max-[439px]:hidden">
          {indexing > 0 && (
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Spinner label="" className="size-3.5" />
              {indexing} indexing
            </span>
          )}
          {failed > 0 && (
            <span className="inline-flex items-center gap-1.5 text-red-700 dark:text-red-400">
              <CircleAlert aria-hidden="true" className="size-3.5" />
              {failed} failed
            </span>
          )}
          {!indexing && !failed && sources.length > 0 && (
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <Check aria-hidden="true" className="size-3.5" />
              All indexed
            </span>
          )}
        </span>
      </div>

      <div className="grid [&>*]:[grid-area:1/1]">
        <div id={`${id}-panel-sources`} role="tabpanel" aria-labelledby={`${id}-tab-sources`} inert={view !== "sources"} className={cn("min-w-0 px-4 pb-4 transition-opacity @min-[440px]:px-5 motion-reduce:transition-none", view === "sources" ? "opacity-100 duration-160" : "pointer-events-none h-0 overflow-hidden opacity-0 duration-100")}>
          {sources.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-muted-foreground">No sources yet. Add one or drop a file below.</p>
          ) : (
            <ul aria-label="Sources">
              {sources.map((s) => (
                <SourceRow key={s.id} s={s} reduced={reduced} onRetry={() => retry(s)} onRemove={() => remove(s)} />
              ))}
            </ul>
          )}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn("mt-3 flex items-center gap-3 rounded-[12px] border border-dashed px-4 py-3.5 transition-colors", dragging ? "border-primary bg-primary/5" : "border-border")}
          >
            <Upload aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            <p className="min-w-0 text-[12.5px] leading-5 text-muted-foreground">
              Add PDFs, Word files, Markdown or text by dropping them here or{" "}
              <button type="button" onClick={() => fileRef.current?.click()} className={cn("font-medium text-foreground underline underline-offset-2 hover:text-primary", focusRing)}>
                choosing them
              </button>
              {demo ? " (in this demo they are only read on this page)" : ""}.
            </p>
            <input
              ref={fileRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.md,.markdown,.txt"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                for (const f of Array.from(e.target.files ?? [])) addSource("file", f);
                e.target.value = "";
              }}
            />
          </div>
        </div>

        <div id={`${id}-panel-retrieval`} role="tabpanel" aria-labelledby={`${id}-tab-retrieval`} inert={view !== "retrieval"} className={cn("min-w-0 px-4 pb-4 pt-3 transition-opacity @min-[440px]:px-5 motion-reduce:transition-none", view === "retrieval" ? "opacity-100 duration-160" : "pointer-events-none h-0 overflow-hidden opacity-0 duration-100")}>
          <form onSubmit={submit} className="flex items-center gap-2">
            <Input
              ref={inputRef}
              size="md"
              icon={<Search />}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onInputKey}
              placeholder="Ask what a visitor would ask"
              aria-label="Question"
              className="min-w-0 flex-1"
              trailing={
                query ? (
                  <button type="button" aria-label="Clear question" onClick={clear} className={cn("inline-flex size-5 items-center justify-center rounded-full text-muted-foreground hover:text-foreground [&_svg]:size-3.5", focusRing)}>
                    <X aria-hidden="true" />
                  </button>
                ) : undefined
              }
            />
            <Button type="submit" size="sm" loading={phase === "searching"}>
              Search
            </Button>
          </form>

          {phase === "idle" && (
            <div className="pt-4">
              <p className="mb-2 text-[12px] leading-4 text-muted-foreground">{suggestions.length ? "Try one of these" : "Ask anything the indexed sources might answer."}</p>
              <ul className="flex flex-wrap gap-1.5">
                {suggestions.map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => {
                        void search(s);
                        // The chips go away once a search runs: focus moves to the question field.
                        inputRef.current?.focus({ preventScroll: true });
                      }}
                      className={cn("rounded-full bg-muted/70 px-2.5 py-1 text-left text-[12.5px] leading-5 transition-colors hover:bg-muted dark:bg-muted/50", focusRing)}
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {phase === "error" && (
            <div role="alert" className="mt-4 flex items-start gap-3 rounded-[10px] bg-destructive/8 px-3 py-3">
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-red-700 dark:text-red-400" />
              <div className="min-w-0 flex-1 text-[12.5px] leading-5">
                <p className="font-medium">The search did not come back</p>
                <p className="text-muted-foreground">{error}</p>
              </div>
              <Button
                size="xs"
                variant="secondary"
                onClick={() => {
                  // The alert leaves once the search runs again: focus moves to the question field.
                  inputRef.current?.focus({ preventScroll: true });
                  void search(asked);
                }}
              >
                Try again
              </Button>
            </div>
          )}

          {(phase === "results" || phase === "searching") && (
            <div className="pt-3" aria-busy={phase === "searching" || reranking || undefined}>
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-[12.5px] leading-5 text-muted-foreground tabular-nums">
                  <SwapText value={`${phase}-${reranking}-${ordered.length}`}>
                    {phase === "searching" ? "Searching…" : reranking ? "Reranking…" : candidates.length ? `Top ${ordered.length} of ${candidates.length} ${candidates.length === 1 ? "match" : "matches"}` : "No matches"}
                  </SwapText>
                </p>
                <Switch label="Rerank" checked={settings.rerank} onCheckedChange={toggleRerank} />
              </div>
              {phase === "results" && candidates.length === 0 && <p className="py-5 text-center text-[13px] text-muted-foreground">Nothing in the indexed sources matches. Try other words.</p>}
              <ol ref={listRef} aria-label="Retrieved chunks" className={cn("flex flex-col gap-2 transition-opacity duration-200", (phase === "searching" || reranking) && "opacity-55")}>
                {phase === "results" &&
                  ordered.map((r, i) => {
                    const was = bySimilarity.findIndex((x) => x.id === r.id);
                    const moved = rerankOn ? was - i : 0;
                    return (
                      <ResultRow
                        key={r.id}
                        r={r}
                        rank={i + 1}
                        moved={moved}
                        score={rerankOn ? (r.relevance ?? r.similarity) : r.similarity}
                        scoreKind={rerankOn ? "relevance" : "similarity"}
                        source={sourceOf(r.sourceId)}
                        terms={qTerms}
                        expanded={open.has(r.id)}
                        onToggle={() =>
                          setOpen((o) => {
                            const n = new Set(o);
                            if (n.has(r.id)) n.delete(r.id);
                            else n.add(r.id);
                            return n;
                          })
                        }
                        reduced={reduced}
                      />
                    );
                  })}
              </ol>
            </div>
          )}
        </div>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {say}
      </p>
    </section>
  );
}

function SourceRow({ s, reduced, onRetry, onRemove }: { s: KnowledgeSource; reduced: boolean; onRetry: () => void; onRemove: () => void }) {
  const isFailed = s.status === "failed";
  const isDone = s.status === "indexed";
  const step: IngestStep | null = s.status === "indexed" || s.status === "queued" ? null : s.status === "failed" ? (s.failedStep ?? "parse") : s.status;
  const pct = Math.round(overall(s) * 100);
  const valueText = isDone ? "Indexed" : isFailed ? `Failed at ${STEP_LABEL[step ?? "parse"].toLowerCase()}` : step ? `${STEP_LABEL[step]}, step ${STEPS.indexOf(step) + 1} of 4` : "Queued";
  const meta = isFailed ? null : isDone ? `${plural(s.chunks, "chunk")} from ${plural(s.pages, "page")}, ${fmtTokens(s.tokens)} tokens in all` : step ? `${STEP_VERB[step]}: ${plural(s.pages, "page")} read${s.chunks ? `, ${plural(s.chunks, "chunk")}` : ""}${s.tokens ? `, ${fmtTokens(s.tokens)} tokens embedded` : ""}` : "Waiting to start";
  return (
    <li data-su-kb-source={s.id} tabIndex={-1} className="border-b border-border py-3 outline-none last:border-b-0 animate-[su-knowledge-base-in_200ms_ease-out] motion-reduce:animate-none">
      <div className="grid grid-cols-[auto_1fr_auto] items-start gap-x-3 gap-y-2 @min-[560px]:grid-cols-[auto_minmax(0,1fr)_minmax(0,40%)_auto] @min-[560px]:items-center">
        <span aria-hidden="true" className="mt-0.5 inline-flex size-4 text-muted-foreground [&_svg]:size-4 @min-[560px]:mt-0">
          {KIND_ICON[s.kind]}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13.5px] font-medium leading-5" title={s.name}>
            {s.name}
          </p>
          {isFailed ? (
            <p className="mt-0.5 flex items-start gap-1.5 text-[12.5px] leading-5 text-red-700 dark:text-red-400">
              <CircleAlert aria-hidden="true" className="mt-[3px] size-3.5 shrink-0" />
              <span className="[overflow-wrap:anywhere]">{s.error ?? "Ingestion failed."}</span>
            </p>
          ) : (
            <p className="mt-0.5 truncate text-[12.5px] leading-5 text-muted-foreground tabular-nums @max-[439px]:whitespace-normal">
              <SwapText value={step ?? s.status}>{meta}</SwapText>
            </p>
          )}
        </div>
        <div className="col-span-3 row-start-2 @min-[560px]:col-span-1 @min-[560px]:col-start-3 @min-[560px]:row-start-1">
          <div role="progressbar" aria-label={`${s.name} ingestion`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-valuetext={valueText} className="grid grid-cols-4 gap-1">
            {STEPS.map((st, i) => {
              const at = step ? STEPS.indexOf(step) : isDone ? 4 : -1;
              // A failed step keeps a red sliver even when it failed before any progress.
              const fill = isDone || i < at ? 1 : i === at ? Math.max(isFailed ? 0.12 : 0, s.progress ?? 0) : 0;
              const tone = isFailed && i === at ? "bg-red-600 dark:bg-red-400" : i === at && !isDone ? "bg-primary" : "bg-muted-foreground/55";
              return (
                <span key={st} className="relative h-1 overflow-hidden rounded-full bg-muted">
                  <span className={cn("absolute inset-0 origin-left rounded-full", tone, !reduced && "transition-[background-color] duration-300")} style={{ transform: `scaleX(${fill})` }} />
                </span>
              );
            })}
          </div>
          <div aria-hidden="true" className="mt-1 grid grid-cols-4 gap-1 text-[11px] leading-4 text-muted-foreground @max-[559px]:hidden">
            {STEPS.map((st) => (
              <span key={st} className={cn(step === st && !isFailed && "font-medium text-foreground", step === st && isFailed && "text-red-700 dark:text-red-400")}>
                {STEP_LABEL[st]}
              </span>
            ))}
          </div>
        </div>
        <div className="flex w-[84px] justify-end">
          {isDone && (
            <span className="inline-flex items-center text-emerald-700 dark:text-emerald-400">
              <Check aria-hidden="true" className="size-4" />
              <span className="sr-only">Indexed</span>
            </span>
          )}
          {!isDone && !isFailed && <span className="text-[12px] tabular-nums text-muted-foreground">{pct}%</span>}
          {isFailed &&
            (s.permanent ? (
              <Button size="xs" variant="secondary" icon={<Trash2 />} onClick={onRemove} aria-label={`Remove ${s.name}`}>
                Remove
              </Button>
            ) : (
              <Button size="xs" variant="secondary" icon={<RotateCcw />} onClick={onRetry} aria-label={`Retry ${s.name}`}>
                Retry
              </Button>
            ))}
        </div>
      </div>
    </li>
  );
}

function ResultRow({
  r,
  rank,
  moved,
  score,
  scoreKind,
  source,
  terms: q,
  expanded,
  onToggle,
  reduced,
}: {
  r: RetrievalHit;
  rank: number;
  moved: number;
  score: number;
  scoreKind: "similarity" | "relevance";
  source?: KnowledgeSource;
  terms: string[];
  expanded: boolean;
  onToggle: () => void;
  reduced: boolean;
}) {
  const panel = useId();
  const change = moved > 0 ? `, up ${moved} after reranking, was ${rank + moved}` : moved < 0 ? `, down ${-moved} after reranking, was ${rank + moved}` : "";
  return (
    <li data-su-flip={r.id} className="rounded-[12px] bg-card shadow-[0_0_0_1px_var(--border)]">
      <button type="button" aria-expanded={expanded} aria-controls={panel} aria-label={`${rank}. ${source?.name ?? r.sourceId}${r.location ? `, ${r.location}` : ""}, ${scoreKind} ${score.toFixed(2)}${change}`} onClick={onToggle} className={cn("block w-full rounded-[12px] px-3.5 py-3 text-left focus-visible:-outline-offset-2", focusRing)}>
        <span className="flex items-center gap-2 text-[12px] leading-4 text-muted-foreground">
          <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-medium tabular-nums text-foreground">{rank}</span>
          <span aria-hidden="true" className="inline-flex size-3.5 shrink-0 [&_svg]:size-3.5">
            {source ? KIND_ICON[source.kind] : <File />}
          </span>
          <span className="min-w-0 truncate">{source?.name ?? r.sourceId}</span>
          {r.location && <span className="shrink-0 @max-[559px]:hidden">· {r.location}</span>}
          {moved !== 0 && (
            <span key={`${moved}`} className={cn("inline-flex shrink-0 items-center gap-0.5 font-medium tabular-nums animate-[su-knowledge-base-in_200ms_ease-out] motion-reduce:animate-none", moved > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>
              {moved > 0 ? <ArrowUp aria-hidden="true" className="size-3" /> : <ArrowDown aria-hidden="true" className="size-3" />}
              {Math.abs(moved)}
            </span>
          )}
          <span className="ml-auto flex shrink-0 items-center gap-2">
            <span className="relative h-1 w-12 overflow-hidden rounded-full bg-muted @max-[379px]:hidden">
              <span className={cn("absolute inset-0 origin-left rounded-full", scoreKind === "relevance" ? "bg-primary" : "bg-muted-foreground/70", !reduced && "transition-transform duration-500 ease-out")} style={{ transform: `scaleX(${score})` }} />
            </span>
            <TickNumber value={score} format={(n) => n.toFixed(2)} ms={reduced ? 0 : 500} className="w-8 text-right text-foreground" />
          </span>
        </span>
        <span className={cn("mt-2 block text-[13px] leading-5", !expanded && "line-clamp-2")}>{highlight(r.text, q)}</span>
      </button>
      <Fold open={expanded} ms={260}>
        <div id={panel} className="border-t border-border px-3.5 py-2.5 text-[12.5px] leading-5">
          {r.before ? <p className="text-muted-foreground"><span className="sr-only">Previous chunk: </span>{r.before}</p> : <p className="text-muted-foreground">Start of the source.</p>}
          <p className="my-2 border-l-2 border-primary pl-2.5 text-[13px] text-foreground"><span className="sr-only">This chunk: </span>{highlight(r.text, q)}</p>
          {r.after ? <p className="text-muted-foreground"><span className="sr-only">Next chunk: </span>{r.after}</p> : <p className="text-muted-foreground">End of the source.</p>}
        </div>
      </Fold>
    </li>
  );
}
