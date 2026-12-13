"use client";
/** @registry part-of="data-grid" */
// Adapted from sadmann7/tablecn (MIT, © 2024 Sadman Sakib) src/registry/bases/radix/components/data-grid/data-grid-search.tsx @95bb8b1.

import type { ReactTable, RowData } from "@tanstack/react-table";

import * as React from "react";

import type { DataGridFeatures } from "./data-grid-features";

import { useIsoLayoutEffect } from "./data-grid-dom";
import { getIsInGridScope } from "./data-grid-scope";
import { useDebouncedCallback } from "./use-debounced-callback";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { ChevronDownIcon, ChevronUpIcon, XIcon } from "lucide-react";

interface DataGridSearchProps<TData extends RowData> {
  table: ReactTable<DataGridFeatures, TData, unknown>;
}

export function DataGridSearch<TData extends RowData>({
  table,
}: DataGridSearchProps<TData>) {
  return (
    <table.Subscribe
      selector={(state) => ({
        searchOpen: state.searchOpen,
        searchQuery: state.searchQuery,
        matchIndex: state.searchMatchIndex,
        matchCount: table.getSearchMatches().length,
      })}
    >
      {(searchState) => (
        <DataGridSearchContent table={table} {...searchState} />
      )}
    </table.Subscribe>
  );
}

interface DataGridSearchContentProps<
  TData extends RowData,
> extends DataGridSearchProps<TData> {
  searchOpen: boolean;
  searchQuery: string;
  matchIndex: number;
  matchCount: number;
}

const DataGridSearchContent = React.memo(
  DataGridSearchContentImpl,
  (prev, next) => {
    if (prev.table !== next.table) return false;
    if (prev.searchOpen !== next.searchOpen) return false;

    if (!next.searchOpen) return true;

    return (
      prev.matchIndex === next.matchIndex && prev.matchCount === next.matchCount
    );
  },
) as typeof DataGridSearchContentImpl;

function DataGridSearchContentImpl<TData extends RowData>({
  table,
  searchOpen,
  searchQuery,
  matchIndex,
  matchCount,
}: DataGridSearchContentProps<TData>) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const isComposingRef = React.useRef(false);
  const [hasQuery, setHasQuery] = React.useState(searchQuery.length > 0);
  const [prevSearchOpen, setPrevSearchOpen] = React.useState(searchOpen);
  if (searchOpen !== prevSearchOpen) {
    setPrevSearchOpen(searchOpen);
    if (!searchOpen) setHasQuery(false);
  }

  // Focus in the same commit that opens the box (⌘/Ctrl+F renders it synchronously), so no keystroke falls between.
  useIsoLayoutEffect(() => {
    if (searchOpen) {
      inputRef.current?.focus();
      return;
    }

    isComposingRef.current = false;
  }, [searchOpen]);

  React.useEffect(() => {
    if (!searchOpen) return;

    function onEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && getIsInGridScope(table, event.target)) {
        event.preventDefault();
        table.closeSearch();
      }
    }

    document.addEventListener("keydown", onEscape);

    return () => document.removeEventListener("keydown", onEscape);
  }, [searchOpen, table]);

  const debouncedSearch = useDebouncedCallback((query: string) => {
    table.setSearchQuery(query);
  }, 150);

  function onCompositionStart() {
    isComposingRef.current = true;
  }

  function onCompositionEnd(event: React.CompositionEvent<HTMLInputElement>) {
    isComposingRef.current = false;
    const value = event.currentTarget.value;
    setHasQuery(value.length > 0);
    debouncedSearch(value);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    event.stopPropagation();

    if (event.key === "Enter") {
      if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      event.preventDefault();
      if (event.shiftKey) {
        table.goToPrevSearchMatch();
      } else {
        table.goToNextSearchMatch();
      }
    }
  }

  function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    if (isComposingRef.current) return;
    const value = event.target.value;
    setHasQuery(value.length > 0);
    debouncedSearch(value);
  }

  function onClose() {
    table.closeSearch();
  }

  function onPrevMatch() {
    table.goToPrevSearchMatch();
  }

  function onNextMatch() {
    table.goToNextSearchMatch();
  }

  if (!searchOpen) return null;

  return (
    <div
      role="search"
      data-slot="data-grid-search"
      className="absolute inset-e-3 top-3 z-50 flex max-w-[calc(100%-1.5rem)] flex-col gap-1.5 rounded-[12px] border bg-popover p-2 text-popover-foreground shadow-[0_8px_24px_-8px_rgb(0_0_0/0.25)] transition-[opacity,translate] duration-(--su-dur) ease-(--su-ease-out) starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none"
    >
      <div className="flex items-center gap-1.5">
        <Input
          aria-label="Find in grid"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="Find in grid…"
          size="sm"
          className="w-56 min-w-0 max-sm:w-full"
          ref={inputRef}
          defaultValue={searchQuery}
          onChange={onChange}
          onKeyDown={onKeyDown}
          onCompositionStart={onCompositionStart}
          onCompositionEnd={onCompositionEnd}
        />
        <div className="flex flex-none items-center gap-0.5">
          <Button
            aria-label="Previous match"
            variant="ghost"
            size="sm"
            onClick={onPrevMatch}
            onPointerDown={onTriggerPointerDown}
            disabled={matchCount === 0}
           icon={<ChevronUpIcon />} />
          <Button
            aria-label="Next match"
            variant="ghost"
            size="sm"
            onClick={onNextMatch}
            onPointerDown={onTriggerPointerDown}
            disabled={matchCount === 0}
           icon={<ChevronDownIcon />} />
          <Button
            aria-label="Close search"
            variant="ghost"
            size="sm"
            onClick={onClose}
           icon={<XIcon />} />
        </div>
      </div>
      <div
        role="status"
        className="flex items-center gap-1 px-1 text-[12px] whitespace-nowrap text-muted-foreground tabular-nums"
      >
        {matchCount > 0 ? (
          <span>{`${matchIndex + 1} of ${matchCount}`}</span>
        ) : hasQuery ? (
          <span>No results</span>
        ) : (
          <span>Type to search</span>
        )}
      </div>
    </div>
  );
}

function onTriggerPointerDown(event: React.PointerEvent<HTMLButtonElement>) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target.hasPointerCapture(event.pointerId)) {
    target.releasePointerCapture(event.pointerId);
  }

  // Keeps the trigger from taking focus from the input.
  if (event.button === 0 && !event.ctrlKey && event.pointerType === "mouse") {
    event.preventDefault();
  }
}
