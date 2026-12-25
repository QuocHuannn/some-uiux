"use client";
/**
 * Adapted from lmnr-ai/lmnr (Apache-2.0, © 2024 LMNR AI, Inc.) frontend/components/datasets/{datasets.tsx,table-contents.tsx},
 * frontend/components/dataset/{dataset.tsx,dataset-panel.tsx,datapoint-version-selector.tsx,dataset-upload.tsx,
 * add-datapoints-dialog.tsx} @95cc998f7ea7. Modified by some-uiux.
 *
 * DatasetManager: the eval datasets of a project. A list with row counts and the last change; a dataset opens into a
 * table of input / expected / metadata rows, a row editor that keeps every saved version, CSV / JSONL / JSON upload
 * with a column preview, "add from a trace", and export.
 *
 * Controlled with `datasets` + `onDatasetsChange`, or let the block keep them (`defaultDatasets`).
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Empty } from "@/components/ui/some-uiux/empty";
import { FileDrop } from "@/components/ui/some-uiux/file-drop";
import { Input } from "@/components/ui/some-uiux/input";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { Select } from "@/components/ui/some-uiux/select";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { cn } from "@/lib/some-uiux/utils";
import {
  TEMPLATE_CSV,
  exportRows,
  filterRows,
  formatDate,
  formatDateTime,
  guessRoles,
  mappingProblem,
  parseMetadata,
  parseUpload,
  rowVersions,
  saveVersion,
  toRows,
  type ColumnRole,
  type Dataset,
  type DatasetRow,
  type ExportFormat,
  type Metadata,
  type ParsedUpload,
  type TraceCandidate,
} from "./dataset-manager-utils";

export * from "./dataset-manager-utils";

export interface DatasetManagerProps {
  /** The datasets. Pass them to control them. */
  datasets?: Dataset[];
  /** Or let the block keep them, starting from these. */
  defaultDatasets?: Dataset[];
  /** Every change: rows added, edited, deleted, a dataset created. Save it on your side. */
  onDatasetsChange?: (datasets: Dataset[]) => void;
  /** The dataset open at first. Default: the list. */
  defaultOpenId?: string | null;
  /** Finished traces a person can add as rows. Adds "From a trace". */
  traces?: TraceCandidate[];
  /** Called before uploaded or traced rows are added. A rejection keeps the dialog open with its message. */
  onImport?: (dataset: Dataset, rows: DatasetRow[]) => Promise<unknown> | void;
  /** Replaces the file download on Export (the text is already built). */
  onExport?: (dataset: Dataset, format: ExportFormat, text: string, rows: DatasetRow[]) => void;
  /** The heading of the list. Default "Datasets". */
  title?: string;
  /** Sets the height too: the default is h-[40rem]. */
  className?: string;
}

/* ── Glyphs (16px, 1.5 stroke, like the rest of the kit) ── */

const S = { viewBox: "0 0 16 16", width: 16, height: 16, fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Back = () => (
  <svg {...S}>
    <path d="M10 3.5 5.5 8l4.5 4.5" />
  </svg>
);
const UploadGlyph = () => (
  <svg {...S}>
    <path d="M8 10.5V2.75M5 5.5l3-3 3 3M3 10v2.25c0 .7.55 1.25 1.25 1.25h7.5c.7 0 1.25-.55 1.25-1.25V10" />
  </svg>
);
const TraceGlyph = () => (
  <svg {...S}>
    <path d="M2.5 4h4M4.5 8h6M7 12h6.5" />
    <circle cx="2.5" cy="8" r=".6" fill="currentColor" />
    <circle cx="4.5" cy="12" r=".6" fill="currentColor" />
  </svg>
);
const Plus = () => (
  <svg {...S}>
    <path d="M8 3.25v9.5M3.25 8h9.5" />
  </svg>
);
const DownloadGlyph = () => (
  <svg {...S}>
    <path d="M8 2.75v7.75M5 7.5l3 3 3-3M3 10v2.25c0 .7.55 1.25 1.25 1.25h7.5c.7 0 1.25-.55 1.25-1.25V10" />
  </svg>
);
const Trash = () => (
  <svg {...S}>
    <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.1c.05.5.46.9.97.9h3.86c.5 0 .92-.4.97-.9l.6-8.1" />
  </svg>
);
const Close = () => (
  <svg {...S}>
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
);
const SearchGlyph = () => (
  <svg {...S}>
    <circle cx="7" cy="7" r="4.25" />
    <path d="m10.25 10.25 3 3" />
  </svg>
);
const Stack = ({ className }: { className?: string }) => (
  <svg {...S} className={className}>
    <ellipse cx="8" cy="4" rx="5" ry="1.75" />
    <path d="M3 4v4c0 .97 2.24 1.75 5 1.75S13 8.97 13 8V4M3 8v4c0 .97 2.24 1.75 5 1.75s5-.78 5-1.75V8" />
  </svg>
);

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
const SOURCE: Record<string, string> = { upload: "Uploaded file", trace: "Trace", manual: "Added by hand" };

/** Metadata as small mono chips, the first `max` and a count of the rest. */
function MetaChips({ metadata, max = 2 }: { metadata?: Metadata; max?: number }) {
  const entries = Object.entries(metadata ?? {});
  if (!entries.length) return <span className="text-muted-foreground">—</span>;
  const shown = entries.slice(0, max);
  return (
    <span className="flex min-w-0 flex-wrap gap-1">
      {shown.map(([k, v]) => (
        <span key={k} className="max-w-full truncate rounded-[6px] bg-muted px-1.5 py-px font-mono text-[11.5px] leading-[18px] text-muted-foreground">
          {k}: <span className="text-foreground">{String(v)}</span>
        </span>
      ))}
      {entries.length > max ? <span className="px-0.5 text-[11.5px] leading-[20px] text-muted-foreground">+{entries.length - max}</span> : null}
    </span>
  );
}

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const NO_ROWS: DatasetRow[] = [];
const fileSlug = (name: string) => name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "dataset";

export function DatasetManager({ datasets: controlled, defaultDatasets, onDatasetsChange, defaultOpenId = null, traces, onImport, onExport, title = "Datasets", className }: DatasetManagerProps) {
  const uid = useId();
  const [own, setOwn] = useState<Dataset[]>(defaultDatasets ?? []);
  const datasets = controlled ?? own;
  const [openId, setOpenId] = useState<string | null>(defaultOpenId);
  const [query, setQuery] = useState("");
  const [rowQuery, setRowQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [activeRow, setActiveRow] = useState<string | null>(null);
  const [dialog, setDialog] = useState<null | "upload" | "trace" | "new" | "delete">(null);
  const [deleteIds, setDeleteIds] = useState<string[]>([]);
  const [announce, setAnnounce] = useState("");
  const [wide, setWide] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const idSeq = useRef(0);

  const dataset = datasets.find((d) => d.id === openId) ?? null;

  // The row editor sits beside the table when there is room, else it opens as a sheet.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setWide((e?.contentRect.width ?? 0) >= 880));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The open dataset went away (deleted, or new data): back to the list.
  if (openId && !dataset && datasets.length) setOpenId(null);

  const commit = (next: Dataset[]) => {
    if (controlled === undefined) setOwn(next);
    onDatasetsChange?.(next);
  };
  const now = () => new Date().toISOString();
  const nextId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${(idSeq.current++).toString(36)}`;
  const patchDataset = (id: string, fn: (d: Dataset) => Dataset) => commit(datasets.map((d) => (d.id === id ? fn(d) : d)));

  // Focus moves after the view it points into has rendered, not on a timer.
  const pendingFocus = useRef<string | null>(null);
  const focusLater = (sel: string) => {
    pendingFocus.current = sel;
  };
  useEffect(() => {
    const sel = pendingFocus.current;
    if (!sel) return;
    const el = rootRef.current?.querySelector<HTMLElement>(sel);
    if (el) {
      pendingFocus.current = null;
      el.focus();
    }
  });

  const open = (id: string | null) => {
    const from = openId;
    setOpenId(id);
    setRowQuery("");
    setSelected([]);
    setActiveRow(null);
    if (id) {
      const d = datasets.find((x) => x.id === id);
      setAnnounce(d ? `${d.name}, ${plural(d.rows.length, "row")}.` : "");
      focusLater("[data-dataset-title]");
    } else if (from) focusLater(`[data-open-dataset="${CSS.escape(from)}"]`);
  };

  /* ── List ── */

  const listed = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? datasets.filter((d) => d.name.toLowerCase().includes(q) || (d.description ?? "").toLowerCase().includes(q)) : datasets;
  }, [datasets, query]);

  const list = (
    <>
      <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 border-b px-3.5 py-2.5">
        <h2 className="m-0 text-[14px] font-semibold tracking-tight">{title}</h2>
        {datasets.length ? <span className="text-[12.5px] text-muted-foreground tabular-nums">{datasets.length}</span> : null}
        <span className="flex-1" />
        {datasets.length ? (
          <>
            <Input size="sm" type="search" aria-label="Search datasets" placeholder="Search" icon={<SearchGlyph />} value={query} onChange={(e) => setQuery(e.target.value)} className="order-last w-full @lg/ds:order-none @lg/ds:w-56" />
            <Button size="sm" icon={<Plus />} onClick={() => setDialog("new")}>
              New dataset
            </Button>
          </>
        ) : null}
      </div>
      {!datasets.length ? (
        <div className="grid flex-1 place-items-center p-6">
          <Empty
            icon={<Stack />}
            title="No datasets yet"
            description="A dataset holds the cases your evals run on: an input, what a good answer looks like, and anything you want to filter by."
            actions={
              <Button size="sm" icon={<Plus />} onClick={() => setDialog("new")}>
                New dataset
              </Button>
            }
          />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
          {listed.length ? (
            <ul className="m-0 list-none p-1.5" aria-label={title}>
              {listed.map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    data-open-dataset={d.id}
                    onClick={() => open(d.id)}
                    className="group/row grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-[10px] px-2.5 py-2.5 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) outline-none hover:bg-muted/45 focus-visible:[box-shadow:inset_0_0_0_2px_var(--ring)] @2xl/ds:grid-cols-[auto_minmax(0,1fr)_6rem_8rem_6rem]"
                  >
                    <span className="grid size-8 place-items-center rounded-[9px] bg-muted text-muted-foreground">
                      <Stack />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13.5px] font-medium">{d.name}</span>
                      {d.description ? <span className="block truncate text-[12.5px] text-muted-foreground">{d.description}</span> : null}
                      <span className="block truncate text-[12.5px] text-muted-foreground tabular-nums @2xl/ds:hidden">
                        {plural(d.rows.length, "row")} · {formatDate(d.updatedAt)}
                        {d.usedBy ? ` · ${plural(d.usedBy, "eval")}` : ""}
                      </span>
                    </span>
                    <span className="hidden text-right text-[13px] tabular-nums @2xl/ds:block">{plural(d.rows.length, "row")}</span>
                    <span className="hidden text-right text-[12.5px] text-muted-foreground tabular-nums @2xl/ds:block">{formatDate(d.updatedAt)}</span>
                    <span className="hidden text-right text-[12.5px] text-muted-foreground tabular-nums @2xl/ds:block">{d.usedBy ? `${plural(d.usedBy, "eval")}` : "Not used"}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 p-6 text-center text-[13px] text-muted-foreground">No dataset matches “{query.trim()}”.</p>
          )}
        </div>
      )}
    </>
  );

  /* ── One dataset ── */

  const rows = dataset?.rows ?? NO_ROWS;
  const shown = useMemo(() => filterRows(rows, rowQuery), [rows, rowQuery]);
  const shownIds = shown.map((r) => r.id);
  const selectedShown = shownIds.filter((id) => selected.includes(id));
  const allShown = shown.length > 0 && selectedShown.length === shown.length;
  const exportSet = selected.length ? rows.filter((r) => selected.includes(r.id)) : rows;
  const tracedIds = new Set(rows.map((r) => r.traceId).filter(Boolean));

  const toggleRow = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const toggleAll = () => setSelected((s) => (allShown ? s.filter((id) => !shownIds.includes(id)) : [...new Set([...s, ...shownIds])]));

  // Unsaved editor changes by row ("new" for a row not added yet): every way of closing the editor keeps them, and
  // opening the row again brings them back.
  const [drafts, setDrafts] = useState<Record<string, EditorDraft>>({});
  const draftKey = (id: string) => `${openId}:${id}`;
  const keepDraft = (id: string, d: EditorDraft | null) =>
    setDrafts((all) => {
      const k = draftKey(id);
      const had = all[k];
      if (!d) {
        if (!had) return all;
        const next = { ...all };
        delete next[k];
        return next;
      }
      if (had && had.at === d.at && had.input === d.input && had.expected === d.expected && had.meta === d.meta) return all;
      return { ...all, [k]: d };
    });

  const openRow = (id: string) => {
    setActiveRow(id);
    if (wide) focusLater("[data-row-editor] textarea");
  };
  const closeRow = () => {
    const id = activeRow;
    setActiveRow(null);
    if (id && id !== "new") focusLater(`[data-open-row="${CSS.escape(id)}"]`);
  };

  const doExport = (format: ExportFormat) => {
    if (!dataset) return;
    const text = exportRows(exportSet, format);
    if (onExport) onExport(dataset, format, text, exportSet);
    else download(`${fileSlug(dataset.name)}.${format}`, text, format === "csv" ? "text/csv" : "application/x-ndjson");
    setAnnounce(`Exported ${plural(exportSet.length, "row")} as ${format.toUpperCase()}.`);
  };

  const addRows = async (added: DatasetRow[]) => {
    if (!dataset) return;
    await onImport?.(dataset, added);
    const at = now();
    patchDataset(dataset.id, (d) => ({ ...d, rows: [...d.rows, ...added], updatedAt: at }));
  };

  const deleteRows = (ids: string[]) => {
    if (!dataset) return;
    const at = now();
    patchDataset(dataset.id, (d) => ({ ...d, rows: d.rows.filter((r) => !ids.includes(r.id)), updatedAt: at }));
    setSelected((s) => s.filter((id) => !ids.includes(id)));
    for (const id of ids) keepDraft(id, null);
    if (activeRow && ids.includes(activeRow)) setActiveRow(null);
    setAnnounce(`Deleted ${plural(ids.length, "row")}.`);
  };

  const saveRow = (id: string | "new", next: { input: string; expected?: string; metadata?: Metadata }) => {
    if (!dataset) return;
    const at = now();
    if (id === "new") {
      const row: DatasetRow = { id: nextId("row"), ...next, updatedAt: at, source: "manual" };
      patchDataset(dataset.id, (d) => ({ ...d, rows: [...d.rows, row], updatedAt: at }));
      setActiveRow(row.id);
      setAnnounce(`Row ${rows.length + 1} added.`);
      return;
    }
    patchDataset(dataset.id, (d) => ({ ...d, rows: d.rows.map((r) => (r.id === id ? saveVersion(r, next, at) : r)), updatedAt: at }));
    const r = rows.find((x) => x.id === id);
    setAnnounce(`Saved as version ${r ? rowVersions(r).length + 1 : ""}.`);
  };

  const editingRow = activeRow === "new" ? null : (rows.find((r) => r.id === activeRow) ?? null);
  const editorOpen = activeRow === "new" || !!editingRow;
  const editor = dataset && editorOpen ? (
    <RowEditor
      key={activeRow}
      row={editingRow}
      index={editingRow ? rows.indexOf(editingRow) : rows.length}
      onSave={(next) => saveRow(activeRow!, next)}
      onDelete={editingRow ? () => {
        setDeleteIds([editingRow.id]);
        setDialog("delete");
      } : undefined}
      onClose={closeRow}
      inline={wide}
      kept={drafts[draftKey(activeRow!)]}
      onKeep={(d) => keepDraft(activeRow!, d)}
    />
  ) : null;

  const exportItems: MenuItem[] = [
    { id: "csv", label: "CSV", description: "One column per metadata key" },
    { id: "jsonl", label: "JSONL", description: "One JSON object per line" },
  ];

  const addItems: MenuItem[] = [
    { id: "upload", label: "Upload a file", icon: <UploadGlyph /> },
    ...(traces ? [{ id: "trace", label: "From a trace", icon: <TraceGlyph /> }] : []),
    { id: "row", label: "Write a row", icon: <Plus /> },
  ];

  const detail = dataset ? (
    <>
      <div className="flex min-h-12 flex-wrap items-center gap-x-2 gap-y-2 border-b px-2.5 py-2.5">
        <Button variant="ghost" size="sm" icon={<Back />} aria-label={`All ${title.toLowerCase()}`} onClick={() => open(null)} />
        <div className="flex min-w-[11rem] flex-1 items-baseline gap-2">
          <h2 data-dataset-title="" tabIndex={-1} className="m-0 truncate text-[14px] font-semibold tracking-tight outline-none">
            {dataset.name}
          </h2>
          <span className="flex-none text-[12.5px] text-muted-foreground tabular-nums">{plural(rows.length, "row")}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex @2xl/ds:hidden">
            <Menu
              aria-label="Add rows"
              align="end"
              items={addItems}
              onSelect={(item) => (item.id === "row" ? setActiveRow("new") : setDialog(item.id as "upload" | "trace"))}
              trigger={
                <Button variant="secondary" size="sm" icon={<Plus />}>
                  Add
                </Button>
              }
            />
          </div>
          <div className="hidden items-center gap-1.5 @2xl/ds:flex">
            <Button variant="secondary" size="sm" icon={<UploadGlyph />} onClick={() => setDialog("upload")}>
              Upload
            </Button>
            {traces ? (
              <Button variant="secondary" size="sm" icon={<TraceGlyph />} onClick={() => setDialog("trace")}>
                From a trace
              </Button>
            ) : null}
            <Button variant="secondary" size="sm" icon={<Plus />} onClick={() => setActiveRow("new")}>
              Add row
            </Button>
          </div>
          <Menu
            aria-label="Export format"
            align="end"
            items={exportItems}
            onSelect={(item) => doExport(item.id as ExportFormat)}
            header={<p className="m-0 px-2.5 pt-1.5 pb-1 text-[12px] text-muted-foreground">{selected.length ? `Export ${plural(selected.length, "selected row")}` : `Export all ${plural(rows.length, "row")}`}</p>}
            trigger={
              <Button variant="secondary" size="sm" icon={<DownloadGlyph />} disabled={!rows.length}>
                Export
              </Button>
            }
          />
        </div>
      </div>
      <div className={cn("grid min-h-0 flex-1", editor && wide ? "grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]" : "grid-cols-1")}>
        <div className="flex min-h-0 min-w-0 flex-col">
          {rows.length ? (
            <div className="flex min-h-11 flex-wrap items-center gap-2 border-b px-3.5 py-2">
              <Input size="sm" type="search" aria-label="Search rows" placeholder="Search input, expected, metadata" icon={<SearchGlyph />} value={rowQuery} onChange={(e) => setRowQuery(e.target.value)} className="w-full @lg/ds:w-72" />
              <span className="flex-1" />
              {selected.length ? (
                <span className="flex items-center gap-1.5">
                  <span className="text-[12.5px] text-muted-foreground tabular-nums">{selected.length} selected</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Trash />}
                    className="text-red-700 dark:text-red-300"
                    onClick={() => {
                      setDeleteIds(selected);
                      setDialog("delete");
                    }}
                  >
                    Delete
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setSelected([])}>
                    Clear
                  </Button>
                </span>
              ) : null}
            </div>
          ) : null}
          <div className="@container/tbl min-h-0 flex-1 overflow-auto overscroll-contain">
            {!rows.length ? (
              <div className="grid h-full place-items-center p-6">
                <Empty
                  icon={<Stack />}
                  title="No rows yet"
                  description="Upload a CSV, JSONL or JSON file, copy finished traces, or write a row by hand."
                  actions={
                    <div className="flex flex-wrap justify-center gap-2">
                      <Button size="sm" icon={<UploadGlyph />} onClick={() => setDialog("upload")}>
                        Upload a file
                      </Button>
                      {traces ? (
                        <Button variant="secondary" size="sm" icon={<TraceGlyph />} onClick={() => setDialog("trace")}>
                          From a trace
                        </Button>
                      ) : null}
                    </div>
                  }
                />
              </div>
            ) : !shown.length ? (
              <div className="flex flex-col items-center gap-2 p-8 text-center text-[13px] text-muted-foreground">
                <p className="m-0">No row matches “{rowQuery.trim()}”.</p>
                <Button variant="ghost" size="sm" onClick={() => setRowQuery("")}>
                  Clear the search
                </Button>
              </div>
            ) : (
              <table className="w-full border-separate border-spacing-0 text-[13px]">
                <caption className="sr-only">
                  Rows of {dataset.name}. {plural(shown.length, "row")} shown.
                </caption>
                <thead className="sticky top-0 z-[1] bg-card">
                  <tr className="text-left text-[12px] text-muted-foreground">
                    <th scope="col" className="w-10 border-b py-2 pr-1 pl-3.5 font-medium">
                      <Checkbox size="sm" aria-label={allShown ? "Clear the selection" : "Select every row shown"} checked={allShown} indeterminate={!allShown && selectedShown.length > 0} onChange={toggleAll} />
                    </th>
                    <th scope="col" className="w-10 border-b px-1 py-2 font-medium tabular-nums">
                      #
                    </th>
                    <th scope="col" className="border-b px-2 py-2 font-medium">
                      Input
                    </th>
                    <th scope="col" className="hidden border-b px-2 py-2 font-medium @2xl/tbl:table-cell">
                      Expected
                    </th>
                    <th scope="col" className="hidden w-[15.5rem] border-b px-2 py-2 font-medium @4xl/tbl:table-cell">
                      Metadata
                    </th>
                    <th scope="col" className="hidden w-[7.5rem] border-b py-2 pr-3.5 pl-2 text-right font-medium @lg/tbl:table-cell">
                      Updated
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => {
                    const n = rows.indexOf(r) + 1;
                    const on = r.id === activeRow;
                    const versions = (r.history?.length ?? 0) + 1;
                    return (
                      <tr key={r.id} className={cn("align-top transition-colors duration-(--su-dur-fast)", on ? "bg-muted/80" : selected.includes(r.id) ? "bg-muted/40" : "hover:bg-muted/35")}>
                        <td className="border-b pt-3 pr-1 pb-2.5 pl-3.5">
                          <Checkbox size="sm" aria-label={`Select row ${n}`} checked={selected.includes(r.id)} onChange={() => toggleRow(r.id)} />
                        </td>
                        <td className="border-b px-1 py-2.5 text-muted-foreground tabular-nums">{n}</td>
                        <td className="max-w-0 border-b px-2 py-2">
                          <button
                            type="button"
                            data-open-row={r.id}
                            aria-current={on || undefined}
                            aria-label={`Row ${n}: ${r.input}`}
                            onClick={() => openRow(r.id)}
                            className="-mx-1 block w-[calc(100%+0.5rem)] cursor-pointer rounded-[7px] px-1 py-0.5 text-left outline-none focus-visible:[box-shadow:0_0_0_2px_var(--ring)]"
                          >
                            <span className="line-clamp-2 leading-snug">{r.input}</span>
                            <span className="mt-0.5 block truncate text-[12px] text-muted-foreground @2xl/tbl:hidden">{r.expected ? `→ ${r.expected}` : "No expected output"}</span>
                          </button>
                          {versions > 1 || drafts[draftKey(r.id)] ? (
                            <span className="mt-1 flex flex-wrap gap-1">
                              {versions > 1 ? <span className="rounded-[6px] bg-muted px-1.5 text-[11.5px] leading-[18px] text-muted-foreground tabular-nums">v{versions}</span> : null}
                              {drafts[draftKey(r.id)] ? <span className="rounded-[6px] bg-amber-500/14 px-1.5 text-[11.5px] leading-[18px] text-amber-800 dark:text-amber-300">Unsaved changes</span> : null}
                            </span>
                          ) : null}
                        </td>
                        <td className="hidden max-w-0 border-b px-2 py-2.5 @2xl/tbl:table-cell">
                          {r.expected ? <span className="line-clamp-2 leading-snug">{r.expected}</span> : <span className="text-muted-foreground">—</span>}
                        </td>
                        <td className="hidden max-w-0 border-b px-2 py-2.5 @4xl/tbl:table-cell">
                          <MetaChips metadata={r.metadata} />
                        </td>
                        <td className="hidden border-b py-2.5 pr-3.5 pl-2 text-right text-[12.5px] whitespace-nowrap text-muted-foreground tabular-nums @lg/tbl:table-cell">{formatDate(r.updatedAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
        {editor && wide ? (
          <aside aria-label="Row editor" className="flex min-h-0 min-w-0 flex-col border-l">
            {editor}
          </aside>
        ) : null}
      </div>
    </>
  ) : null;

  return (
    <div ref={rootRef} className={cn("@container/ds relative flex h-[40rem] min-w-0 flex-col overflow-hidden rounded-[14px] border bg-card text-foreground", className)}>
      {dataset ? detail : list}

      <Sheet open={!!dataset && editorOpen && !wide} onOpenChange={(o) => (o ? null : closeRow())} side="right" size="md" label="Row editor" bare>
        {editor && !wide ? editor : null}
      </Sheet>

      <NewDatasetDialog
        open={dialog === "new"}
        names={datasets.map((d) => d.name.toLowerCase())}
        onClose={() => setDialog(null)}
        onCreate={(name, description) => {
          const at = now();
          const d: Dataset = { id: nextId("ds"), name, description: description || undefined, rows: [], updatedAt: at };
          commit([d, ...datasets]);
          setDialog(null);
          open(d.id);
          setAnnounce(`Created ${name}.`);
        }}
      />
      {dataset ? (
        <UploadDialog
          open={dialog === "upload"}
          onClose={() => setDialog(null)}
          onImport={async (parsed, roles) => {
            const { rows: added, skipped } = toRows(parsed, roles, now(), () => nextId("row"));
            if (!added.length) throw new Error("No record has an input, so there is nothing to import.");
            await addRows(added);
            setDialog(null);
            setAnnounce(`Imported ${plural(added.length, "row")}.${skipped ? ` ${plural(skipped, "record")} with an empty input ${skipped === 1 ? "was" : "were"} left out.` : ""}`);
          }}
        />
      ) : null}
      {dataset && traces ? (
        <TraceDialog
          open={dialog === "trace"}
          traces={traces}
          added={tracedIds}
          onClose={() => setDialog(null)}
          onAdd={async (picked, useOutput) => {
            const at = now();
            const added: DatasetRow[] = picked.map((t) => ({ id: nextId("row"), input: t.input, expected: useOutput ? t.output : undefined, metadata: t.model ? { model: t.model } : undefined, updatedAt: at, source: "trace", traceId: t.id }));
            await addRows(added);
            setDialog(null);
            setAnnounce(`Added ${plural(added.length, "row")} from traces.`);
          }}
        />
      ) : null}
      <Dialog
        open={dialog === "delete"}
        onOpenChange={(o) => !o && setDialog(null)}
        size="sm"
        title={`Delete ${plural(deleteIds.length, "row")}?`}
        description="Evals that run on this dataset stop using them. Earlier versions go too."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              data-autofocus=""
              onClick={() => {
                deleteRows(deleteIds);
                setDialog(null);
              }}
            >
              Delete
            </Button>
          </>
        }
      />

      <div id={`${uid}-live`} role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announce}
      </div>
    </div>
  );
}

/* ── Row editor ── */

/** What the row editor holds that is not saved yet: the version it started from and the three fields as typed. */
interface EditorDraft {
  at: number;
  input: string;
  expected: string;
  meta: string;
}

const fromVersion = (v?: { input: string; expected?: string; metadata?: Metadata }) => ({ input: v?.input ?? "", expected: v?.expected ?? "", meta: v?.metadata ? JSON.stringify(v.metadata, null, 2) : "" });

function RowEditor({ row, index, onSave, onDelete, onClose, inline, kept, onKeep }: { row: DatasetRow | null; index: number; onSave: (next: { input: string; expected?: string; metadata?: Metadata }) => void; onDelete?: () => void; onClose: () => void; inline: boolean; kept?: EditorDraft; onKeep: (draft: EditorDraft | null) => void }) {
  const uid = useId();
  const versions = useMemo(() => (row ? rowVersions(row) : []), [row]);
  const latest = versions.length;
  const [at, setAt] = useState(() => (kept && kept.at <= latest ? kept.at : latest));
  const shownVersion = versions[at - 1];
  const [draft, setDraft] = useState(() => (kept && kept.at <= latest ? { input: kept.input, expected: kept.expected, meta: kept.meta } : fromVersion(shownVersion)));
  const [restored] = useState(() => !!kept && kept.at <= latest);
  const base = fromVersion(shownVersion);
  const dirty = draft.input !== base.input || draft.expected !== base.expected || draft.meta !== base.meta;
  const meta = parseMetadata(draft.meta);
  const old = !!row && at < latest;
  const canSave = draft.input.trim() !== "" && meta.ok && (old || dirty || !row);
  // Hand unsaved changes to the parent as they happen, so Close, Escape or a tap outside never loses them.
  const unsaved = row ? dirty : draft.input !== "" || draft.expected !== "" || draft.meta !== "";
  useEffect(() => {
    onKeep(unsaved ? { at, ...draft } : null);
  }, [unsaved, at, draft, onKeep]);

  const pick = (v: number) => {
    setAt(v);
    setDraft(fromVersion(versions[v - 1]));
  };
  const save = () => {
    if (!canSave || !meta.ok) return;
    onSave({ input: draft.input.trim(), expected: draft.expected.trim() || undefined, metadata: meta.value });
    if (row) setAt(latest + 1);
  };

  return (
    <div
      data-row-editor=""
      className="flex h-full min-h-0 flex-col"
      onKeyDown={(e) => {
        if (e.key === "Escape" && inline && !e.defaultPrevented) {
          e.preventDefault();
          onClose();
        } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          save();
        }
      }}
    >
      <div className="flex min-h-12 flex-none items-center gap-2 border-b py-2 pr-2 pl-4">
        <h3 className="m-0 flex-1 truncate text-[14px] font-semibold tracking-tight">{row ? `Row ${index + 1}` : "New row"}</h3>
        {row ? <span className="hidden font-mono text-[11.5px] text-muted-foreground @md/ds:inline">{row.id}</span> : null}
        <Button variant="ghost" size="sm" icon={<Close />} aria-label="Close the row" onClick={onClose} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        <div className="flex flex-col gap-4">
          {restored && unsaved ? <p className="m-0 rounded-[10px] bg-amber-500/10 px-3 py-2 text-[12.5px] text-amber-800 dark:text-amber-300">Your unsaved changes were kept. Save them, or Discard to go back to the saved row.</p> : null}
          {row && versions.length > 1 ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${uid}-ver`} className="text-[12px] font-medium text-muted-foreground">
                Version
              </label>
              <Select
                id={`${uid}-ver`}
                size="sm"
                value={String(at)}
                onChange={(e) => pick(Number(e.target.value))}
                options={[...versions].reverse().map((v) => ({ value: String(v.version), label: `v${v.version} · ${formatDateTime(v.updatedAt)}${v.version === latest ? " (latest)" : ""}` }))}
              />
              {old ? <p className="m-0 text-[12.5px] text-muted-foreground">You are looking at an earlier version. Restoring it saves it as v{latest + 1}.</p> : null}
            </div>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${uid}-in`} className="text-[12px] font-medium text-muted-foreground">
              Input
            </label>
            <Textarea id={`${uid}-in`} minRows={3} maxRows={10} value={draft.input} invalid={!draft.input.trim() && (dirty || !row)} placeholder="What the model is asked" onChange={(e) => setDraft((d) => ({ ...d, input: e.target.value }))} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${uid}-ex`} className="text-[12px] font-medium text-muted-foreground">
              Expected output <span className="font-normal">(optional)</span>
            </label>
            <Textarea id={`${uid}-ex`} minRows={2} maxRows={10} value={draft.expected} placeholder="What a good answer looks like" onChange={(e) => setDraft((d) => ({ ...d, expected: e.target.value }))} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${uid}-meta`} className="text-[12px] font-medium text-muted-foreground">
              Metadata <span className="font-normal">(JSON)</span>
            </label>
            <Textarea
              id={`${uid}-meta`}
              minRows={2}
              maxRows={8}
              spellCheck={false}
              value={draft.meta}
              invalid={!meta.ok}
              aria-describedby={!meta.ok ? `${uid}-meta-err` : undefined}
              placeholder='{"topic": "billing"}'
              className="font-mono text-[12.5px]"
              onChange={(e) => setDraft((d) => ({ ...d, meta: e.target.value }))}
            />
            {!meta.ok ? (
              <p id={`${uid}-meta-err`} className="m-0 text-[12.5px] text-red-700 dark:text-red-300">
                {meta.error}
              </p>
            ) : null}
          </div>
          {row ? (
            <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-[12.5px]">
              <dt className="text-muted-foreground">Source</dt>
              <dd className="m-0 truncate">
                {SOURCE[row.source ?? "manual"]}
                {row.traceId ? <span className="font-mono text-muted-foreground"> {row.traceId}</span> : null}
              </dd>
              <dt className="text-muted-foreground">Updated</dt>
              <dd className="m-0 tabular-nums">{formatDateTime(row.updatedAt)}</dd>
              <dt className="text-muted-foreground">Versions</dt>
              <dd className="m-0 tabular-nums">{latest}</dd>
            </dl>
          ) : null}
        </div>
      </div>
      <div className="flex flex-none flex-wrap items-center gap-2 border-t bg-[color-mix(in_srgb,var(--muted)_30%,var(--card))] px-4 py-3">
        <Button size="sm" disabled={!canSave} onClick={save}>
          {!row ? "Add row" : old ? `Restore as v${latest + 1}` : "Save"}
        </Button>
        {row && (dirty || old) ? (
          <Button variant="ghost" size="sm" onClick={() => pick(latest)}>
            {old ? "Back to latest" : "Discard"}
          </Button>
        ) : !row && unsaved ? (
          <Button variant="ghost" size="sm" onClick={() => setDraft(fromVersion())}>
            Discard
          </Button>
        ) : null}
        <span className="flex-1" />
        {onDelete ? (
          <Button variant="ghost" size="sm" icon={<Trash />} className="text-red-700 dark:text-red-300" onClick={onDelete}>
            Delete
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/* ── Dialogs ── */

function NewDatasetDialog({ open, names, onClose, onCreate }: { open: boolean; names: string[]; onClose: () => void; onCreate: (name: string, description: string) => void }) {
  const uid = useId();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [tried, setTried] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName("");
      setDescription("");
      setTried(false);
    }
  }
  const trimmed = name.trim();
  const problem = !trimmed ? "Give the dataset a name." : names.includes(trimmed.toLowerCase()) ? "A dataset with this name already exists." : null;
  const submit = () => {
    setTried(true);
    if (!problem) onCreate(trimmed, description.trim());
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      size="sm"
      sheet
      title="New dataset"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" onClick={submit}>
            Create
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-4 pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${uid}-name`} className="text-[12.5px] font-medium">
            Name
          </label>
          <Input id={`${uid}-name`} data-autofocus="" value={name} invalid={tried && !!problem} aria-describedby={tried && problem ? `${uid}-err` : undefined} placeholder="Support golden set" onChange={(e) => setName(e.target.value)} />
          {tried && problem ? (
            <p id={`${uid}-err`} className="m-0 text-[12.5px] text-red-700 dark:text-red-300">
              {problem}
            </p>
          ) : null}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${uid}-desc`} className="text-[12.5px] font-medium">
            Description <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <Input id={`${uid}-desc`} value={description} placeholder="What these cases check" onChange={(e) => setDescription(e.target.value)} />
        </div>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}

const ROLE_OPTIONS: { value: ColumnRole; label: string }[] = [
  { value: "input", label: "Input" },
  { value: "expected", label: "Expected output" },
  { value: "metadata", label: "Metadata" },
  { value: "skip", label: "Skip" },
];

function UploadDialog({ open, onClose, onImport }: { open: boolean; onClose: () => void; onImport: (parsed: ParsedUpload, roles: Record<string, ColumnRole>) => Promise<void> }) {
  const [file, setFile] = useState<{ name: string; parsed: ParsedUpload } | null>(null);
  const [roles, setRoles] = useState<Record<string, ColumnRole>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dropKey, setDropKey] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setFile(null);
      setError(null);
      setBusy(false);
    }
  }

  const read = async (f: File) => {
    setError(null);
    try {
      const parsed = parseUpload(f.name, await f.text());
      if (!parsed.records.length) throw new Error("The file has no records.");
      setFile({ name: f.name, parsed });
      setRoles(guessRoles(parsed.columns));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The file could not be read.");
      // A fresh drop zone, so its "Added 1 file" note does not contradict the error.
      setDropKey((k) => k + 1);
    }
  };

  const problem = file ? mappingProblem(roles) : null;
  const go = async () => {
    if (!file || problem || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onImport(file.parsed, roles);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "The import failed. Nothing was added; try again.");
    } finally {
      setBusy(false);
    }
  };
  const sample = (col: string) => file?.parsed.records.find((r) => (r[col] ?? "").trim())?.[col] ?? "";
  const count = file ? file.parsed.records.length : 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !busy && onClose()}
      size="lg"
      sheet
      title={file ? "Map the columns" : "Upload rows"}
      description={file ? `${file.name} · ${plural(count, "record")} · ${file.parsed.format.toUpperCase()}` : "A CSV with a header row, JSONL with one object per line, or a JSON list of objects."}
      footer={
        file ? (
          <>
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => setFile(null)} className="mr-auto">
              Choose another file
            </Button>
            <Button variant="ghost" size="sm" disabled={busy} onClick={onClose}>
              Cancel
            </Button>
            <Button size="sm" loading={busy} disabled={!!problem} onClick={go}>
              Import {plural(count, "row")}
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" size="sm" icon={<DownloadGlyph />} onClick={() => download("dataset-template.csv", TEMPLATE_CSV, "text/csv")} className="mr-auto">
              Template
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
          </>
        )
      }
    >
      <div className="flex flex-col gap-3 pb-2">
        {!file ? (
          <FileDrop key={dropKey} accept=".csv,.jsonl,.ndjson,.json" multiple={false} maxSize={10 * 1024 * 1024} onFiles={(fs) => fs[0] && read(fs[0])} onReject={(r) => setError(r[0]?.reason === "type" ? "Use a .csv, .jsonl or .json file." : "The file is over 10 MB.")} label="Drop a file here or browse" hint="CSV, JSONL or JSON up to 10 MB" />
        ) : (
          <>
            <div className="relative overflow-x-auto rounded-[10px] border">
              <table className="w-full min-w-[30rem] border-separate border-spacing-0 text-[13px]">
                <caption className="sr-only">Columns in the file and what each one becomes</caption>
                <thead>
                  <tr className="text-left text-[12px] text-muted-foreground">
                    <th scope="col" className="border-b px-3 py-2 font-medium">
                      Column
                    </th>
                    <th scope="col" className="border-b px-3 py-2 font-medium">
                      First value
                    </th>
                    <th scope="col" className="w-[11rem] border-b px-3 py-2 font-medium">
                      Use as
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {file.parsed.columns.map((c) => (
                    <tr key={c} className={cn(roles[c] === "skip" && "text-muted-foreground")}>
                      <th scope="row" className="max-w-[10rem] truncate border-b px-3 py-2 text-left font-mono text-[12.5px] font-normal">
                        {c}
                      </th>
                      <td className="max-w-0 border-b px-3 py-2">
                        <span className="block truncate">{sample(c) || <span className="text-muted-foreground">empty</span>}</span>
                      </td>
                      <td className="border-b px-3 py-1.5">
                        <Select size="sm" aria-label={`Use ${c} as`} value={roles[c]} options={ROLE_OPTIONS} onChange={(e) => setRoles((r) => ({ ...r, [c]: e.target.value as ColumnRole }))} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className={cn("m-0 text-[12.5px]", problem ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>{problem ?? "Every record becomes a row. Records with an empty input are left out."}</p>
          </>
        )}
        {error ? (
          <p role="alert" className="m-0 text-[12.5px] text-red-700 dark:text-red-300">
            {error}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}

function TraceDialog({ open, traces, added, onClose, onAdd }: { open: boolean; traces: TraceCandidate[]; added: Set<string | undefined>; onClose: () => void; onAdd: (picked: TraceCandidate[], useOutput: boolean) => Promise<void> }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [useOutput, setUseOutput] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setPicked([]);
      setError(null);
      setBusy(false);
    }
  }
  const go = async () => {
    if (!picked.length || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onAdd(
        traces.filter((t) => picked.includes(t.id)),
        useOutput,
      );
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "The rows could not be added. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !busy && onClose()}
      size="lg"
      sheet
      title="Add from a trace"
      description="Each trace becomes a row: its input, and its output as what a good answer looks like."
      bodyClassName="px-0 py-0"
      footer={
        <>
          <Switch checked={useOutput} onCheckedChange={setUseOutput} label="Use the output as expected" className="mr-auto" />
          <Button variant="ghost" size="sm" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" loading={busy} disabled={!picked.length} onClick={go}>
            {picked.length ? `Add ${plural(picked.length, "row")}` : "Add rows"}
          </Button>
        </>
      }
    >
      <ul className="m-0 flex max-h-[22rem] list-none flex-col overflow-y-auto overscroll-contain px-3 py-2" aria-label="Traces">
        {traces.map((t) => {
          const done = added.has(t.id);
          return (
            <li key={t.id} className={cn("rounded-[10px] px-2 py-2.5", !done && "hover:bg-muted/45")}>
              <Checkbox
                size="sm"
                disabled={done}
                checked={done || picked.includes(t.id)}
                onChange={() => setPicked((p) => (p.includes(t.id) ? p.filter((x) => x !== t.id) : [...p, t.id]))}
                label={
                  <span className="flex min-w-0 items-baseline gap-2">
                    <span className="truncate">{t.title}</span>
                    {done ? <span className="flex-none text-[12px] font-normal text-muted-foreground">Already in this dataset</span> : null}
                  </span>
                }
                description={
                  <span className="block">
                    <span className="line-clamp-1">{t.input}</span>
                    <span className="block text-[12px]">
                      {[t.model, formatDateTime(t.createdAt)].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                }
                className="w-full"
              />
            </li>
          );
        })}
      </ul>
      {error ? (
        <p role="alert" className="m-0 px-5 pb-2 text-[12.5px] text-red-700 dark:text-red-300">
          {error}
        </p>
      ) : null}
    </Dialog>
  );
}
