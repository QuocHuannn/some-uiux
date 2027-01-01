"use client";

import { Fragment, useDeferredValue, useId, useState } from "react";
import { Icon } from "@/components/site/icons";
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
 * A props reference: name, what it does, type and default. Side by side where there is room, stacked on a phone, so
 * nothing scrolls sideways. Long lists get a filter over name, type and description, with the count announced.
 */
export function PropsTable({ table }: { table: PropTable }) {
  const id = useId();
  const [query, setQuery] = useState("");
  /** A phone shows the first six until it is asked for the rest (item.css). */
  const [all, setAll] = useState(table.rows.length <= 7);
  const q = useDeferredValue(query).trim().toLowerCase();
  const rows = q ? table.rows.filter((r) => `${r.name} ${r.type} ${r.description}`.toLowerCase().includes(q)) : table.rows;
  const label = table.title ? `${table.title} props` : "Props";
  return (
    <div className="ip-props" data-all={all || q ? "" : undefined}>
      {(table.title || table.rows.length > FILTER_FROM) && (
        <div className="ip-props-top">
          {table.title && <h3>{table.title}</h3>}
          {table.rows.length > FILTER_FROM && (
            <div className="ip-filter">
              <Icon name="search" />
              <label htmlFor={id} className="sr-only">
                Filter {label.toLowerCase()}
              </label>
              <input
                id={id}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Escape" || !query) return;
                  e.preventDefault();
                  setQuery("");
                }}
                placeholder={`Filter ${table.rows.length} props`}
                autoComplete="off"
                spellCheck={false}
              />
              <span aria-live="polite">{q ? `${rows.length} of ${table.rows.length}` : ""}</span>
              {query && (
                <button type="button" className="site-ib" aria-label="Clear the filter" onClick={() => setQuery("")}>
                  <Icon name="close" />
                </button>
              )}
            </div>
          )}
        </div>
      )}
      <ul aria-label={label} className="ip-rows">
        {rows.map((r) => (
          <li key={r.name}>
            <code>
              <Breakable text={r.name} />
            </code>
            <p>
              <Inline text={r.description} />
            </p>
            <div>
              {/* A row about the whole item has no type. */}
              {!/^[-–]?$/.test(r.type) && (
                <code>
                  <Breakable text={r.type} />
                </code>
              )}
              {r.default && (
                <span>
                  Default <code>{r.default}</code>
                </span>
              )}
            </div>
          </li>
        ))}
        {rows.length === 0 && <li>No prop matches “{query.trim()}”.</li>}
      </ul>
      {!all && !q && (
        <button type="button" className="site-btn" onClick={() => setAll(true)}>
          All {table.rows.length} props
        </button>
      )}
    </div>
  );
}
