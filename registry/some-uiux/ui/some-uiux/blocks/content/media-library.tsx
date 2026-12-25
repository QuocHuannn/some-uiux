"use client";
/** @registry name="media-library" type="block" title="Media Library" description="The images and files of a content site in one place: search, filters, upload, AI alt text that the person accepts, tags, a focal point, and what a delete would break. Also the picker a post editor opens for a cover image." */

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { FileDrop, formatBytes, rejectionText, type FileRejection } from "@/components/ui/some-uiux/file-drop";
import { FilterChips, type FilterValue } from "@/components/ui/some-uiux/filter-chips";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { KindGlyph, MediaDetail, type MediaDetailHandlers } from "./media-library-detail";
import { KIND_LABEL, allTags, formatDate, hasNoAlt, matchesAsset, tileLabel, type MediaAsset, type MediaFilters, type MediaKind } from "./media-library-utils";

export type { MediaAsset, MediaKind } from "./media-library-utils";

export type MediaView = "grid" | "list";
export type MediaMode = "manage" | "pick";

export interface MediaLibraryProps extends MediaDetailHandlers {
  /** Everything in the library. */
  assets: MediaAsset[];
  /** manage opens a detail sheet on click. pick selects a tile and shows a Choose button; Enter or a double click returns it. */
  mode?: MediaMode;
  /** The person chose an asset in pick mode. */
  onPick?: (asset: MediaAsset) => void;
  /** Adds the Upload button. Called with the files that passed accept and maxSize. A rejection shows an error in the dialog. */
  onUpload?: (files: File[]) => void | Promise<unknown>;
  /** Limits for the upload, with the same syntax as an input. */
  accept?: string;
  maxSize?: number;
  /** Receives the refused files and the reason. */
  onReject?: (rejections: FileRejection[]) => void;
  /** Adds the Describe toggle: search by what is in the picture. Called 400ms after typing stops; best hit first; the signal aborts when the person types on. */
  onSmartSearch?: (query: string, signal: AbortSignal) => Promise<{ id: string; reason?: string }[]>;
  view?: MediaView;
  defaultView?: MediaView;
  onViewChange?: (view: MediaView) => void;
  selectedId?: string | null;
  defaultSelectedId?: string | null;
  onSelectedChange?: (id: string | null) => void;
  /** Limits the library to these kinds. */
  kinds?: MediaKind[];
  /** Shows skeleton tiles. */
  loading?: boolean;
  className?: string;
}

function useControlled<T>(value: T | undefined, initial: T, onChange?: (v: T) => void) {
  const [own, setOwn] = useState(initial);
  const current = value !== undefined ? value : own;
  return [
    current,
    (v: T) => {
      if (value === undefined) setOwn(v);
      onChange?.(v);
    },
  ] as const;
}

const messageOf = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);
const isAbort = (e: unknown) => e instanceof DOMException && e.name === "AbortError";

const Glyph = ({ d, children }: { d?: string; children?: ReactNode }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {d ? <path d={d} /> : children}
  </svg>
);

const Thumb = ({ asset, className }: { asset: MediaAsset; className?: string }) => (
  <span aria-hidden className={cn("grid flex-none place-items-center overflow-hidden bg-muted text-muted-foreground [&_svg]:size-5", className)}>
    {asset.kind === "image" ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img alt="" loading="lazy" draggable={false} className="size-full object-cover" src={asset.url} style={asset.focal ? { objectPosition: `${asset.focal.x * 100}% ${asset.focal.y * 100}%` } : undefined} />
    ) : (
      <KindGlyph kind={asset.kind} />
    )}
  </span>
);

export function MediaLibrary({
  assets,
  mode = "manage",
  onPick,
  onUpload,
  accept,
  maxSize,
  onReject,
  onSmartSearch,
  view: viewProp,
  defaultView = "grid",
  onViewChange,
  selectedId: selectedProp,
  defaultSelectedId = null,
  onSelectedChange,
  kinds,
  loading = false,
  className,
  ...handlers
}: MediaLibraryProps) {
  const [view, setView] = useControlled<MediaView>(viewProp, defaultView, onViewChange);
  const [selectedId, setSelected] = useControlled<string | null>(selectedProp, defaultSelectedId, onSelectedChange);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<FilterValue>({});
  const [describe, setDescribe] = useState(false);
  const [hits, setHits] = useState<{ q: string; items: { id: string; reason?: string }[] } | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState("");
  const grid = useRef<HTMLUListElement>(null);

  const pool = useMemo(() => (kinds?.length ? assets.filter((a) => kinds.includes(a.kind)) : assets), [assets, kinds]);
  const tags = useMemo(() => allTags(pool), [pool]);

  const typed: MediaFilters = { kinds: (filters.type ?? []) as MediaKind[], alt: filters.alt ?? [], tags: filters.tag ?? [] };
  const smart = describe && !!onSmartSearch && query.trim().length > 0;
  const rank = useMemo(() => new Map((hits?.items ?? []).map((h, i) => [h.id, { i, reason: h.reason }])), [hits]);
  const visible = useMemo(() => {
    if (smart) {
      if (!hits) return [];
      return pool
        .filter((a) => rank.has(a.id) && matchesAsset(a, "", typed))
        .sort((a, b) => rank.get(a.id)!.i - rank.get(b.id)!.i);
    }
    return pool.filter((a) => matchesAsset(a, describe ? "" : query, typed));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, query, describe, smart, hits, rank, filters]);

  // A new question starts a search and clears the last error; leaving Describe drops the answer too.
  const question = smart ? query : null;
  const [lastQuestion, setLastQuestion] = useState<string | null>(null);
  if (question !== lastQuestion) {
    setLastQuestion(question);
    setSearching(question !== null);
    setSearchError(null);
    if (question === null) setHits(null);
  }

  // Describe: ask the search service 400ms after typing stops; an older answer is dropped.
  useEffect(() => {
    if (!smart || !onSmartSearch) return;
    const q = query.trim();
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const items = await onSmartSearch(q, ctl.signal);
        if (ctl.signal.aborted) return;
        setHits({ q, items });
      } catch (e) {
        if (ctl.signal.aborted || isAbort(e)) return;
        setSearchError(messageOf(e, "The search did not answer."));
      } finally {
        if (!ctl.signal.aborted) setSearching(false);
      }
    }, 400);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [smart, query]);

  const selected = pool.find((a) => a.id === selectedId) ?? null;
  const missing = pool.filter(hasNoAlt).length;
  const open = (a: MediaAsset) => {
    setSelected(a.id);
    if (mode === "manage") setDetailOpen(true);
  };
  const choose = (a: MediaAsset | null) => a && onPick?.(a);

  // One tab stop for the tiles; the arrows, Home and End move through them.
  const [roving, setRoving] = useState<string | null>(null);
  const tabId = visible.some((a) => a.id === roving) ? roving : (visible.find((a) => a.id === selectedId)?.id ?? visible[0]?.id);
  const onTileKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const keys = ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"];
    if (!keys.includes(e.key)) return;
    const list = grid.current;
    if (!list) return;
    const tiles = [...list.querySelectorAll<HTMLElement>("[data-tile]")];
    const i = tiles.findIndex((t) => t === document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const cols = view === "grid" ? Math.max(1, getComputedStyle(list).gridTemplateColumns.split(" ").length) : 1;
    const next = e.key === "Home" ? 0 : e.key === "End" ? tiles.length - 1 : Math.min(tiles.length - 1, Math.max(0, i + (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : e.key === "ArrowDown" ? cols : -cols)));
    tiles[next]?.focus();
    setRoving(tiles[next]?.dataset.id ?? null);
  };

  const upload = async (files: File[]) => {
    if (!onUpload) return;
    setUploading(true);
    setUploadError(null);
    try {
      await onUpload(files);
      setUploadOpen(false);
      setStatus(`Uploaded ${files.length} ${files.length === 1 ? "file" : "files"}.`);
    } catch (e) {
      setUploadError(messageOf(e, "The upload failed."));
    } finally {
      setUploading(false);
    }
  };
  const rejected = (r: FileRejection[]) => {
    onReject?.(r);
    setStatus(r.map((x) => `${x.file.name}: ${rejectionText(x)}`).join(" "));
  };

  const fields = [
    { id: "type", label: "Type", options: (["image", "video", "audio", "document"] as MediaKind[]).filter((k) => pool.some((a) => a.kind === k)).map((k) => ({ value: k, label: KIND_LABEL[k] })) },
    ...(pool.some((a) => a.kind === "image") ? [{ id: "alt", label: "Alt text", options: [{ value: "missing", label: "Missing" }, { value: "has", label: "Has alt text" }] }] : []),
    ...(tags.length ? [{ id: "tag", label: "Tag", options: tags.map((t) => ({ value: t, label: t })) }] : []),
  ];

  const countLine = loading
    ? "Loading files"
    : smart
      ? searchError
        ? searchError
        : searching && !hits
          ? "Searching"
          : `${visible.length} ${visible.length === 1 ? "match" : "matches"} for “${hits?.q ?? query.trim()}”`
      : describe && onSmartSearch
        ? "Describe what is in the picture, in a few words."
        : `${visible.length} ${visible.length === 1 ? "file" : "files"}${missing ? `, ${missing} without alt text` : ""}`;

  return (
    <section aria-label="Media library" className={cn("flex min-h-0 flex-col gap-3 text-[13px]", className)}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-48 flex-1">
          <Input
            type="search"
            aria-label="Search media"
            icon={<Glyph>
              <circle cx="7" cy="7" r="4.2" />
              <path d="m10.3 10.3 3 3" />
            </Glyph>}
            placeholder={describe && onSmartSearch ? "Describe it: people around a table" : handlersHaveTags(handlers) ? "Search by name, alt text or tag" : "Search by name or alt text"}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            trailing={
              onSmartSearch ? (
                <span className="flex items-center gap-1.5">
                  {searching && <Spinner className="size-3.5" label="Searching" />}
                  <button
                    type="button"
                    aria-pressed={describe}
                    onClick={() => setDescribe((v) => !v)}
                    className={cn("inline-flex h-6 items-center gap-1 rounded-[7px] px-2 text-[12.5px] font-medium transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", describe ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground", focusRing)}
                  >
                    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden className="size-3.5">
                      <path d="M6.5 2.5 7.7 6l3.5 1.2-3.5 1.2-1.2 3.5-1.2-3.5L2 7.2 5.3 6zM12 9.5l.6 1.7 1.7.6-1.7.6-.6 1.7-.6-1.7-1.7-.6 1.7-.6z" />
                    </svg>
                    Describe
                  </button>
                </span>
              ) : undefined
            }
          />
        </div>
        <SegmentedControl
          aria-label="View"
          value={view}
          onValueChange={(v) => setView(v as MediaView)}
          options={[
            {
              value: "grid",
              icon: (
                <Glyph>
                  <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" />
                  <rect x="9" y="2.5" width="4.5" height="4.5" rx="1" />
                  <rect x="2.5" y="9" width="4.5" height="4.5" rx="1" />
                  <rect x="9" y="9" width="4.5" height="4.5" rx="1" />
                </Glyph>
              ),
              label: <span className="sr-only">Grid</span>,
            },
            { value: "list", icon: <Glyph d="M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.01M2.5 8h.01M2.5 12h.01" />, label: <span className="sr-only">List</span> },
          ]}
        />
        {onUpload && (
          <Button icon={<Glyph d="M8 10.5V3M5.2 5.6 8 2.8l2.8 2.8M3 11v1.5a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V11" />} onClick={() => { setUploadError(null); setUploadOpen(true); }}>
            Upload
          </Button>
        )}
      </div>
      {fields.length > 0 && <FilterChips aria-label="Filter media" fields={fields} value={filters} onChange={setFilters} />}
      <p role="status" aria-live="polite" className={cn("flex min-h-5 flex-wrap items-center gap-x-2 text-[12px]", searchError ? "text-red-700 dark:text-red-300" : "text-muted-foreground")}>
        {countLine}
      </p>
      <div className={cn("su-scroll-auto min-h-0 flex-1 overflow-y-auto transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)", smart && searching && hits && "opacity-60")}>
        {loading ? (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3" aria-busy aria-label="Loading media">
            {Array.from({ length: 8 }, (_, i) => (
              <li key={i} className="flex flex-col gap-1.5 p-1.5">
                <Skeleton className="aspect-square w-full rounded-xl" />
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-2.5 w-1/3" />
              </li>
            ))}
          </ul>
        ) : visible.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-muted-foreground">{smart && searching ? "Searching…" : "No files match."}</p>
        ) : (
          <ul
            ref={grid}
            aria-label="Media"
            onKeyDown={onTileKey}
            className={view === "grid" ? "grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3" : "flex flex-col gap-1"}
          >
            {visible.map((a) => {
              const on = a.id === selectedId;
              const reason = rank.get(a.id)?.reason;
              const meta = smart && reason ? reason : `${KIND_LABEL[a.kind]} · ${formatBytes(a.size)}`;
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    data-tile="true"
                    data-id={a.id}
                    tabIndex={a.id === tabId ? 0 : -1}
                    aria-pressed={on}
                    aria-label={tileLabel(a, formatBytes(a.size), on)}
                    title={a.tags?.length ? a.tags.join(", ") : undefined}
                    onClick={() => open(a)}
                    onDoubleClick={() => mode === "pick" && choose(a)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (mode === "pick") choose(a);
                        else open(a);
                      }
                    }}
                    className={cn(
                      "group relative text-left transition-[background-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) outline-none",
                      focusRing,
                      view === "grid" ? "flex w-full flex-col gap-1.5 rounded-xl p-1.5" : "flex w-full items-center gap-3 rounded-xl p-1.5",
                      on ? "bg-muted shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_22%,transparent)]" : "hover:bg-muted/60",
                    )}
                  >
                    <span className={cn("relative block overflow-hidden rounded-xl", view === "grid" ? "aspect-square" : "size-12 flex-none")}>
                      <Thumb asset={a} className="size-full" />
                      {hasNoAlt(a) && view === "grid" && (
                        <Badge size="sm" variant="overlay" tone="warning" className="absolute top-1.5 left-1.5">
                          No alt
                        </Badge>
                      )}
                    </span>
                    <span className="min-w-0 flex-1 px-0.5">
                      <span className="block truncate text-[12.5px] font-medium">{a.name}</span>
                      <span className="block truncate text-[11.5px] text-muted-foreground">{meta}</span>
                    </span>
                    {view === "list" && (
                      <span className="flex flex-none items-center gap-3 pr-1 text-[12px] text-muted-foreground">
                        {hasNoAlt(a) && (
                          <Badge size="sm" variant="overlay" tone="warning">
                            No alt
                          </Badge>
                        )}
                        <span className="hidden tabular-nums @md:inline">{formatDate(a.updatedAt)}</span>
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {mode === "pick" && (
        <div className="flex items-center justify-between gap-3 border-t pt-3">
          <span className="min-w-0 truncate text-[13px] text-muted-foreground">{selected ? selected.name : "Select a file"}</span>
          <Button disabled={!selected} variant={selected ? "primary" : "secondary"} onClick={() => choose(selected)}>
            Choose
          </Button>
        </div>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>

      {mode === "manage" && (
        <MediaDetail
          asset={selected}
          open={detailOpen && !!selected}
          onOpenChange={(v) => {
            setDetailOpen(v);
            if (!v && !pool.some((a) => a.id === selectedId)) setSelected(null);
          }}
          usageCount={selected?.usage}
          {...handlers}
        />
      )}
      {onUpload && (
        <Dialog open={uploadOpen} onOpenChange={(v) => !uploading && setUploadOpen(v)} title="Upload files" description="Drop files here or browse. They are added to the library." size="md">
          <div className="flex flex-col gap-3 pb-3">
            <FileDrop accept={accept} maxSize={maxSize} onFiles={upload} onReject={rejected} disabled={uploading} />
            {uploading && (
              <p className="flex items-center gap-2 text-[12.5px] text-muted-foreground" role="status">
                <Spinner className="size-3.5" label="Uploading" /> Uploading
              </p>
            )}
            {uploadError && (
              <p role="alert" className="text-[12.5px] text-red-700 dark:text-red-300">
                {uploadError}
              </p>
            )}
          </div>
        </Dialog>
      )}
    </section>
  );
}

const handlersHaveTags = (h: MediaDetailHandlers) => !!h.onTagsChange || !!h.onSuggestTags;

export interface MediaPickerProps extends Omit<MediaLibraryProps, "mode" | "kinds" | "className"> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Limits the library to one kind. */
  kind?: MediaKind;
  title?: ReactNode;
}

/** The same library in a dialog; it closes after onPick. */
export function MediaPicker({ open, onOpenChange, kind, title = "Choose media", onPick, ...library }: MediaPickerProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="lg" title={title} bodyClassName="px-5 pt-3 pb-5">
      {open && (
        <MediaLibrary
          {...library}
          mode="pick"
          kinds={kind ? [kind] : undefined}
          className="h-[28rem]"
          onPick={(a) => {
            onPick?.(a);
            onOpenChange(false);
          }}
        />
      )}
    </Dialog>
  );
}

export default MediaLibrary;
