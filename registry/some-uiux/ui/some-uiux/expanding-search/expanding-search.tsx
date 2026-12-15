"use client";
/** @registry name="expanding-search" type="ui" title="Expanding Search" description="A search that waits as an icon button: it morphs into a field, results unfold under it grouped and highlighted, arrow keys move through them, and Escape, a choice or an empty blur folds it back into the icon." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/expanding-search/expanding-search.tsx via https://uiarc.dev/r/expanding-search.json (fetched 2026-12-15).

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createPortal, flushSync } from "react-dom";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, SPRING, createSpring, type SpringHandle } from "@/lib/some-uiux/motion";
import { SURFACE } from "../field-class";
import { FLOAT_FADE, FLOAT_SURFACE, useFloating } from "../use-floating";
import { groupItems, rankItems, type ExpandingSearchGroup, type ExpandingSearchItem } from "./expanding-search-utils";

export { groupItems, rankItems, type ExpandingSearchGroup, type ExpandingSearchItem } from "./expanding-search-utils";

export interface ExpandingSearchProps {
  /** Names the button, the field and the results, e.g. "Search projects and docs". */
  label: string;
  items: ExpandingSearchItem[];
  /** Shown before anything is typed, such as recent searches. */
  suggestions?: ExpandingSearchItem[];
  suggestionsLabel?: string;
  placeholder?: string;
  onSelect?: (item: ExpandingSearchItem) => void;
  onExpandedChange?: (expanded: boolean) => void;
  /** The widest the field grows, in px. It never grows past its container. Default 360. */
  expandedWidth?: number;
  maxResults?: number;
  /** Where the button sits: the start or end edge, growing away from it, or the middle, growing to both sides. Default "end". */
  anchor?: "start" | "center" | "end";
  /** A short tip under "No results". */
  emptyHint?: string;
  /** 32 or 36px high (taller on touch screens), to sit next to Buttons of the same size. Default "md". */
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
}

type Mode = "suggestions" | "results" | "empty";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Glass = ({ className }: { className?: string }) => (
  <svg {...S} className={className}>
    <circle cx="7" cy="7" r="4.25" />
    <path d="m10.25 10.25 3.25 3.25" />
  </svg>
);
const Cross = () => (
  <svg {...S} className="size-3.5">
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
);

/** The query inside a title, in ink and medium weight. */
function Match({ text, query }: { text: string; query: string }) {
  const at = query ? text.toLocaleLowerCase().indexOf(query.toLocaleLowerCase()) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-transparent font-medium text-foreground">{text.slice(at, at + query.length)}</mark>
      {text.slice(at + query.length)}
    </>
  );
}

const SIZE = 36;

/** The circle, its radius easing to the field radius as it opens, and the glass centred in the circle. */
const LOOK = {
  sm: {
    root: "h-8 min-w-8 pointer-coarse:h-10 pointer-coarse:min-w-10",
    shell: "rounded-[calc(16px-7px*var(--su-es-open,0))] pointer-coarse:rounded-[calc(20px-11px*var(--su-es-open,0))]",
    glass: "left-[8px] pointer-coarse:left-[12px]",
    input: "pl-[30px] pr-8 text-[13px] pointer-coarse:pl-[36px]",
  },
  md: {
    root: "h-9 min-w-9 pointer-coarse:h-11 pointer-coarse:min-w-11",
    shell: "rounded-[calc(18px-8px*var(--su-es-open,0))] pointer-coarse:rounded-[calc(22px-12px*var(--su-es-open,0))]",
    glass: "left-[10px] pointer-coarse:left-[14px]",
    input: "pl-[34px] pr-9 text-[13.5px] pointer-coarse:pl-[40px]",
  },
} as const;

/**
 * A search that waits as an icon button until it is needed, for headers and toolbars where a full field would crowd
 * the layout. The button morphs into the field, results unfold beneath it, and Escape, choosing a result or leaving
 * the field empty folds it back into the icon. Place it in the space the field may grow into.
 */
export function ExpandingSearch({
  label,
  items,
  suggestions = [],
  suggestionsLabel = "Recent",
  placeholder,
  onSelect,
  onExpandedChange,
  expandedWidth = 360,
  maxResults = 6,
  anchor = "end",
  emptyHint = "Try a shorter word or check the spelling.",
  size: sizeName = "md",
  disabled = false,
  className,
}: ExpandingSearchProps) {
  const look = LOOK[sizeName];
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [focused, setFocused] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const [full, setFull] = useState(expandedWidth);
  const open = useRef(false);
  const size = useRef({ collapsed: SIZE, expanded: expandedWidth });
  const width = useRef<SpringHandle | null>(null);
  /** True while the last highlight move came from the keyboard, so only keyboard moves scroll the list. */
  const keyboard = useRef(false);

  /* ── The width rides a spring; the corner radius follows it, a circle when closed and the field radius when open ── */
  useLayoutEffect(() => {
    const paint = (w: number) => {
      const shell = shellRef.current;
      if (!shell) return;
      const { collapsed, expanded: max } = size.current;
      shell.style.width = `${w}px`;
      shell.style.setProperty("--su-es-open", String(Math.min(1, Math.max(0, (w - collapsed) / Math.max(1, max - collapsed)))));
    };
    width.current ??= createSpring(SIZE, { config: SPRING.glide, onUpdate: paint });
    const root = rootRef.current;
    const shell = shellRef.current;
    if (!root || !shell) return;
    // The field grows to its own limit or its container, whichever is smaller. A container resize is followed at once.
    const measure = () => {
      const collapsed = shell.offsetHeight || SIZE;
      const max = Math.max(collapsed, Math.min(expandedWidth, root.clientWidth));
      size.current = { collapsed, expanded: max };
      setFull(max);
      const goal = open.current ? max : collapsed;
      if (width.current?.running) width.current.set(goal);
      else width.current?.jump(goal);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => {
      ro.disconnect();
      width.current?.stop();
    };
  }, [expandedWidth]);

  // Focus moves inside the same click, so phone keyboards open; the field is inert until this flush makes it focusable.
  function expand() {
    if (open.current || disabled) return;
    open.current = true;
    flushSync(() => {
      setExpanded(true);
      setFocused(true);
    });
    inputRef.current?.focus({ preventScroll: true });
    width.current?.set(size.current.expanded);
    onExpandedChange?.(true);
  }

  const collapse = useCallback(
    (returnFocus: boolean) => {
      if (!open.current) return;
      open.current = false;
      flushSync(() => {
        setExpanded(false);
        setFocused(false);
        setQuery("");
        setActive(-1);
      });
      if (returnFocus) buttonRef.current?.focus({ preventScroll: true });
      width.current?.set(size.current.collapsed);
      onExpandedChange?.(false);
    },
    [onExpandedChange],
  );

  const trimmed = query.trim();
  const results = useMemo(() => rankItems(items, trimmed, maxResults), [items, trimmed, maxResults]);
  const mode: Mode | null = !trimmed ? (suggestions.length ? "suggestions" : null) : results.length ? "results" : "empty";
  const groups = useMemo<ExpandingSearchGroup[]>(
    () => (mode === "suggestions" ? [{ name: suggestionsLabel, items: suggestions }] : mode === "results" ? groupItems(results, items) : []),
    [mode, suggestions, suggestionsLabel, results, items],
  );
  const flat = groups.flatMap((g) => g.items);
  const activeIndex = Math.min(active, flat.length - 1);
  const activeItem = flat[activeIndex];
  const optionId = (item: ExpandingSearchItem) => `${id}-${mode}-${item.id}`;
  const listboxId = `${id}-listbox`;
  const panelOpen = expanded && focused && mode !== null;
  const announcement = !panelOpen ? "" : mode === "empty" ? `No results for ${trimmed}` : mode === "results" ? `${flat.length} ${flat.length === 1 ? "result" : "results"}` : `${flat.length} ${suggestionsLabel.toLocaleLowerCase()} ${flat.length === 1 ? "item" : "items"}`;

  const { floatingRef, style, portalHost, closing } = useFloating<HTMLDivElement, HTMLDivElement>({
    open: panelOpen,
    side: "bottom",
    align: anchor,
    offset: 8,
    anchor: () => shellRef.current,
  });

  // Keyboard moves keep the active row in view; pointer moves never scroll the list under the hand.
  useEffect(() => {
    if (!keyboard.current || !activeItem) return;
    listRef.current?.querySelector<HTMLElement>(`[id="${CSS.escape(optionId(activeItem))}"]`)?.scrollIntoView({ block: "nearest" });
  });

  // The panel's height follows its content on the glide curve, so a new result count grows or shrinks it smoothly.
  const bodyRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const panel = floatingRef.current;
    const body = bodyRef.current;
    if (!panelOpen || !panel || !body || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      panel.style.height = `${body.offsetHeight + 2}px`;
    });
    ro.observe(body);
    return () => ro.disconnect();
  }, [panelOpen, portalHost, floatingRef]);

  function choose(item: ExpandingSearchItem) {
    collapse(true);
    onSelect?.(item);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      collapse(true);
      return;
    }
    if (!panelOpen || !flat.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      keyboard.current = true;
      setActive(activeIndex < 0 ? (step > 0 ? 0 : flat.length - 1) : (activeIndex + step + flat.length) % flat.length);
    } else if (e.key === "Enter" && activeItem) {
      e.preventDefault();
      choose(activeItem);
    }
  }

  return (
    <div ref={rootRef} data-slot="expanding-search" data-anchor={anchor} className={cn("pointer-events-none relative w-full", look.root, className)}>
      <MotionStyle />
      <div
        ref={shellRef}
        data-expanded={expanded || undefined}
        style={{ width: SIZE }}
        className={cn(
          "group/es pointer-events-auto absolute top-0 h-full overflow-hidden text-muted-foreground",
          anchor === "start" ? "left-0" : anchor === "end" ? "right-0" : "inset-x-0 mx-auto",
          SURFACE,
          // A circle while closed, the field radius once open; --su-es-open rides the width spring.
          look.shell,
          "transition-[box-shadow,background-color,color,scale] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
          !expanded && !disabled && "hover:bg-muted hover:text-foreground has-[button:active]:scale-[.96]",
          expanded && "text-foreground",
          "has-[button:focus-visible]:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
          "has-[input:focus]:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
          disabled && "opacity-50",
        )}
      >
        <button
          ref={buttonRef}
          type="button"
          aria-label={label}
          hidden={expanded}
          disabled={disabled}
          onClick={expand}
          className="absolute inset-0 z-[1] cursor-pointer rounded-[inherit] outline-none [-webkit-tap-highlight-color:transparent] disabled:cursor-not-allowed"
        />
        {/* The glass sits at the leading edge: centred in the circle, it rides that edge to its place in the open field. */}
        <Glass className={cn("pointer-events-none absolute top-1/2 size-4 -translate-y-1/2", look.glass)} />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          inert={!expanded}
          value={query}
          placeholder={placeholder ?? label}
          aria-label={label}
          aria-expanded={panelOpen}
          aria-controls={panelOpen && mode !== "empty" ? listboxId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={panelOpen && activeItem ? optionId(activeItem) : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          onChange={(e) => {
            const next = e.target.value;
            setQuery(next);
            setActive(next.trim() ? 0 : -1);
            keyboard.current = false;
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            // Switching windows keeps the search as it was; the field is focused again on return.
            if (!document.hasFocus()) return;
            setFocused(false);
            if (open.current && !inputRef.current?.value.trim()) collapse(false);
          }}
          onKeyDown={onKeyDown}
          // The placeholder waits for the shape to start moving, then fades in; on close it leaves first.
          className={cn(
            "absolute inset-0 size-full truncate bg-transparent text-foreground outline-none placeholder:text-muted-foreground max-sm:text-base",
            look.input,
            "transition-opacity ease-(--su-ease-out) motion-reduce:transition-none",
            expanded ? "opacity-100 delay-75 duration-(--su-dur)" : "opacity-0 duration-[80ms]",
          )}
        />
        {expanded && query && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Clear search"
            data-su-m="pop"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setQuery("");
              setActive(-1);
              inputRef.current?.focus({ preventScroll: true });
            }}
            className="absolute top-1/2 right-1.5 z-[1] grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground motion-reduce:transition-none"
          >
            <Cross />
          </button>
        )}
      </div>

      {portalHost &&
        createPortal(
          <div
            ref={floatingRef}
            data-state={closing ? "closed" : "open"}
            style={{ ...style, width: full }}
            className={cn("z-[60] max-w-[calc(100vw-1rem)] overflow-hidden transition-[height] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", FLOAT_SURFACE, FLOAT_FADE)}
          >
            <div ref={bodyRef} className="max-h-[min(22rem,60vh)] overflow-x-hidden overflow-y-auto overscroll-contain p-1">
              <div key={mode} className="motion-safe:animate-[su-expanding-search-view_var(--su-dur-fast)_var(--su-ease-out)_backwards]">
                {mode === "empty" ? (
                  <div className="grid gap-0.5 px-3 pt-2.5 pb-3">
                    <p className="m-0 text-[13px] font-medium [overflow-wrap:anywhere]">No results for &ldquo;{trimmed}&rdquo;</p>
                    <p className="m-0 text-[12px] text-muted-foreground">{emptyHint}</p>
                  </div>
                ) : (
                  <div ref={listRef} id={listboxId} role="listbox" aria-label={mode === "suggestions" ? suggestionsLabel : `Results for ${trimmed}`} className="flex flex-col gap-1">
                    {groups.map((g, gi) => {
                      const headingId = `${id}-g-${gi}`;
                      return (
                        <div key={g.name || "_"} role="group" aria-labelledby={g.name ? headingId : undefined}>
                          {g.name && (
                            <div id={headingId} className="px-2.5 pt-2 pb-1 text-[11px] font-medium tracking-[0.01em] text-muted-foreground">
                              {g.name}
                            </div>
                          )}
                          {g.items.map((item) => {
                            const at = flat.indexOf(item);
                            const isActive = at === activeIndex;
                            return (
                              <div
                                key={item.id}
                                id={optionId(item)}
                                role="option"
                                aria-selected={isActive}
                                data-active={isActive || undefined}
                                onPointerMove={() => {
                                  if (isActive) return;
                                  keyboard.current = false;
                                  setActive(at);
                                }}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => choose(item)}
                                className="group/opt flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 select-none data-active:bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)]"
                              >
                                {item.icon && (
                                  <span aria-hidden="true" className="grid w-4 flex-none place-items-center text-muted-foreground group-data-active/opt:text-foreground [&_svg]:size-4">
                                    {item.icon}
                                  </span>
                                )}
                                <span className="grid min-w-0">
                                  <span className="truncate text-[13px] text-foreground">{mode === "results" ? <Match text={item.title} query={trimmed} /> : item.title}</span>
                                  {item.meta && <span className="truncate text-[12px] text-muted-foreground">{item.meta}</span>}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>,
          portalHost,
        )}
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}

export default ExpandingSearch;
