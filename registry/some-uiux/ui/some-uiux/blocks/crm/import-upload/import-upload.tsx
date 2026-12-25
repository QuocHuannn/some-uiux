"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Select } from "@/components/ui/some-uiux/select";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { Switch } from "@/components/ui/some-uiux/switch";
import { DEFAULT_LIMITS, readFile } from "../import-core";
import type { EncodingId, ImportLimits, ReadOptions, ReadResult, Separator } from "../import-core";
import { ENCODING_OPTIONS, SEPARATOR_OPTIONS, accepts, countWord, encodingLine, formatSize, summaryLine, tooLargeText } from "./import-upload-utils";

export * from "./import-upload-utils";

/**
 * Import Upload: the first step of an import. A drop zone that is a button, then the file as it was read: encoding,
 * separator and header menus that reread without moving focus, a preview of the first rows, and an alert with the
 * names before and after when the text is in an old Vietnamese font.
 */
export interface ImportUploadProps {
  /** Every read: the first and each reread from the encoding, separator and header menus. */
  onRead?: (read: ReadResult, file: File, opts: ReadOptions) => void;
  /** A file to read as if it was dropped, such as a sample. Changing it reads the new one; undefined empties the block. */
  source?: File;
  /** Show a result you read yourself (on a server, say) instead of reading here. Give `file` with it. */
  read?: ReadResult;
  file?: { name: string; size: number };
  /** Called when a menu changes while `read` is controlled: reread on your side. Without it the menus are read only. */
  onOptions?: (opts: ReadOptions) => void;
  /** "vi" tries Windows-1258 before 1252 and looks for TCVN3 and VNI text. */
  locale?: string;
  /** Default 50 MB, 200,000 rows. Above them the block says so and asks for a smaller file or a server import. */
  limits?: ImportLimits;
  /** File types for the picker. Default ".csv,.tsv,.txt". */
  accept?: string;
  /** A line under the drop zone, such as links to sample files. */
  sample?: ReactNode;
  /** Rows in the preview. Default 5. */
  previewRows?: number;
  /** Called when the file is removed with the X. */
  onClear?: () => void;
  className?: string;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const FileGlyph = () => (
  <svg {...svg} strokeWidth="1.3" className="size-[18px]">
    <path d="M4 1.8h5.2L12.5 5v8.2a1 1 0 0 1-1 1h-7.5a1 1 0 0 1-1-1V2.8a1 1 0 0 1 1-1Z" />
    <path d="M9 1.9V5h3.3" />
    <path d="M5.3 7.6h5.4v4.6H5.3ZM5.3 9.9h5.4M8 7.6v4.6" strokeWidth="1" />
  </svg>
);
const UploadGlyph = () => (
  <svg {...svg} strokeWidth="1.4" className="size-4">
    <path d="M8 10.2V2.8M5.2 5.4 8 2.6l2.8 2.8M3 9.5v2.2a1.3 1.3 0 0 0 1.3 1.3h7.4a1.3 1.3 0 0 0 1.3-1.3V9.5" />
  </svg>
);
const CheckGlyph = () => (
  <svg {...svg} strokeWidth="1.7" className="size-3">
    <path d="m3.2 8.4 3 3 6.6-6.8" />
  </svg>
);
const CloseGlyph = () => (
  <svg {...svg} strokeWidth="1.6">
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
);
const WarnGlyph = () => (
  <svg {...svg} strokeWidth="1.5" className="size-4">
    <path d="M8 2.2 14.2 13a.9.9 0 0 1-.8 1.3H2.6a.9.9 0 0 1-.8-1.3L8 2.2ZM8 6.4v3M8 11.6v.1" />
  </svg>
);

interface Loaded {
  file: File | { name: string; size: number };
  result: ReadResult | null;
  opts: ReadOptions;
}

export function ImportUpload({ onRead, source, read, file, onOptions, locale, limits = DEFAULT_LIMITS, accept = ".csv,.tsv,.txt", sample, previewRows = 5, onClear, className }: ImportUploadProps) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [reading, setReading] = useState(false);
  const [rejected, setRejected] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const token = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const ids = useId();
  // Converting removes the Convert button, so focus goes to the encoding menu that now says what was done.
  const encoding = useRef<HTMLSelectElement>(null);
  const refocus = useRef(false);
  const onReadRef = useRef(onRead);
  // Before the layout effect below, which starts a read that calls it.
  useLayoutEffect(() => {
    onReadRef.current = onRead;
  });

  const controlled = read !== undefined;

  const showReading = (f: File, opts: ReadOptions) => {
    setReading(true);
    setRejected(null);
    setLoaded((prev) => ({ file: f, result: prev?.file === f ? prev.result : null, opts }));
  };
  const load = useCallback(
    async (f: File, opts: ReadOptions) => {
      const mine = ++token.current;
      const result = await readFile(f, opts, { locale, limits });
      if (mine !== token.current) return;
      setLoaded({ file: f, result, opts });
      setReading(false);
      onReadRef.current?.(result, f, opts);
    },
    [locale, limits],
  );
  const run = (f: File, opts: ReadOptions) => {
    showReading(f, opts);
    void load(f, opts);
  };

  // A new `source` is read as if it had been dropped; undefined empties the block. The block shows the change at once;
  // the read starts, and the one before it is dropped, in the same commit, so an old result cannot land in between.
  const [shownSource, setShownSource] = useState<File | undefined>(undefined);
  if (!controlled && source !== shownSource) {
    setShownSource(source);
    if (source) showReading(source, {});
    else {
      setLoaded(null);
      setReading(false);
    }
  }
  const lastSource = useRef<File | undefined>(undefined);
  useLayoutEffect(() => {
    if (controlled || source === lastSource.current) return;
    lastSource.current = source;
    if (source) void load(source, {});
    else token.current++;
  }, [source, controlled, load]);

  const take = (files: FileList | File[] | null | undefined) => {
    const f = files?.[0];
    if (!f) return;
    if (!accepts(accept, f)) {
      setRejected(`${f.name} is not a ${accept.replace(/\./g, "").split(",").join(", ").toUpperCase()} file.`);
      return;
    }
    run(f, {});
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    take(e.dataTransfer.files);
  };

  const clear = () => {
    token.current++;
    setLoaded(null);
    setReading(false);
    if (input.current) input.current.value = "";
    onClear?.();
  };

  const shown: Loaded | null = controlled ? { file: file ?? { name: "File", size: 0 }, result: read, opts: {} } : loaded;
  const result = shown?.result ?? null;
  const ok = result?.status === "ok" ? result : null;
  useEffect(() => {
    if (ok && refocus.current) {
      refocus.current = false;
      encoding.current?.focus();
    }
  }, [ok]);

  const change = (next: ReadOptions) => {
    if (controlled) onOptions?.(next);
    else if (loaded && loaded.file instanceof File) run(loaded.file, next);
  };
  // The menus show what was read (or what was chosen while it rereads).
  const current: Required<ReadOptions> = {
    encoding: shown?.opts.encoding ?? (ok ? ok.encoding : result?.status === "legacy-font" ? result.font : "utf-8"),
    separator: shown?.opts.separator ?? (ok ? ok.separator : ","),
    header: shown?.opts.header ?? (ok ? ok.header : true),
  };

  return (
    <div className={cn("w-full text-[13.5px] text-foreground", className)}>
      <input ref={input} type="file" accept={accept} tabIndex={-1} aria-hidden="true" className="hidden" onChange={(e) => take(e.target.files)} />
      {!shown ? (
        <>
          <button
            type="button"
            onClick={() => input.current?.click()}
            onDragOver={(e) => (e.preventDefault(), setDragging(true))}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            aria-describedby={`${ids}-hint`}
            className={cn(
              "flex w-full cursor-pointer flex-col items-center gap-3 rounded-2xl border border-dashed bg-[color-mix(in_srgb,var(--muted)_40%,var(--card))] px-6 py-10 text-center outline-none transition-colors duration-(--su-dur-fast)",
              "hover:bg-muted/60 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              dragging && "border-foreground/50 bg-muted",
            )}
          >
            <span className="grid size-9 mb-px place-items-center rounded-[10px] bg-card text-muted-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.05)]">
              <UploadGlyph />
            </span>
            <span className="tracking-[0.2px]">Drop a spreadsheet, or choose a file</span>
            <span id={`${ids}-hint`} className="text-[12.5px] text-muted-foreground">
              CSV or TSV, up to {formatSize(limits.bytes)} or {limits.rows.toLocaleString("en-US")} rows. Nothing is saved until you press Import.
            </span>
          </button>
          {rejected && (
            <p role="alert" className="mt-2 text-[12.5px] text-red-700 dark:text-red-300">
              {rejected}
            </p>
          )}
          {sample && <div className="mt-3.5 text-[12.5px] text-muted-foreground">{sample}</div>}
        </>
      ) : (
        <section aria-label="Uploaded file" aria-busy={reading || undefined} className="overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
          <div data-slot="head" className="px-3 pt-[7px] pb-3.5">
            <div className="flex items-center gap-3 rounded-xl border bg-card p-3 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
              <span className="grid size-9 flex-none place-items-center rounded-[9px] bg-muted text-muted-foreground">
                <FileGlyph />
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{shown.file.name}</div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
                  <span>{formatSize(shown.file.size)}</span>
                  <span aria-hidden="true">·</span>
                  <FileStatus result={result} reading={reading} />
                </div>
              </div>
              {!controlled && <Button variant="ghost" size="sm" className="-mr-1.5" aria-label={`Remove ${shown.file.name}`} icon={<CloseGlyph />} onClick={clear} />}
            </div>
            {ok && <p className="px-2.5 text-[12.5px] leading-4 text-muted-foreground">{summaryLine(ok)}</p>}
          </div>

          {result?.status === "too-large" && (
            <p role="alert" className="mx-3 mb-3 rounded-xl border border-red-500/25 bg-red-500/[0.06] p-3 text-[13px] text-red-800 dark:text-red-200">
              {tooLargeText(result.size, result.rows, result.limits)}
            </p>
          )}
          {result?.status === "unreadable" && (
            <p role="alert" className="mx-3 mb-3 rounded-xl border border-red-500/25 bg-red-500/[0.06] p-3 text-[13px] text-red-800 dark:text-red-200">
              {result.reason} Try another encoding or separator below.
            </p>
          )}

          {(ok || result?.status === "unreadable" || result?.status === "legacy-font") && (
            <div data-slot="opts" className="border-t px-5 pt-3 pb-3">
              <div data-slot="opts-row" className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <div data-slot="opt" className="flex items-center gap-[9.5px]">
                  <label htmlFor={`${ids}-enc`} className="text-[12.5px] text-muted-foreground">
                    Encoding
                  </label>
                  <Select ref={encoding} id={`${ids}-enc`} size="sm" className="w-[237px]" options={ENCODING_OPTIONS} value={current.encoding} disabled={controlled && !onOptions} onChange={(e) => change({ ...shown.opts, encoding: e.target.value as EncodingId })} />
                </div>
                <div data-slot="opt" className="flex items-center gap-[9.5px]">
                  <label htmlFor={`${ids}-sep`} className="text-[12.5px] text-muted-foreground">
                    Separator
                  </label>
                  <Select id={`${ids}-sep`} size="sm" className="w-[100px]" options={SEPARATOR_OPTIONS} value={current.separator} disabled={controlled && !onOptions} onChange={(e) => change({ ...shown.opts, separator: e.target.value as Separator })} />
                </div>
                <div className="flex basis-full items-center gap-3">
                  <Switch label="First row is a header" checked={current.header} disabled={controlled && !onOptions} onCheckedChange={(header) => change({ ...shown.opts, header })} />
                  {ok && (
                    <span role="status" className="text-[12.5px] text-muted-foreground">
                      {encodingLine(ok)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {result?.status === "legacy-font" && (
            <div role="alert" className="mx-3 mb-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.07] p-3.5">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 text-amber-700 dark:text-amber-300">
                  <WarnGlyph />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">This file is saved in an old Vietnamese font ({result.font === "tcvn3" ? "TCVN3" : "VNI"}).</p>
                  <p className="mt-0.5 text-[12.5px] text-muted-foreground">Names show as broken letters. Converting reads them as Unicode; the file itself is not changed.</p>
                  <div className="mt-3 overflow-hidden rounded-lg border bg-card">
                    <table className="w-full text-left text-[12.5px]">
                      <caption className="sr-only">Names in the file and as they read after converting</caption>
                      <thead>
                        <tr className="bg-muted/50 text-muted-foreground">
                          <th scope="col" className="px-3 py-1.5 font-medium">In the file</th>
                          <th scope="col" className="px-3 py-1.5 font-medium">After converting</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.samples.map((s) => (
                          <tr key={s.before} className="border-t">
                            <td className="px-3 py-1.5 font-mono">{s.before}</td>
                            <td className="px-3 py-1.5 font-mono">{s.after}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Button
                    size="sm"
                    className="mt-3"
                    onClick={() => {
                      refocus.current = true;
                      change({ ...shown.opts, encoding: result.font });
                    }}
                    disabled={controlled && !onOptions}
                  >
                    Convert to Unicode
                  </Button>
                </div>
              </div>
            </div>
          )}

          {ok && (
            // Wide files scroll sideways: the region takes focus so keyboard users can scroll it too.
            <div role="region" aria-label={`Preview of ${shown.file.name}`} tabIndex={0} className={cn("overflow-x-auto border-t", focusRing, "focus-visible:-outline-offset-2")}>
              <table className="w-full min-w-max border-collapse text-left text-[13px]">
                <caption className="sr-only">
                  Preview of the first {countWord(Math.min(previewRows, ok.table.rows.length), "row")} of {shown.file.name}
                </caption>
                <thead>
                  <tr className="bg-[color-mix(in_srgb,var(--muted)_70%,var(--card))] text-muted-foreground">
                    <th scope="col" className="w-[66px] min-w-[66px] py-[7px] pl-5 font-normal">Row</th>
                    {ok.table.columns.map((c, i) => (
                      <th key={i} scope="col" className="px-3 py-[7px] font-normal whitespace-nowrap">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ok.table.rows.slice(0, previewRows).map((row, r) => (
                    <tr key={r} className="border-t">
                      <td className="py-[8.08px] pl-5 text-muted-foreground tabular-nums">{ok.table.lines[r]}</td>
                      {row.map((cell, c) => (
                        <td key={c} className="px-3 py-[8.08px] whitespace-nowrap">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function FileStatus({ result, reading }: { result: ReadResult | null; reading: boolean }) {
  if (reading || !result)
    return (
      <span className="inline-flex items-center gap-1.5">
        <Spinner label="" className="size-3" />
        Reading…
      </span>
    );
  if (result.status === "ok")
    return (
      <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
        <CheckGlyph />
        Uploaded
      </span>
    );
  if (result.status === "legacy-font") return <span className="font-medium text-amber-700 dark:text-amber-300">Old font</span>;
  return <span className="font-medium text-red-700 dark:text-red-300">{result.status === "too-large" ? "Too large" : "Could not read"}</span>;
}
