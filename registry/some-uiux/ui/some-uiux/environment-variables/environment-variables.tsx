"use client";
/** @registry name="environment-variables" type="ui" title="Environment Variables" description="The variables an app or sandbox runs with: secrets masked to their last 4 characters, reveal one or all for a while, copy a value or the whole list as .env, missing required ones flagged, search when the list is long." */
// Adapted from vercel/ai-elements (Apache-2.0, © 2023 Vercel, Inc.) packages/elements/src/environment-variables.tsx @ca8be60. Modified by some-uiux.

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Switch } from "@/components/ui/some-uiux/switch";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";

export interface EnvVariable {
  name: string;
  /** Leave it out (or "") for a variable that is not set. */
  value?: string;
  /** Masked until revealed. Default: guessed from the name (KEY, SECRET, TOKEN, PASSWORD, PRIVATE, DSN, CREDENTIAL). */
  secret?: boolean;
  /** Flags the variable as Missing when it has no value. */
  required?: boolean;
  description?: string;
  /** Where the value comes from, e.g. `.env.local` or "Project settings". */
  source?: string;
}

export type EnvCopyFormat = "value" | "dotenv";

export interface EnvironmentVariablesProps {
  variables: EnvVariable[];
  /** Heading. Default "Environment variables". */
  title?: string;
  /** The environment, shown next to the title (e.g. "Preview"). */
  environment?: string;
  /** Show every value (controlled). */
  revealed?: boolean;
  defaultRevealed?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
  /** Revealed values mask themselves again after this many ms, and when the tab is hidden. Default 30000; 0 keeps them shown. */
  revealTimeout?: number;
  /** A value or the whole list was copied. The list is copied as .env lines. */
  onCopy?: (format: EnvCopyFormat, text: string, variable?: EnvVariable) => void;
  /** Show "Copy .env". Default true. */
  copyAll?: boolean;
  /** Show a search field from this many variables. Default 8; 0 never. */
  searchFrom?: number;
  /** Shown when there are no variables. */
  empty?: ReactNode;
  className?: string;
}

const SECRET_NAME = /KEY|SECRET|TOKEN|PASSWORD|PASSWD|PRIVATE|DSN|CREDENTIAL|SALT|SIGNING|AUTH/i;
/** Whether a variable is masked: its own `secret`, else a guess from the name. */
export const isSecret = (v: EnvVariable) => v.secret ?? SECRET_NAME.test(v.name);

/** `NAME=value` lines; values with spaces, quotes, `#` or `=` are double-quoted and escaped. */
export function toDotenv(vars: EnvVariable[]): string {
  return vars
    .map((v) => {
      const val = v.value ?? "";
      const quoted = /[\s"'#=\\]/.test(val) ? `"${val.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n")}"` : val;
      return `${v.name}=${quoted}`;
    })
    .join("\n");
}

/** Dots for a masked value, then its last 4 characters when it is long enough that they give nothing away. */
export function maskValue(value: string): { dots: string; tail: string } {
  return { dots: "•".repeat(Math.min(12, Math.max(6, value.length - 4))), tail: value.length >= 16 ? value.slice(-4) : "" };
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const EyeGlyph = ({ off }: { off: boolean }) => (
  <svg {...S} className="size-3.5">
    <path d="M1.75 8S4 3.75 8 3.75 14.25 8 14.25 8 12 12.25 8 12.25 1.75 8 1.75 8Z" />
    <circle cx="8" cy="8" r="2" />
    {off && <path d="m2.5 2.5 11 11" />}
  </svg>
);
const CopyGlyph = () => (
  <svg {...S} className="size-3.5">
    <rect x="5.25" y="5.25" width="8" height="8" rx="1.75" />
    <path d="M10.75 5.25V4A1.75 1.75 0 0 0 9 2.25H4A1.75 1.75 0 0 0 2.25 4v5A1.75 1.75 0 0 0 4 10.75h1.25" />
  </svg>
);
const CheckGlyph = () => (
  <svg {...S} className="size-3.5">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const SearchGlyph = () => (
  <svg {...S} className="size-3.5">
    <circle cx="7" cy="7" r="4.25" />
    <path d="m10.25 10.25 3.5 3.5" />
  </svg>
);

const iconButton = cn(
  "inline-flex size-7 flex-none cursor-pointer items-center justify-center rounded-[7px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.06] hover:text-foreground disabled:pointer-events-none disabled:opacity-40 aria-pressed:text-foreground pointer-coarse:size-9",
  focusRing,
);

/** Environment variables with masked secrets, reveal, copy and missing-value flags. The block stores nothing; values stay in memory. */
export function EnvironmentVariables({
  variables,
  title = "Environment variables",
  environment,
  revealed: revealedProp,
  defaultRevealed = false,
  onRevealedChange,
  revealTimeout = 30_000,
  onCopy,
  copyAll = true,
  searchFrom = 8,
  empty,
  className,
}: EnvironmentVariablesProps) {
  const [ownAll, setOwnAll] = useState(defaultRevealed);
  const all = revealedProp ?? ownAll;
  const [shown, setShown] = useState<ReadonlySet<string>>(() => new Set());
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [live, setLive] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const searchId = useId();

  const setAll = (v: boolean) => {
    if (revealedProp === undefined) setOwnAll(v);
    onRevealedChange?.(v);
    if (!v) setShown(new Set());
  };
  const anyShown = all || shown.size > 0;

  // Masks come back after the timeout and when the tab is hidden.
  const hide = useRef(() => {});
  useEffect(() => {
    hide.current = () => {
      setShown(new Set());
      if (all) setAll(false);
    };
  });
  useEffect(() => {
    if (!anyShown) return;
    const onVis = () => document.visibilityState === "hidden" && hide.current();
    document.addEventListener("visibilitychange", onVis);
    const t = revealTimeout > 0 ? setTimeout(() => hide.current(), revealTimeout) : undefined;
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      clearTimeout(t);
    };
  }, [anyShown, all, shown, revealTimeout]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const missing = variables.filter((v) => v.required && !v.value).length;
  const q = query.trim().toLowerCase();
  const list = useMemo(() => (q ? variables.filter((v) => v.name.toLowerCase().includes(q) || v.description?.toLowerCase().includes(q)) : variables), [variables, q]);
  const searchable = searchFrom > 0 && variables.length >= searchFrom;
  const secrets = variables.some(isSecret);

  const copy = async (key: string, text: string, format: EnvCopyFormat, v?: EnvVariable) => {
    try {
      await writeClipboard(text);
    } catch {
      return;
    }
    onCopy?.(format, text, v);
    setCopied(key);
    setLive(v ? `${v.name} copied` : `${variables.length} variables copied as .env`);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 1600);
  };

  return (
    <section data-slot="environment-variables" aria-label={title} className={cn("@container min-w-0 overflow-hidden rounded-[14px] border border-border bg-card text-card-foreground", className)}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border bg-muted/40 px-3 py-2.5 @[30rem]:px-4">
        <div className="flex min-w-0 flex-1 basis-[15rem] flex-col">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="m-0 truncate text-[13.5px] font-semibold">{title}</h3>
            {environment && <span className="flex-none rounded-full bg-foreground/[0.06] px-2 py-0.5 text-[11.5px] font-medium text-foreground/80">{environment}</span>}
          </div>
          <p className="m-0 mt-0.5 text-[12.5px] text-muted-foreground">
            {variables.length} {variables.length === 1 ? "variable" : "variables"}
            {missing > 0 && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="font-medium text-red-700 dark:text-red-400">{missing} missing</span>
              </>
            )}
          </p>
        </div>
        <div className="flex flex-none items-center gap-3">
          {secrets && <Switch checked={all} onCheckedChange={setAll} label={<span className="text-[12.5px] text-muted-foreground">Show values</span>} />}
          {copyAll && variables.length > 0 && (
            <button type="button" onClick={() => copy("__all", toDotenv(variables), "dotenv")} className={cn("inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[8px] px-2 text-[12.5px] font-medium text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.06] hover:text-foreground pointer-coarse:h-9", focusRing)}>
              {copied === "__all" ? <CheckGlyph /> : <CopyGlyph />}
              {copied === "__all" ? "Copied" : "Copy .env"}
            </button>
          )}
        </div>
      </header>
      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
      {searchable && (
        <div className="border-b border-border px-3 py-2 @[30rem]:px-4">
          <label htmlFor={searchId} className="sr-only">
            Search variables
          </label>
          <div className="flex h-8 items-center gap-2 rounded-[8px] border border-border bg-background px-2.5 text-muted-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring focus-within:outline-solid pointer-coarse:h-10">
            <SearchGlyph />
            <input id={searchId} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search variables" autoComplete="off" spellCheck={false} className="h-full min-w-0 flex-1 bg-transparent text-[13px] text-foreground outline-none [&::-webkit-search-cancel-button]:hidden placeholder:text-muted-foreground" />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className={cn("-mr-1 inline-flex size-6 flex-none cursor-pointer items-center justify-center rounded-[6px] text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground pointer-coarse:size-8", focusRing)}>
                <svg {...S} className="size-3.5">
                  <path d="m4.5 4.5 7 7m0-7-7 7" />
                </svg>
              </button>
            )}
          </div>
        </div>
      )}
      {variables.length === 0 ? (
        <div className="px-4 py-8 text-center text-[13.5px] text-muted-foreground">{empty ?? "No environment variables."}</div>
      ) : list.length === 0 ? (
        <div className="px-4 py-8 text-center text-[13.5px] text-muted-foreground">No variable matches “{query.trim()}”.</div>
      ) : (
        <ul aria-label="Variables" className="m-0 list-none divide-y divide-border p-0">
          {list.map((v) => {
            const secret = isSecret(v);
            const set = !!v.value;
            const visible = !secret || all || shown.has(v.name);
            const isMissing = !!v.required && !set;
            const { dots, tail } = maskValue(v.value ?? "");
            return (
              <li key={v.name} className="flex flex-col gap-1.5 px-3 py-2.5 @[34rem]:flex-row @[34rem]:items-center @[34rem]:gap-4 @[30rem]:px-4">
                <div className="flex min-w-0 flex-col gap-0.5 @[34rem]:w-[42%] @[34rem]:flex-none">
                  <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <code className="min-w-0 font-mono text-[12.5px] font-medium break-all text-foreground">{v.name}</code>
                    {isMissing ? (
                      <span className="rounded-full bg-red-500/[0.12] px-1.5 py-px text-[11px] font-medium text-red-700 dark:bg-red-400/15 dark:text-red-300">Missing</span>
                    ) : v.required ? (
                      <span className="rounded-full bg-foreground/[0.06] px-1.5 py-px text-[11px] font-medium text-muted-foreground">Required</span>
                    ) : null}
                  </div>
                  {(v.description || v.source) && (
                    <p className="m-0 text-[12px] leading-snug text-muted-foreground">
                      {v.description}
                      {v.description && v.source && <span aria-hidden="true"> · </span>}
                      {v.source && <span className="font-mono text-[11.5px]">{v.source}</span>}
                    </p>
                  )}
                </div>
                <div className="flex min-w-0 flex-1 items-center gap-1">
                  <div className={cn("flex h-8 min-w-0 flex-1 items-center rounded-[8px] px-2.5 font-mono text-[12.5px]", isMissing ? "border border-dashed border-red-500/40 dark:border-red-400/40" : "bg-foreground/[0.04] dark:bg-foreground/[0.06]")}>
                    {!set ? (
                      <span className="font-sans text-[12.5px] text-muted-foreground italic">Not set</span>
                    ) : visible ? (
                      <span className="min-w-0 truncate text-foreground" title={v.value}>
                        {v.value}
                      </span>
                    ) : (
                      <span className="min-w-0 truncate tracking-[0.08em] text-muted-foreground">
                        <span aria-hidden="true">
                          {dots}
                          <span className="text-foreground">{tail}</span>
                        </span>
                        <span className="sr-only">{tail ? `Hidden, ends in ${tail.split("").join(" ")}` : "Hidden"}</span>
                      </span>
                    )}
                  </div>
                  {!secret && secrets && <span aria-hidden="true" className="size-7 flex-none pointer-coarse:size-9" />}
                  {secret && (
                    <button type="button" disabled={!set || all} aria-pressed={visible && set} aria-label={`Show ${v.name}`} onClick={() => setShown((s) => {
                      const n = new Set(s);
                      if (!n.delete(v.name)) n.add(v.name);
                      return n;
                    })} className={iconButton}>
                      <EyeGlyph off={visible && set} />
                    </button>
                  )}
                  <button type="button" disabled={!set} aria-label={copied === v.name ? `${v.name} copied` : `Copy ${v.name}`} onClick={() => copy(v.name, v.value ?? "", "value", v)} className={iconButton}>
                    {copied === v.name ? <CheckGlyph /> : <CopyGlyph />}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
