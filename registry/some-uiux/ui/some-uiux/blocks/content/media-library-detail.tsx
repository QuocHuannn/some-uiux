"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { formatBytes } from "@/components/ui/some-uiux/file-drop-utils";
import { Input } from "@/components/ui/some-uiux/input";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Tag } from "@/components/ui/some-uiux/tag";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { ALT_DEFAULT_HINT, KIND_LABEL, altHint, aspectStyle, clamp01, formatDate, pct, type MediaAsset } from "./media-library-utils";

export interface MediaDetailHandlers {
  onDelete?: (id: string) => void | Promise<unknown>;
  onAltChange?: (id: string, alt: string) => void | Promise<unknown>;
  onGenerateAlt?: (asset: MediaAsset, signal?: AbortSignal) => Promise<string>;
  onCopyUrl?: (asset: MediaAsset) => void | Promise<unknown>;
  onSuggestTags?: (asset: MediaAsset, signal?: AbortSignal) => Promise<string[]>;
  onTagsChange?: (id: string, tags: string[]) => void | Promise<unknown>;
  onFocalChange?: (id: string, focal: { x: number; y: number }) => void | Promise<unknown>;
}

const messageOf = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);
const isAbort = (e: unknown) => e instanceof DOMException && e.name === "AbortError";

const PHONE = "(max-width: 639px)";
const subscribePhone = (on: () => void) => {
  const mq = window.matchMedia(PHONE);
  mq.addEventListener("change", on);
  return () => mq.removeEventListener("change", on);
};
const useIsPhone = () =>
  useSyncExternalStore(
    subscribePhone,
    () => window.matchMedia(PHONE).matches,
    () => false,
  );

/* ── Focal point ── */

function FocalEditor({ asset, onSave }: { asset: MediaAsset; onSave: (f: { x: number; y: number }) => Promise<void> }) {
  const start = asset.focal ?? { x: 0.5, y: 0.5 };
  const [focal, setFocal] = useState(start);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A saved point (or one set elsewhere) moves the handle there. Compared as text: a new object with the same point is no change.
  const saved = `${start.x} ${start.y}`;
  const [lastSaved, setLastSaved] = useState(saved);
  if (saved !== lastSaved) {
    setLastSaved(saved);
    setFocal(start);
  }
  const box = useRef<HTMLDivElement>(null);
  const dirty = pct(focal.x) !== pct(start.x) || pct(focal.y) !== pct(start.y);
  const ratio = asset.width && asset.height ? `${asset.width} / ${asset.height}` : "3 / 2";

  const fromPointer = (e: PointerEvent) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    setFocal({ x: clamp01((e.clientX - r.left) / r.width), y: clamp01((e.clientY - r.top) / r.height) });
  };
  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 0.1 : 0.02;
    const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (e.key === "Home") {
      e.preventDefault();
      setFocal({ x: 0.5, y: 0.5 });
    } else if (d[e.key]) {
      e.preventDefault();
      setFocal((f) => ({ x: clamp01(f.x + d[e.key][0]), y: clamp01(f.y + d[e.key][1]) }));
    }
  };
  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave(focal);
    } catch (e) {
      setError(messageOf(e, "Could not save the focal point."));
    } finally {
      setSaving(false);
    }
  };
  const crops: { label: string; box: string }[] = [
    { label: "16:9", box: "aspect-video w-32" },
    { label: "1:1", box: "aspect-square w-[4.5rem]" },
    { label: "Social card", box: "aspect-[1.91/1] w-36" },
  ];
  return (
    <section aria-label="Focal point" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium">Focal point</span>
        <span className="text-[12px] text-muted-foreground tabular-nums" role="status" aria-live="polite">
          {pct(focal.x)}% across, {pct(focal.y)}% down
        </span>
      </div>
      <div
        ref={box}
        className="relative w-full touch-none overflow-hidden rounded-xl bg-muted"
        style={{ aspectRatio: ratio }}
        onPointerDown={(e) => {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          fromPointer(e);
        }}
        onPointerMove={(e) => e.buttons === 1 && fromPointer(e)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset.url} alt="" draggable={false} className="size-full object-cover" />
        <button
          type="button"
          onKeyDown={onKey}
          aria-label={`Focal point, ${pct(focal.x)}% across, ${pct(focal.y)}% down. Arrow keys move it, Shift moves it faster, Home centres it.`}
          className={cn("absolute size-8 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.35),0_2px_6px_rgb(0_0_0/0.3)]", focusRing)}
          style={{ left: `${focal.x * 100}%`, top: `${focal.y * 100}%` }}
        >
          <span aria-hidden className="absolute top-1/2 left-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
        </button>
      </div>
      <div className="flex items-end gap-2">
        {crops.map((c) => (
          <figure key={c.label} className="flex flex-col gap-1">
            <div className={cn("overflow-hidden rounded-lg bg-muted", c.box)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset.url} alt="" className="size-full object-cover" style={aspectStyle(focal)} />
            </div>
            <figcaption className="text-[11.5px] text-muted-foreground">{c.label}</figcaption>
          </figure>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" disabled={!dirty} loading={saving} onClick={save}>
          Save focal point
        </Button>
        {error && (
          <span role="alert" className="text-[12px] text-red-700 dark:text-red-300">
            {error}
          </span>
        )}
      </div>
    </section>
  );
}

/* ── Alt text ── */

function AltSection({ asset, h, announce }: { asset: MediaAsset; h: MediaDetailHandlers; announce: (s: string) => void }) {
  const saved = asset.alt ?? "";
  const [text, setText] = useState(saved);
  const [ai, setAi] = useState<{ before: string } | null>(null);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [undo, setUndo] = useState<string | null>(null);
  const ctl = useRef<AbortController | null>(null);
  const typed = useRef(false);
  // New alt text on the file (a save here, or a change elsewhere) replaces what is in the box.
  const [lastSaved, setLastSaved] = useState(saved);
  if (saved !== lastSaved) {
    setLastSaved(saved);
    setText(saved);
    setAi(null);
    setGenerating(false);
    setGenError(null);
    setSaveError(null);
  }
  useEffect(() => {
    typed.current = false;
    return () => ctl.current?.abort();
  }, [saved]);
  const id = `alt-${asset.id}`;

  const generate = async () => {
    if (!h.onGenerateAlt) return;
    ctl.current?.abort();
    const c = (ctl.current = new AbortController());
    setGenerating(true);
    setGenError(null);
    typed.current = false;
    const before = ai ? ai.before : text;
    try {
      const draft = await h.onGenerateAlt(asset, c.signal);
      if (c.signal.aborted) return;
      // A late answer never replaces what the person typed in the meantime.
      if (typed.current) return;
      setAi({ before });
      setText(draft);
      announce("The AI wrote a draft. Read it, edit it, then accept.");
    } catch (e) {
      if (c.signal.aborted || isAbort(e)) return;
      setGenError(messageOf(e, "Could not write a draft."));
    } finally {
      if (!c.signal.aborted) setGenerating(false);
    }
  };
  const persist = async (value: string, from: "accept" | "save" | "undo") => {
    if (!h.onAltChange) return;
    setSaving(true);
    setSaveError(null);
    try {
      await h.onAltChange(asset.id, value);
      if (from === "accept") setUndo(ai?.before ?? saved);
      if (from === "undo") setUndo(null);
      setAi(null);
      announce(from === "undo" ? "Alt text restored." : "Alt text saved.");
    } catch (e) {
      setSaveError(messageOf(e, "Could not save the alt text."));
    } finally {
      setSaving(false);
    }
  };
  const hint = altHint(text);
  const dirty = text !== saved;

  return (
    <section aria-label="Alt text" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[13px] font-medium" htmlFor={id}>
          Alt text
        </label>
        {ai && <Badge tone="accent" size="sm">AI draft</Badge>}
      </div>
      <Textarea
        id={id}
        aria-describedby={`${id}-hint`}
        minRows={2}
        resize="none"
        value={text}
        placeholder="Describe what the image shows"
        onChange={(e) => {
          typed.current = true;
          setText(e.target.value);
        }}
      />
      <p id={`${id}-hint`} className="text-[12px] leading-snug text-muted-foreground">
        {ai ? "Drafted by AI. Read it, edit it, then accept." : ALT_DEFAULT_HINT}
      </p>
      <div role="status" aria-live="polite" className={cn("text-[12px]", hint?.level === "warn" ? "text-amber-800 dark:text-amber-300" : "text-muted-foreground", !hint && "empty:hidden")}>
        {text && hint ? hint.text : text === "" && dirty ? hint?.text : null}
      </div>
      {(genError || saveError) && (
        <p role="alert" className="flex flex-wrap items-center gap-2 text-[12px] text-red-700 dark:text-red-300">
          {genError ?? saveError}
          {genError && (
            <Button size="xs" variant="secondary" onClick={generate}>
              Retry
            </Button>
          )}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {ai ? (
          <>
            <Button size="sm" variant="secondary" loading={generating} onClick={generate}>
              Write again
            </Button>
            <Button size="sm" loading={saving} onClick={() => persist(text, "accept")}>
              Accept
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setText(ai.before);
                setAi(null);
              }}
            >
              Discard
            </Button>
          </>
        ) : (
          <>
            {h.onGenerateAlt && (
              <Button size="sm" variant="secondary" loading={generating} onClick={generate}>
                Write with AI
              </Button>
            )}
            {h.onAltChange && (
              <Button size="sm" variant="secondary" disabled={!dirty} loading={saving} onClick={() => persist(text, "save")}>
                Save
              </Button>
            )}
            {undo !== null && (
              <Button size="sm" variant="ghost" onClick={() => persist(undo, "undo")}>
                Undo
              </Button>
            )}
          </>
        )}
      </div>
    </section>
  );
}

/* ── Tags ── */

function TagsSection({ asset, h, announce }: { asset: MediaAsset; h: MediaDetailHandlers; announce: (s: string) => void }) {
  const [tags, setTags] = useState(asset.tags ?? []);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [suggest, setSuggest] = useState<{ phase: "loading" } | { phase: "ready"; items: string[] } | { phase: "error"; message: string } | null>(null);
  const [asked, setAsked] = useState(false);
  const ctl = useRef<AbortController | null>(null);
  const [lastSaved, setLastSaved] = useState(asset.tags);
  if (asset.tags !== lastSaved) {
    setLastSaved(asset.tags);
    setTags(asset.tags ?? []);
  }
  useEffect(() => () => ctl.current?.abort(), []);
  const editable = !!h.onTagsChange;

  const commit = async (next: string[]) => {
    const previous = tags;
    setTags(next);
    setError(null);
    try {
      await h.onTagsChange?.(asset.id, next);
    } catch (e) {
      setTags(previous);
      setError(messageOf(e, "Could not save the tags."));
    }
  };
  const add = (names: string[]) => {
    const fresh = names.map((n) => n.trim().toLowerCase()).filter((n) => n && !tags.includes(n));
    if (fresh.length) commit([...tags, ...new Set(fresh)]);
  };
  const ask = async () => {
    if (!h.onSuggestTags) return;
    ctl.current?.abort();
    const c = (ctl.current = new AbortController());
    setSuggest({ phase: "loading" });
    setAsked(true);
    try {
      const items = (await h.onSuggestTags(asset, c.signal)).filter((t) => !tags.includes(t));
      if (c.signal.aborted) return;
      setSuggest({ phase: "ready", items });
    } catch (e) {
      if (c.signal.aborted || isAbort(e)) return;
      setSuggest({ phase: "error", message: messageOf(e, "Could not suggest tags.") });
    }
  };
  if (!editable && tags.length === 0) return null;
  const shown = suggest?.phase === "ready" ? suggest.items.filter((t) => !tags.includes(t)) : [];

  return (
    <section aria-label="Tags" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium">Tags</span>
        {h.onSuggestTags && editable && (
          <Button size="xs" variant="secondary" loading={suggest?.phase === "loading"} onClick={ask}>
            {asked ? "Suggest again" : "Suggest tags"}
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <div aria-label="Tags" role="list" className="flex min-w-0 flex-wrap items-center gap-1.5">
          {tags.map((t) => (
            <span role="listitem" key={t}>
              <Tag size="md" onRemove={editable ? () => commit(tags.filter((x) => x !== t)) : undefined}>
                {t}
              </Tag>
            </span>
          ))}
        </div>
      </div>
      {editable && (
        <Input
          aria-label="Add a tag"
          placeholder="Add a tag and press Enter"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && draft.trim()) {
              e.preventDefault();
              add([draft]);
              setDraft("");
            }
          }}
        />
      )}
      {suggest?.phase === "ready" && (
        <div className="flex flex-wrap items-center gap-1.5 animate-[su-fade-in_var(--su-dur-fast)_var(--su-ease-out)_both] motion-reduce:animate-none">
          {shown.length === 0 ? (
            <span className="text-[12px] text-muted-foreground">Nothing new to suggest.</span>
          ) : (
            shown.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  add([t]);
                  announce(`Added ${t}.`);
                }}
                className={cn("inline-flex h-6 items-center gap-1 rounded-[7px] border border-dashed border-border px-2 text-[12px] text-foreground/90 hover:bg-muted/60", focusRing)}
              >
                <span aria-hidden>+</span> {t}
              </button>
            ))
          )}
          {shown.length > 1 && (
            <Button size="xs" variant="quiet" onClick={() => add(shown)}>
              Add all
            </Button>
          )}
          <Button size="xs" variant="quiet" onClick={() => setSuggest(null)}>
            Dismiss
          </Button>
        </div>
      )}
      <div role="status" aria-live="polite" className="text-[12px] empty:hidden">
        {error && <span className="text-red-700 dark:text-red-300">{error}</span>}
        {suggest?.phase === "error" && <span className="text-red-700 dark:text-red-300">{suggest.message}</span>}
      </div>
    </section>
  );
}

/* ── The sheet ── */

export function MediaDetail({ asset, open, onOpenChange, usageCount, ...h }: { asset: MediaAsset | null; open: boolean; onOpenChange: (open: boolean) => void; usageCount?: number } & MediaDetailHandlers) {
  const phone = useIsPhone();
  const [announcement, setAnnouncement] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // The last file stays on the sheet while it slides out.
  const [last, setLast] = useState(asset);
  if (asset && asset !== last) setLast(asset);
  const a = asset ?? last;
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);
  if (!a) return null;

  const copy = async () => {
    try {
      if (h.onCopyUrl) await h.onCopyUrl(a);
      else await navigator.clipboard.writeText(a.url);
      setCopied(true);
      setAnnouncement("URL copied.");
    } catch {
      setAnnouncement("Could not copy the URL.");
    }
  };
  const remove = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await h.onDelete?.(a.id);
      setConfirming(false);
      onOpenChange(false);
    } catch (e) {
      setDeleteError(messageOf(e, "Could not delete the file."));
    } finally {
      setDeleting(false);
    }
  };
  const usage = a.usage ?? usageCount ?? 0;
  const dims = a.width && a.height ? `${a.width} x ${a.height}` : null;
  const rows: [string, string][] = [
    ["Type", KIND_LABEL[a.kind]],
    ["Size", formatBytes(a.size)],
    ...(dims ? ([["Dimensions", dims]] as [string, string][]) : []),
    ["Updated", formatDate(a.updatedAt)],
    ["Usage", usage ? `Used in ${usage} ${usage === 1 ? "post" : "posts"}` : "Not used yet"],
  ];

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange} side={phone ? "bottom" : "right"} title={a.name} className="w-[min(25rem,calc(100vw-3rem))] max-sm:w-full">
        <div className="flex flex-col gap-5">
          {/* The sheet stays mounted between files: the key gives each file its own drafts, errors and Undo. */}
          {a.kind === "image" && h.onFocalChange && <FocalEditor key={`focal-${a.id}`} asset={a} onSave={async (f) => void (await h.onFocalChange?.(a.id, f))} />}
          {!(a.kind === "image" && h.onFocalChange) && (
            <div className="grid aspect-video place-items-center overflow-hidden rounded-xl bg-muted text-muted-foreground [&_svg]:size-8">
              {a.kind === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.url} alt="" className="size-full object-contain" />
              ) : (
                <KindGlyph kind={a.kind} />
              )}
            </div>
          )}
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-[13px]">
            {rows.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="min-w-0 truncate text-right sm:text-left">{v}</dd>
              </div>
            ))}
          </dl>
          {a.kind === "image" && <AltSection key={`alt-${a.id}`} asset={a} h={h} announce={setAnnouncement} />}
          <TagsSection key={`tags-${a.id}`} asset={a} h={h} announce={setAnnouncement} />
          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-medium">URL</span>
            <Input
              aria-label="URL"
              readOnly
              value={a.url}
              trailing={
                <Button size="xs" variant="ghost" aria-label="Copy URL" onClick={copy}>
                  {copied ? "Copied" : "Copy"}
                </Button>
              }
            />
          </div>
          {h.onDelete && (
            <div className="border-t pt-4">
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  setDeleteError(null);
                  setConfirming(true);
                }}
              >
                Delete
              </Button>
            </div>
          )}
          <p role="status" aria-live="polite" className="sr-only">
            {announcement}
          </p>
        </div>
      </Sheet>
      <Dialog
        open={confirming}
        onOpenChange={(v) => !deleting && setConfirming(v)}
        size="sm"
        title={`Delete ${a.name}?`}
        description={usage ? `It is used in ${usage} ${usage === 1 ? "post" : "posts"}. Deleting it will break ${usage === 1 ? "the image in that post" : "the image in those posts"}. This cannot be undone.` : "It is not used in any post. This cannot be undone."}
        footer={
          <>
            <Button variant="secondary" disabled={deleting} onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button variant="destructive" loading={deleting} onClick={remove}>
              Delete
            </Button>
          </>
        }
      >
        {deleteError && (
          <p role="alert" className="pb-2 text-red-700 dark:text-red-300">
            {deleteError}
          </p>
        )}
      </Dialog>
    </>
  );
}

export function KindGlyph({ kind }: { kind: MediaAsset["kind"] }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {kind === "audio" && <path d="M3 6.5v3M6 4.5v7M9 6v4M12 5v6" />}
      {kind === "video" && (
        <>
          <rect x="2.5" y="3.5" width="11" height="9" rx="2" />
          <path d="M6.8 6.2v3.6L10 8z" />
        </>
      )}
      {kind === "document" && <path d="M4.5 2.5h4.8l2.7 2.7v8.3h-7.5zM9 2.5v3h3M6 8.5h4M6 11h4" />}
      {kind === "image" && <path d="M2.5 4.5h11v7h-11zM5.5 9.5l2-2 2 2 1-1 2 2" />}
    </svg>
  );
}
