"use client";
/** @registry name="export-dialog" type="ui" title="Export Dialog" description="Save or export a file from your app: a name with its extension, a destination from recent folders or a folder tree, a format with its own options, a warning before replacing a file, and an async export with progress, cancel and a retry on error." */
/*
 * Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#save-panel.html @3fe7293.
 * Rewritten for the kit on its Dialog, Input, Select and TreeView: a validated name, a recent-folder picker that opens
 * into a folder tree, a replace warning with Keep both, and an async export you can cancel.
 */

import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useAbortable } from "@/lib/some-uiux/use-abortable";
import { Button } from "../button";
import { Dialog } from "../dialog";
import { Field, Input } from "../input";
import { Select } from "../select";
import { TreeView, type TreeViewNode } from "../tree-view/tree-view";

export interface ExportFormat {
  value: string;
  label: string;
  /** Without the dot: "pdf", "md". */
  extension: string;
  /** One line under the picker: what the format keeps or drops. */
  description?: string;
}

export interface ExportFolder {
  id: string;
  name: string;
  children?: ExportFolder[];
  /** File names already in the folder ("Q3 report.pdf"), for the replace warning. */
  files?: string[];
  /** Shown but cannot be chosen (no write access). */
  readOnly?: boolean;
}

export interface ExportRequest {
  /** The name without the extension. */
  name: string;
  /** Name plus extension: "Q3 report.pdf". */
  fileName: string;
  format: ExportFormat;
  folder: { id: string; path: string[] };
  /** A file with this name is already in the folder and will be replaced. */
  replaces: boolean;
}

export interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Runs the export. A rejection shows its message and keeps the dialog open; resolving closes it. The signal aborts on Cancel. */
  onExport: (request: ExportRequest, signal: AbortSignal) => Promise<void> | void;
  formats: ExportFormat[];
  folders: ExportFolder[];
  /** The name the field starts with, without an extension. */
  defaultName?: string;
  defaultFormat?: string;
  /** The folder selected on open. Default: the first one that can be written. */
  defaultFolder?: string;
  /** Folder ids offered in the Where picker. Default: the top-level folders. */
  recent?: string[];
  /** Open the folder tree on open. */
  defaultBrowsing?: boolean;
  title?: ReactNode;
  description?: ReactNode;
  /** The submit button. Default "Export". */
  submitLabel?: string;
  /** Extra options under Format, e.g. switches; a function gets the chosen format. */
  children?: ReactNode | ((format: ExportFormat) => ReactNode);
}

interface FolderEntry {
  folder: ExportFolder;
  path: string[];
  ancestors: string[];
}

/** Every folder by id, with its path of names and its ancestor ids. */
export function indexFolders(folders: ExportFolder[]): Map<string, FolderEntry> {
  const map = new Map<string, FolderEntry>();
  const walk = (list: ExportFolder[], path: string[], ancestors: string[]) => {
    for (const f of list) {
      map.set(f.id, { folder: f, path: [...path, f.name], ancestors });
      if (f.children) walk(f.children, [...path, f.name], [...ancestors, f.id]);
    }
  };
  walk(folders, [], []);
  return map;
}

const ILLEGAL = /[/\\:*?"<>|]/;

/** Why a file name cannot be used, or null. */
export function fileNameError(name: string): string | null {
  const n = name.trim();
  if (!n) return "Give the file a name.";
  if (ILLEGAL.test(n)) return "A name can't contain / \\ : * ? \" < > or |.";
  if (n.startsWith(".")) return "A name can't start with a dot.";
  if (n.length > 120) return "Keep the name under 120 characters.";
  return null;
}

/** A name that ends in one of the formats' extensions ("notes.md"), split into the bare name and that format; otherwise null. */
export function splitExtension(name: string, formats: ExportFormat[]): { name: string; format: ExportFormat } | null {
  const m = /\.([a-z0-9]+)$/i.exec(name);
  if (!m) return null;
  const hit = formats.find((f) => f.extension.toLowerCase() === m[1].toLowerCase());
  return hit ? { name: name.slice(0, -m[0].length), format: hit } : null;
}

/** The first "name (n)" not already in `files`. */
export function freeName(name: string, extension: string, files: string[] = []): string {
  const taken = new Set(files.map((f) => f.toLowerCase()));
  for (let n = 2; ; n++) {
    const candidate = `${name} (${n})`;
    if (!taken.has(`${candidate}.${extension}`.toLowerCase())) return candidate;
  }
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const FolderIcon = (
  <svg {...svg} className="size-3.5 text-muted-foreground">
    <path d="M2.25 4.5a1 1 0 0 1 1-1h3l1.5 1.5h5a1 1 0 0 1 1 1v6.25a1 1 0 0 1-1 1H3.25a1 1 0 0 1-1-1z" />
  </svg>
);
const LockIcon = (
  <svg {...svg} className="size-3 text-muted-foreground">
    <rect x="3.5" y="7" width="9" height="6.25" rx="1.25" />
    <path d="M5.5 7V5.25a2.5 2.5 0 0 1 5 0V7" />
  </svg>
);
const Chevron = ({ open }: { open: boolean }) => (
  <svg {...svg} className={cn("transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", open && "rotate-180")}>
    <path d="M4.5 6.5 8 10l3.5-3.5" />
  </svg>
);
const WarnIcon = (
  <svg {...svg} className="mt-0.5 size-4 flex-none">
    <path d="M8 2.75 14 13H2z" />
    <path d="M8 6.75v2.75M8 11.25v.01" />
  </svg>
);

const toNodes = (list: ExportFolder[]): TreeViewNode[] =>
  list.map((f) => ({
    id: f.id,
    label: f.name,
    icon: FolderIcon,
    // A read-only branch stays open-able (a writable folder may sit inside it); choosing it is refused in onSelectedChange.
    disabled: f.readOnly && !f.children?.length,
    trailing: f.readOnly ? <span className="flex items-center gap-1 text-[11.5px] text-muted-foreground">{LockIcon}Read only</span> : undefined,
    children: f.children?.length ? toNodes(f.children) : undefined,
  }));

/**
 * The save step of an export: name, destination and format in a dialog, then an async export. Opening resets it to the
 * defaults; the name is selected so typing replaces it.
 */
export function ExportDialog({
  open,
  onOpenChange,
  onExport,
  formats,
  folders,
  defaultName = "Untitled",
  defaultFormat,
  defaultFolder,
  recent,
  defaultBrowsing = false,
  title = "Export",
  description,
  submitLabel = "Export",
  children,
}: ExportDialogProps) {
  const id = useId();
  const formId = `${id}-form`;
  const nameId = `${id}-name`;
  const treeId = `${id}-tree`;
  const index = useMemo(() => indexFolders(folders), [folders]);
  const firstWritable = useMemo(() => [...index.values()].find((e) => !e.folder.readOnly)?.folder.id ?? "", [index]);
  // A read-only default is ignored, like a click on a read-only folder.
  const requested = defaultFolder ? index.get(defaultFolder) : undefined;
  const startFolder = requested && !requested.folder.readOnly ? requested.folder.id : firstWritable;
  const startFormat = defaultFormat ?? formats[0]?.value ?? "";

  const [name, setName] = useState(defaultName);
  const [formatValue, setFormatValue] = useState(startFormat);
  // The start folder is picked once it is there, which can be after mount, and stays when others come before it. A
  // folder that is gone gives way to the start folder.
  const [pickedFolder, setFolderId] = useState("");
  if (!pickedFolder && startFolder && (!defaultFolder || requested)) setFolderId(startFolder);
  const folderId = index.has(pickedFolder) ? pickedFolder : startFolder;
  const [browsing, setBrowsing] = useState(defaultBrowsing);
  const [tried, setTried] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abort = useAbortable();
  const nameRef = useRef<HTMLInputElement>(null);

  // Each opening starts from the defaults (state adjusted during render, not in an effect).
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName(defaultName);
      setFormatValue(startFormat);
      setFolderId(startFolder);
      setBrowsing(defaultBrowsing);
      setTried(false);
      setPending(false);
      setError(null);
    }
  }

  // The dialog focuses the name field; select it so typing replaces the default.
  useEffect(() => {
    if (!open) return;
    const r = requestAnimationFrame(() => nameRef.current?.select());
    return () => cancelAnimationFrame(r);
  }, [open]);

  const format = formats.find((f) => f.value === formatValue) ?? formats[0];
  const entry = index.get(folderId);
  const trimmed = name.trim();
  const nameIssue = fileNameError(name);
  const showIssue = nameIssue && (tried || trimmed.length > 0) ? nameIssue : null;
  const fileName = `${trimmed}.${format?.extension ?? ""}`;
  const replaces = !nameIssue && !!entry?.folder.files?.some((f) => f.toLowerCase() === fileName.toLowerCase());

  const recentIds = (recent ?? folders.map((f) => f.id)).filter((r) => index.has(r));
  const whereIds = recentIds.includes(folderId) || !folderId ? recentIds : [...recentIds, folderId];
  const whereOptions = whereIds.map((fid) => {
    const e = index.get(fid)!;
    return { value: fid, label: e.path.join(" / "), disabled: e.folder.readOnly };
  });

  // A typed extension that matches a format switches to it, so "notes.md" means Markdown.
  const takeExtension = () => {
    const split = splitExtension(trimmed, formats);
    if (!split) return;
    setName(split.name);
    setFormatValue(split.format.value);
  };

  const close = () => {
    abort.cancel();
    setPending(false);
    onOpenChange(false);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pending || !format || !entry) return;
    setTried(true);
    // Enter can arrive before the field blurs: resolve a typed extension here too, so "notes.md" saves as notes.md.
    const split = splitExtension(trimmed, formats);
    const useName = split ? split.name.trim() : trimmed;
    const useFormat = split?.format ?? format;
    if (split) {
      setName(useName);
      setFormatValue(useFormat.value);
    }
    if (fileNameError(useName)) {
      nameRef.current?.focus();
      return;
    }
    const useFileName = `${useName}.${useFormat.extension}`;
    const useReplaces = !!entry.folder.files?.some((f) => f.toLowerCase() === useFileName.toLowerCase());
    // The split name collides with a file the warning was not showing yet: stop, so the warning and Replace are seen first.
    if (split && useReplaces && !replaces) return;
    const signal = abort.next();
    setError(null);
    setPending(true);
    try {
      await onExport({ name: useName, fileName: useFileName, format: useFormat, folder: { id: entry.folder.id, path: entry.path }, replaces: useReplaces }, signal);
      if (signal.aborted) return;
      setPending(false);
      onOpenChange(false);
    } catch (err) {
      if (signal.aborted) return;
      setPending(false);
      setError(err instanceof Error && err.message ? err.message : "The export failed. Try again.");
    }
  };

  const options = typeof children === "function" ? (format ? children(format) : null) : children;

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => (v ? onOpenChange(true) : close())}
      title={title}
      description={description}
      sheet
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={pending} variant={replaces ? "destructive" : "primary"}>
            {replaces ? "Replace" : error ? "Try again" : submitLabel}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="grid gap-4 pb-2">
        <fieldset disabled={pending} className="m-0 grid min-w-0 gap-4 border-0 p-0">
          <Field id={nameId} label="Name" error={showIssue}>
            <Input
              id={nameId}
              ref={nameRef}
              data-autofocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={takeExtension}
              invalid={!!showIssue}
              autoComplete="off"
              spellCheck={false}
              suffix={format ? `.${format.extension}` : undefined}
            />
          </Field>

          <div className="grid gap-1.5">
            <label htmlFor={`${id}-where`} className="text-[13px] font-medium">
              Where
            </label>
            <div className="flex min-w-0 gap-2">
              <Select id={`${id}-where`} options={whereOptions} value={folderId} onChange={(e) => setFolderId(e.target.value)} className="min-w-0 flex-1" />
              <Button
                variant="secondary"
                aria-expanded={browsing}
                aria-controls={browsing ? treeId : undefined}
                onClick={() => setBrowsing(!browsing)}
                iconRight={<Chevron open={browsing} />}
                className="flex-none"
              >
                Browse
              </Button>
            </div>
            {browsing && (
              <div id={treeId}>
                <TreeView
                  // The open branches lead to the start folder, so the tree starts again when the first folders come.
                  key={folders.length ? "folders" : "empty"}
                  label="Folders"
                  items={toNodes(folders)}
                  selected={folderId ? [folderId] : []}
                  onSelectedChange={(ids) => {
                    const next = ids[0];
                    if (next && !index.get(next)?.folder.readOnly) setFolderId(next);
                  }}
                  defaultExpanded={entry ? entry.ancestors : []}
                  maxHeight={168}
                  className="mt-1"
                />
              </div>
            )}
          </div>

          {/* Under Where, next to the name and folder that cause it. */}
          {replaces && entry && format && (
            <div className="flex items-start gap-2 rounded-[10px] border border-amber-500/35 bg-amber-500/8 px-3 py-2.5 text-[12.5px] leading-relaxed text-amber-800 dark:text-amber-300">
              {WarnIcon}
              <p className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                “{fileName}” is already in {entry.path.slice(-2).join(" / ")}. Exporting replaces it.{" "}
                <button
                  type="button"
                  onClick={() => setName(freeName(trimmed, format.extension, entry.folder.files))}
                  className="rounded-[4px] font-medium underline underline-offset-2 hover:no-underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
                >
                  Keep both
                </button>
              </p>
            </div>
          )}

          {formats.length > 1 ? (
            <Field id={`${id}-format`} label="Format" hint={format?.description}>
              <Select id={`${id}-format`} options={formats.map((f) => ({ value: f.value, label: f.label }))} value={format?.value} onChange={(e) => setFormatValue(e.target.value)} />
            </Field>
          ) : (
            format?.description && <p className="text-xs text-muted-foreground">{format.description}</p>
          )}

          {options && <div className="grid gap-3">{options}</div>}
        </fieldset>

        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-[10px] border border-red-500/30 bg-red-500/8 px-3 py-2.5 text-[12.5px] leading-relaxed text-red-700 dark:text-red-300">
            {WarnIcon}
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{error}</span>
          </p>
        )}

        <p role="status" className="sr-only">
          {pending ? `Exporting ${fileName} to ${entry?.path.join(" / ")}` : ""}
        </p>
      </form>
    </Dialog>
  );
}
