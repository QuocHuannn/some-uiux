"use client";

import { Fragment, useDeferredValue, useId, useState } from "react";
import type { PropTable } from "@/content/types";
import { Inline } from "./inline";

/** Above this many props the list gets a filter field. */
const FILTER_FROM = 8;

/** `a / b` names and long union types may break after their separators (a <wbr>, so copied text stays clean). */
function Breakable({ text }: { text: string }) {
  return text.split(/(?<=[/|,])/).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ));
}

/**
 * A props reference as stacked rows: the name, its type and default on one line, the description under them at the
 * full width of the column, so a long type never squeezes the description and nothing scrolls sideways on a phone.
 * Long lists get a filter over name, type and description, with the count announced.
 */
export function PropsTable({ table }: { table: PropTable }) {
  const id = useId();
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query).trim().toLowerCase();
  const rows = q ? table.rows.filter((r) => `${r.name} ${r.type} ${r.description}`.toLowerCase().includes(q)) : table.rows;
  const filterable = table.rows.length > FILTER_FROM;
  const label = table.title ? `${table.title} props` : "Props";
  return (
    <div className="min-w-0">
      {table.title && <h3 className="mb-2 text-[14px] font-semibold tracking-tight">{table.title}</h3>}
      <div className="overflow-hidden rounded-xl border bg-card">
        {filterable && (
          <div className="flex items-center gap-2 border-b bg-muted/30 px-3 py-2">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground">
              <circle cx="7" cy="7" r="4.25" />
              <path d="m10.25 10.25 3.25 3.25" />
            </svg>
            <label htmlFor={`${id}-q`} className="sr-only">
              Filter {label.toLowerCase()}
            </label>
            <input
              id={`${id}-q`}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && query) {
                  e.preventDefault();
                  setQuery("");
                }
              }}
              placeholder={`Filter ${table.rows.length} props`}
              autoComplete="off"
              spellCheck={false}
              className="h-8 min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
            />
            <span aria-live="polite" className="shrink-0 text-[12px] text-muted-foreground tabular-nums">
              {q ? `${rows.length} of ${table.rows.length}` : ""}
            </span>
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:size-10"
                aria-label="Clear filter"
              >
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="size-3.5">
                  <path d="m4.5 4.5 7 7m0-7-7 7" />
                </svg>
              </button>
            )}
          </div>
        )}
        <ul aria-label={label} className="divide-y">
          {rows.map((r) => (
            <li key={r.name} className="flex flex-col gap-1.5 px-4 py-3">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <code className="font-mono text-[13px] font-semibold break-words text-foreground"><Breakable text={r.name} /></code>
                <code className="max-w-full rounded-md bg-muted px-1.5 py-0.5 font-mono text-[12px] leading-relaxed break-words text-muted-foreground"><Breakable text={r.type} /></code>
                {r.default && (
                  <span className="text-[12px] text-muted-foreground">
                    Default <code className="font-mono text-[12px] text-foreground">{r.default}</code>
                  </span>
                )}
              </div>
              <p className="text-[13.5px] leading-relaxed text-pretty text-muted-foreground">
                <Inline text={r.description} />
              </p>
            </li>
          ))}
          {rows.length === 0 && <li className="px-4 py-6 text-center text-[13px] text-muted-foreground">No prop matches “{query.trim()}”.</li>}
        </ul>
      </div>
    </div>
  );
}
