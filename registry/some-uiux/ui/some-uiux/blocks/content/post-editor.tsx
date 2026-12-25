"use client";
/** @registry name="post-editor" type="block" title="Post Editor" description="The page a writer lives in: a title and a Markdown body with a toolbar, a side panel for cover, slug, description, tags and publish time, an assistant, autosave and a publish bar." */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { DatePicker } from "@/components/ui/some-uiux/date-picker";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Tag } from "@/components/ui/some-uiux/tag";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { MediaPicker } from "./media-library";
import type { MediaAsset } from "./media-library-utils";
import { STATUS_META } from "./content-table-utils";
import { PostAssist } from "./post-editor-assist";
import { PostEditorBody, type PostBodyHandle } from "./post-editor-body";
import { ScoreRing } from "./seo-panel";
import { seoChecks, seoScore } from "./seo-panel-utils";
import { AI_COMMANDS, DEFAULT_SUGGESTIONS, ago, publishBlocker, publishLabel, slugify, tokensOf, type AiCommand, type PostDraft, type PostStatus, type RespondFn, type SaveState, type WritingSuggestion } from "./post-editor-utils";

export type { PostDraft, PostStatus, SaveState, RespondFn, WritingSuggestion } from "./post-editor-utils";

/* ── useAutosave ── */

export interface AutosaveOptions {
  /** Milliseconds to wait after the last change. Default 1200. */
  delay?: number;
  enabled?: boolean;
}

/**
 * Saves `value` after a pause. It ignores the first render and a save that a newer one overtook, and returns what the
 * editor needs: saveState, savedAt and a retry.
 */
export function useAutosave<T>(value: T, save: (value: T) => Promise<unknown> | void, { delay = 1200, enabled = true }: AutosaveOptions = {}) {
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const previous = useRef(value);
  const seq = useRef(0);
  const latest = useRef(value);
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
    latest.current = value;
  });

  const run = useCallback(async () => {
    const mine = ++seq.current;
    setSaveState("saving");
    try {
      await saveRef.current(latest.current);
      if (mine !== seq.current) return;
      setSavedAt(Date.now());
      setSaveState("saved");
    } catch {
      if (mine !== seq.current) return;
      setSaveState("error");
    }
  }, []);

  useEffect(() => {
    // The first render, and a re-render with the same value, save nothing.
    if (Object.is(previous.current, value)) return;
    if (!enabled) return;
    previous.current = value;
    const t = setTimeout(run, delay);
    return () => clearTimeout(t);
  }, [value, delay, enabled, run]);

  return { saveState, savedAt, onRetrySave: run };
}

/* ── The editor ── */

export interface PostEditorProps {
  draft: PostDraft;
  onDraftChange: (next: PostDraft) => void;
  /** Draws the badge. A published post's button reads Update, a post with a publish time reads Schedule. */
  status?: PostStatus;
  saveState?: SaveState;
  savedAt?: number | null;
  onRetrySave?: () => void;
  /** Pending until it settles; a rejection shows its message under the bar. */
  onPublish?: (draft: PostDraft) => Promise<unknown> | void;
  /** The model call, the same contract as the Writing assistant's respond. Without it the Assist tab is hidden. */
  assist?: RespondFn;
  /** The chips under the assistant's greeting. */
  suggestions?: WritingSuggestion[];
  assets?: MediaAsset[];
  assetsLoading?: boolean;
  onUpload?: (files: File[]) => void | Promise<unknown>;
  /** Tags the site already uses, offered while typing. */
  tagOptions?: string[];
  /** Adds an SEO tab and a live SEO score in the header. Pass the SEO panel. */
  seo?: ReactNode;
  /** Ghost text: the next words, asked for a moment after the person stops typing at the end. Tab takes it all, Ctrl or Cmd with Right one word, Esc drops it. */
  suggestNext?: (text: string, ctx: { signal: AbortSignal }) => Promise<string | null>;
  /** The co-writer: type / on a new line for Continue writing, Summarise, Change tone and Translate. */
  aiCommand?: (command: AiCommand, ctx: { text: string; signal: AbortSignal }) => Promise<string>;
  aiName?: string;
  /** Opens the page with the co-writer already at work. */
  defaultRun?: { command: AiCommand; original?: string };
  /** Underlines sentences over 32 words and words written twice. */
  underlines?: boolean;
  /** Publish first opens a checklist (SEO score, alt text, publish time) and publishes from there. */
  preflight?: boolean;
  /** Fixes the clock for "Saved 2m ago", for tests and screenshots. */
  now?: number;
  className?: string;
}

type TabId = "write" | "details" | "assist" | "seo";

const messageOf = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

const fmtWhen = (ts: number) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(ts);

interface Run {
  command: AiCommand;
  original?: string;
  phase: "writing" | "review" | "error";
  text: string;
  error?: string;
}

export function PostEditor({
  draft,
  onDraftChange,
  status = "draft",
  saveState = "idle",
  savedAt = null,
  onRetrySave,
  onPublish,
  assist,
  suggestions = DEFAULT_SUGGESTIONS,
  assets = [],
  assetsLoading = false,
  onUpload,
  tagOptions,
  seo,
  suggestNext,
  aiCommand,
  aiName = "Margin",
  defaultRun,
  underlines = false,
  preflight = false,
  now: nowProp,
  className,
}: PostEditorProps) {
  const root = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(false);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const on = () => setWide(el.clientWidth >= 900);
    on();
    const ro = new ResizeObserver(on);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const [tab, setTab] = useState<TabId>("write");
  const [side, setSide] = useState<Exclude<TabId, "write">>("details");
  const [selection, setSelection] = useState("");
  const body = useRef<PostBodyHandle>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [tagDraft, setTagDraft] = useState("");
  const slugTouched = useRef(draft.slug !== "" && draft.slug !== slugify(draft.title));
  const draftRef = useRef(draft);
  // Before paint: a key pressed right after a draft from the app must build on that draft.
  useLayoutEffect(() => {
    draftRef.current = draft;
  });
  const update = (patch: Partial<PostDraft>) => onDraftChange({ ...draftRef.current, ...patch });

  // Clock for "Saved 2m ago".
  const [tick, setTick] = useState<number | null>(null);
  // Date.now() is read after mount so the server render matches.
  useEffect(() => setTick(Date.now()), []);
  useEffect(() => {
    if (nowProp !== undefined || saveState !== "saved") return;
    const t = setInterval(() => setTick(Date.now()), 30_000);
    return () => clearInterval(t);
  }, [nowProp, saveState]);
  const clock = nowProp ?? tick;

  // Publish.
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const blocker = publishBlocker(draft);
  const label = publishLabel(status, draft.scheduledAt);
  const checks = seoChecks({ title: draft.title, description: draft.description, slug: draft.slug, body: draft.body, hasCover: !!draft.cover, coverAlt: draft.cover?.alt });
  const score = seoScore(checks);
  const altCheck = checks.find((c) => c.id === "alt")!;
  const publish = async () => {
    if (!onPublish || blocker) return;
    setPublishing(true);
    setPublishError(null);
    try {
      await onPublish(draft);
      setChecking(false);
    } catch (e) {
      setChecking(false);
      setPublishError(messageOf(e, "Could not publish."));
    } finally {
      setPublishing(false);
    }
  };

  // The co-writer.
  const [run, setRun] = useState<Run | null>(defaultRun ? { command: defaultRun.command, original: defaultRun.original, phase: "writing", text: "" } : null);
  const runCtl = useRef<AbortController | null>(null);
  const startRun = useCallback(
    async (command: AiCommand, original?: string) => {
      runCtl.current?.abort();
      const ctl = (runCtl.current = new AbortController());
      setRun({ command, original, phase: "writing", text: "" });
      try {
        const answer = aiCommand ? await aiCommand(command, { text: original ?? draftRef.current.body, signal: ctl.signal }) : "";
        if (ctl.signal.aborted) return;
        // Written out token by token.
        const parts = tokensOf(answer);
        let shown = "";
        for (const p of parts) {
          if (ctl.signal.aborted) return;
          shown += p;
          setRun((r) => (r ? { ...r, text: shown } : r));
          await new Promise((res) => setTimeout(res, 28));
        }
        if (!ctl.signal.aborted) setRun((r) => (r ? { ...r, phase: "review", text: answer } : r));
      } catch (e) {
        if (!ctl.signal.aborted) setRun((r) => (r ? { ...r, phase: "error", error: messageOf(e, "The co-writer did not answer.") } : r));
      }
    },
    [aiCommand],
  );
  const started = useRef(false);
  useEffect(() => {
    if (defaultRun && !started.current && aiCommand) {
      started.current = true;
      startRun(defaultRun.command, defaultRun.original);
    }
    return () => runCtl.current?.abort();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const acceptRun = () => {
    if (!run) return;
    const next = run.original ? draft.body.replace(run.original, () => run.text) : `${draft.body.trimEnd()}${draft.body.trim() ? "\n\n" : ""}${run.text}`;
    update({ body: next });
    setRun(null);
  };

  const hasAssist = !!assist;
  const tabs: { value: TabId; label: string }[] = [
    { value: "write", label: "Write" },
    { value: "details", label: "Details" },
    ...(hasAssist ? [{ value: "assist" as TabId, label: "Assist" }] : []),
    ...(seo ? [{ value: "seo" as TabId, label: "SEO" }] : []),
  ];
  const current = wide ? "write" : tab;
  const sideTabs = tabs.filter((t) => t.value !== "write");
  const sideCurrent = sideTabs.some((t) => t.value === side) ? side : "details";

  const saveLine = (
    <p data-save={saveState} role="status" aria-live="polite" className={cn("flex items-center gap-1.5 text-[12.5px]", saveState === "error" ? "text-red-700 dark:text-red-300" : "text-muted-foreground")}>
      {saveState === "idle" && "No changes yet"}
      {saveState === "saving" && "Saving…"}
      {saveState === "saved" && (!savedAt ? "Saved just now" : clock === null ? "Saved" : `Saved ${ago(savedAt, clock)}`)}
      {saveState === "error" && (
        <>
          Not saved
          <button type="button" onClick={onRetrySave} className={cn("rounded px-1 font-medium underline underline-offset-2", focusRing)}>
            Retry
          </button>
        </>
      )}
    </p>
  );

  const writePanel = (
    <div className="flex min-w-0 flex-col gap-3 p-4 sm:p-6">
      <input
        aria-label="Title"
        placeholder="Post title"
        value={draft.title}
        onChange={(e) => {
          const title = e.target.value;
          update({ title, ...(slugTouched.current ? {} : { slug: slugify(title) }) });
        }}
        className={cn("w-full min-w-0 rounded-lg bg-transparent text-[22px] leading-tight font-semibold tracking-tight text-foreground outline-none placeholder:text-muted-foreground/60", focusRing)}
      />
      <PostEditorBody
        ref={body}
        value={draft.body}
        onChange={(md) => update({ body: md })}
        underlines={underlines}
        suggestNext={suggestNext}
        onSelectionChange={setSelection}
        commandsEnabled={!!aiCommand}
        onCommand={(c) => startRun(c)}
      />
      {run && (
        <section aria-label={`${aiName} is writing`} className="flex animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)_both] flex-col gap-2 rounded-xl border bg-background p-3 text-[13.5px] motion-reduce:animate-none">
          <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
            <span className="font-medium text-foreground">{aiName}</span>
            <span>{AI_COMMANDS.find((c) => c.id === run.command)?.label}</span>
            {run.phase === "writing" && <span role="status">Writing…</span>}
          </div>
          {run.original && <p className="leading-relaxed text-red-700/85 line-through decoration-red-500/45 dark:text-red-300">{run.original}</p>}
          {run.text && <p className="leading-relaxed text-emerald-800 shadow-[inset_0_-1.5px_0_rgb(16_185_129/0.4)] dark:text-emerald-300">{run.text}</p>}
          {run.phase === "error" && (
            <p role="alert" className="text-red-700 dark:text-red-300">
              {run.error}
            </p>
          )}
          <div className="flex gap-2">
            {run.phase === "review" && (
              <Button size="sm" onClick={acceptRun}>
                Accept
              </Button>
            )}
            {run.phase === "error" && (
              <Button size="sm" variant="secondary" onClick={() => startRun(run.command, run.original)}>
                Retry
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => { runCtl.current?.abort(); setRun(null); }}>
              {run.phase === "review" ? "Reject" : "Cancel"}
            </Button>
          </div>
        </section>
      )}
    </div>
  );

  const detailsPanel = (
    <div className="flex flex-col gap-5 px-5 py-4">
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-medium">Cover</span>
        {draft.cover ? (
          <>
            <div className="aspect-video w-full overflow-hidden rounded-xl bg-muted ring-1 ring-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={draft.cover.url} alt={draft.cover.alt ?? ""} className="size-full object-cover" />
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => setPickerOpen(true)}>
                Change
              </Button>
              <Button size="sm" variant="ghost" onClick={() => update({ cover: null })}>
                Remove
              </Button>
            </div>
          </>
        ) : (
          <div>
            <Button size="sm" variant="secondary" onClick={() => setPickerOpen(true)}>
              Choose a cover
            </Button>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-[13px] font-medium" htmlFor="pe-slug">
          Slug
        </label>
        <Input
          id="pe-slug"
          prefix="/"
          className="[&_input]:font-mono"
          value={draft.slug}
          onChange={(e) => {
            slugTouched.current = true;
            update({ slug: e.target.value });
          }}
        />
        <p className="text-[12px] text-muted-foreground">Lowercase words joined by hyphens, up to 60 characters.</p>
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-[13px] font-medium" htmlFor="pe-description">
          Description
        </label>
        <Textarea id="pe-description" minRows={2} count="characters" limit={160} value={draft.description} onChange={(e) => update({ description: e.target.value })} />
        <p className="text-[12px] text-muted-foreground">Shown under the title in search results.</p>
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-[13px] font-medium" htmlFor="pe-tags">
          Tags
        </label>
        <Input
          id="pe-tags"
          list={tagOptions ? "pe-tag-options" : undefined}
          placeholder="Add a tag, press Enter"
          value={tagDraft}
          onChange={(e) => setTagDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            const t = tagDraft.trim().toLowerCase();
            if (t && !draft.tags.includes(t)) update({ tags: [...draft.tags, t] });
            setTagDraft("");
          }}
        />
        {tagOptions && (
          <datalist id="pe-tag-options">
            {tagOptions.filter((t) => !draft.tags.includes(t)).map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        )}
        {draft.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {draft.tags.map((t) => (
              <Tag key={t} onRemove={() => update({ tags: draft.tags.filter((x) => x !== t) })}>
                {t}
              </Tag>
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-medium">
          Publish time <span className="font-normal text-muted-foreground">Optional</span>
        </span>
        <DatePicker time quickPicks={false} clearable aria-label="Publish time" placeholder="Choose a time" value={draft.scheduledAt ? new Date(draft.scheduledAt) : null} onValueChange={(d) => update({ scheduledAt: d ? d.getTime() : null })} />
        <p className="text-[12px] text-muted-foreground">Empty means it goes live when you press Publish.</p>
      </div>
    </div>
  );

  const assistPanel = assist && (
    <div className="px-5 py-4">
      <PostAssist assist={assist} suggestions={suggestions} aiName={aiName} selection={selection} body={draft.body} onBodyChange={(md) => update({ body: md })} />
    </div>
  );

  const panelFor = (id: string) => (id === "details" ? detailsPanel : id === "assist" ? assistPanel : id === "seo" ? <div className="px-5 py-4">{seo}</div> : null);

  return (
    <div ref={root} data-slot="post-editor" className={cn("@container/editor flex min-w-0 flex-col rounded-2xl border bg-card text-card-foreground", className)}>
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-t-2xl border-b bg-card/90 px-4 py-2.5 backdrop-blur">
        <Badge size="sm" dot tone={STATUS_META[status].tone}>
          {STATUS_META[status].label}
        </Badge>
        {seo && (
          <button
            type="button"
            aria-label={`SEO score ${score} out of 100. Open the SEO tab`}
            onClick={() => (wide ? setSide("seo") : setTab("seo"))}
            className={cn("inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 text-[12.5px] text-muted-foreground hover:text-foreground", focusRing)}
          >
            <ScoreRing score={score} size={20} stroke={2.5} showValue={false} label={`SEO score ${score}`} />
            <span className="tabular-nums">SEO {score}</span>
          </button>
        )}
        {saveLine}
        <div className="ml-auto flex items-center gap-2">
          {blocker && <span className="text-[12.5px] text-muted-foreground">{blocker}</span>}
          <Button size="sm" disabled={!!blocker || publishing || !onPublish} loading={publishing && !checking} onClick={() => (preflight ? setChecking(true) : publish())}>
            {label}
          </Button>
        </div>
        {publishError && (
          <p role="alert" className="basis-full text-[12.5px] text-red-700 dark:text-red-300">
            {publishError}
          </p>
        )}
      </header>

      {!wide && (
        <div className="px-4 pt-3">
          <SegmentedControl size="sm" role="tablist" aria-label="Editor sections" value={tab} onValueChange={(v) => setTab(v as TabId)} options={tabs.map((t) => ({ value: t.value, label: t.label }))} />
        </div>
      )}
      {wide ? (
        <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_22rem] divide-x">
          {writePanel}
          <div className="flex min-w-0 flex-col gap-3 py-3">
            <div className="px-5">
              <SegmentedControl size="sm" role="tablist" aria-label="Side panel" value={sideCurrent} onValueChange={(v) => setSide(v as Exclude<TabId, "write">)} options={sideTabs.map((t) => ({ value: t.value, label: t.label }))} />
            </div>
            {panelFor(sideCurrent)}
          </div>
        </div>
      ) : (
        <div className="grid min-w-0 gap-0">{current === "write" ? writePanel : panelFor(current)}</div>
      )}

      <MediaPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        assets={assets}
        kind="image"
        selectedId={draft.cover?.id ?? null}
        loading={assetsLoading}
        onUpload={onUpload}
        title="Choose a cover image"
        onPick={(a) => update({ cover: a })}
      />
      <Dialog
        open={checking}
        onOpenChange={(v) => !publishing && setChecking(v)}
        size="sm"
        title="Before you publish"
        description="A last look at the things readers and search engines notice."
        footer={
          <>
            <Button variant="secondary" disabled={publishing} onClick={() => setChecking(false)}>
              Keep editing
            </Button>
            <Button loading={publishing} onClick={publish}>
              {label}
            </Button>
          </>
        }
      >
        <ul className="flex flex-col gap-3" aria-label="Pre-flight checks">
          {[
            { id: "seo", name: "Search and sharing", detail: `SEO score ${score}`, ok: score >= 80 },
            { id: "alt", name: "Alt text", detail: altCheck.level === "pass" ? "Every image is described" : altCheck.detail, ok: altCheck.level !== "fail" },
            { id: "time", name: "When it goes out", detail: draft.scheduledAt ? fmtWhen(draft.scheduledAt) : "Right away", ok: true },
          ].map((c) => (
            <li key={c.id} className="flex items-start gap-2.5">
              <span role="img" aria-label={c.ok ? "Passed" : "To improve"} className={cn("mt-1 grid size-4 flex-none place-items-center rounded-full text-[10px] font-semibold", c.ok ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/18 text-amber-800 dark:text-amber-300")}>
                {c.ok ? "✓" : "!"}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium">{c.name}</span>
                <span className="block text-[12.5px] text-muted-foreground">{c.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </Dialog>
    </div>
  );
}

export default PostEditor;
