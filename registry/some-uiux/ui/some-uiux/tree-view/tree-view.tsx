"use client";
/** @registry name="tree-view" type="ui" title="Tree View" description="A WAI-ARIA tree for any nested data: single or multiple selection, tri-state checkboxes, disabled nodes, children loaded on first open, type to find and the full keyboard model." */
// Adapted from shadcnblocks/kibo (MIT, © 2023 shadcnblocks) packages/tree/index.tsx @3d63cdb.

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import {
  ancestorsOf,
  branchIds,
  checkStates,
  checkedIds,
  indexTree,
  normalizeChecked,
  rangeBetween,
  toggleChecked,
  typeaheadMatch,
  visibleIds,
  type CheckState,
  type TreeViewEntry,
  type TreeViewNode,
} from "./tree-view-utils";

export type { CheckState, TreeViewEntry, TreeViewIndex, TreeViewNode } from "./tree-view-utils";
export { ancestorsOf, branchIds, checkStates, checkedIds, indexTree, leavesOf, normalizeChecked, rangeBetween, toggleChecked, typeaheadMatch, visibleIds } from "./tree-view-utils";

export type TreeViewSelectionMode = "none" | "single" | "multiple";

export interface TreeViewProps {
  items: TreeViewNode[];
  /** Name of the tree for screen readers. */
  label: string;
  /** "single" (default): one selected node. "multiple": Shift and Cmd/Ctrl extend, Ctrl+A selects all. "none": browse only. */
  selectionMode?: TreeViewSelectionMode;
  /** Selected ids (controlled). */
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** A checkbox on every row, tri-state on branches. Space and a click check; selection is off. */
  checkable?: boolean;
  /** Checked ids (controlled). A checked branch checks everything under it. */
  checked?: string[];
  defaultChecked?: string[];
  /** Every fully checked node, branches included, in tree order. */
  onCheckedChange?: (ids: string[]) => void;
  /** Open branch ids (controlled). */
  expanded?: string[];
  /** Branches open on first render, or "all". */
  defaultExpanded?: string[] | "all";
  onExpandedChange?: (ids: string[]) => void;
  /** Fetches the children of a node with `hasChildren` the first time it opens. A rejection shows a retry row. */
  loadChildren?: (node: TreeViewNode) => Promise<TreeViewNode[]>;
  /** Enter or double-click on a node. */
  onAction?: (id: string, node: TreeViewNode) => void;
  /** Vertical lines under open branches. Default true. */
  guides?: boolean;
  /** Indent per level in px. Default 16. */
  indent?: number;
  /** Cap the height (px or any CSS length) and scroll inside. */
  maxHeight?: number | string;
  /** No frame, background or padding, for a tree inside a sidebar or card. */
  flush?: boolean;
  /** Shown when `items` is empty. */
  empty?: ReactNode;
  className?: string;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

const Chevron = ({ open }: { open: boolean }) => (
  <svg {...S} strokeWidth={1.5} className={cn("size-3.5 transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", open && "rotate-90")}>
    <path d="m6 3.75 4.25 4.25L6 12.25" />
  </svg>
);

/** The look of the kit's Checkbox, drawn for a row; the treeitem itself carries aria-checked. */
function CheckBox({ state, disabled }: { state: CheckState; disabled?: boolean }) {
  const on = state !== false;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-4 flex-none place-items-center rounded-[5px] transition-[background-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
        on
          ? "bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))] shadow-[0_0_0_1px_var(--su-accent,var(--primary))]"
          : "bg-card shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_24%,transparent),0_1px_1px_rgb(0_0_0/0.05)]",
        disabled && "opacity-50",
      )}
    >
      {state === true && (
        <svg viewBox="0 0 16 16" className="size-3">
          <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {state === "mixed" && (
        <svg viewBox="0 0 16 16" className="size-3">
          <path d="M4 8h8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
}

const Spinner = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 animate-spin motion-reduce:animate-none">
    <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
    <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/**
 * A tree with the WAI-ARIA tree keyboard model: Up/Down move, Right opens a branch or enters it, Left closes it or goes
 * to the parent, Home/End jump, * opens every sibling branch, typing a label moves to it. Enter runs `onAction` and
 * toggles a branch. Space selects (or checks). With multiple selection, Shift+Up/Down and Shift+click extend from the
 * anchor, Cmd/Ctrl+click toggles one row, Ctrl+A selects every visible row. One Tab stop: focus roves inside the tree.
 */
export function TreeView({
  items,
  label,
  selectionMode = "single",
  selected: selectedProp,
  defaultSelected = [],
  onSelectedChange,
  checkable = false,
  checked: checkedProp,
  defaultChecked = [],
  onCheckedChange,
  expanded: expandedProp,
  defaultExpanded,
  onExpandedChange,
  loadChildren,
  onAction,
  guides = true,
  indent = 16,
  maxHeight,
  flush = false,
  empty,
  className,
}: TreeViewProps) {
  const [loaded, setLoaded] = useState<ReadonlyMap<string, TreeViewNode[]>>(() => new Map());
  const [loading, setLoading] = useState<ReadonlySet<string>>(() => new Set());
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  const [announce, setAnnounce] = useState("");
  const index = useMemo(() => indexTree(items, loaded), [items, loaded]);
  const base = useId();

  // Null while "all" stands: the items can come after mount, so the open branches are worked out from what is there.
  const [ownExpanded, setOwnExpanded] = useState<ReadonlySet<string> | null>(() => (defaultExpanded === "all" ? null : new Set(defaultExpanded)));
  const expanded = useMemo<ReadonlySet<string>>(() => (expandedProp ? new Set(expandedProp) : (ownExpanded ?? new Set(branchIds(indexTree(items))))), [expandedProp, ownExpanded, items]);
  const visible = useMemo(() => visibleIds(index, expanded), [index, expanded]);
  const visibleSet = useMemo(() => new Set(visible), [visible]);

  const selecting = !checkable && selectionMode !== "none";
  const multi = selecting && selectionMode === "multiple";
  const [ownSelected, setOwnSelected] = useState<ReadonlySet<string>>(() => new Set(defaultSelected));
  const selected = useMemo<ReadonlySet<string>>(() => (selectedProp ? new Set(selectedProp) : ownSelected), [selectedProp, ownSelected]);

  const [firstChecked] = useState(defaultChecked);
  const [ownLeaves, setOwnLeaves] = useState<ReadonlySet<string> | null>(null);
  const leaves = useMemo<ReadonlySet<string>>(() => (checkedProp ? normalizeChecked(index, checkedProp) : (ownLeaves ?? normalizeChecked(index, firstChecked))), [checkedProp, index, ownLeaves, firstChecked]);
  const checks = useMemo(() => (checkable ? checkStates(index, leaves) : new Map<string, CheckState>()), [checkable, index, leaves]);

  const [focusId, setFocusId] = useState<string | null>(null);
  const anchor = useRef<string | null>(null);
  const refs = useRef(new Map<string, HTMLLIElement>());
  const pending = useRef<string | null>(null);
  const typed = useRef({ text: "", at: 0 });
  /** The branch the user just opened: only its children fade in, never the ones open on first render. */
  const [justOpened, setJustOpened] = useState<string | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // The one Tab stop: the focused node, else its nearest visible ancestor (a parent closed over it), else the first selected, else the first row.
  const settle = (id: string | null) => {
    if (id === null || !index.byId.has(id)) return null;
    if (visibleSet.has(id)) return id;
    const up = ancestorsOf(index, id).filter((a) => visibleSet.has(a));
    return up.length ? up[up.length - 1]! : null;
  };
  const firstSelected = visible.find((id) => selected.has(id)) ?? null;
  const tabStop = settle(focusId) ?? settle(firstSelected) ?? visible[0] ?? null;

  useEffect(() => {
    const id = pending.current;
    if (id === null) return;
    pending.current = null;
    refs.current.get(id)?.focus();
  });

  const setExpanded = (next: ReadonlySet<string>) => {
    if (!expandedProp) setOwnExpanded(next);
    onExpandedChange?.([...next]);
  };

  /** Ids being fetched right now, checked synchronously so a re-render or a double effect never fetches twice. */
  const inflight = useRef(new Set<string>());
  const load = (e: TreeViewEntry) => {
    if (!loadChildren || inflight.current.has(e.id)) return;
    inflight.current.add(e.id);
    setLoading((s) => new Set(s).add(e.id));
    setFailed((s) => {
      const n = new Set(s);
      n.delete(e.id);
      return n;
    });
    setAnnounce(`Loading ${e.node.label}`);
    const done = () => {
      inflight.current.delete(e.id);
      setLoading((s) => {
        const n = new Set(s);
        n.delete(e.id);
        return n;
      });
    };
    loadChildren(e.node).then(
      (kids) => {
        if (!alive.current) return;
        done();
        setLoaded((m) => new Map(m).set(e.id, kids));
        // A node checked before it loaded passes the check down to its children.
        if (checkable && !checkedProp) {
          setOwnLeaves((cur) => {
            if (!cur?.has(e.id)) return cur;
            const n = new Set(cur);
            n.delete(e.id);
            for (const k of kids) if (!k.disabled) n.add(k.id);
            return n;
          });
        }
        setAnnounce(kids.length ? `${e.node.label}: ${kids.length} ${kids.length === 1 ? "item" : "items"} loaded` : `${e.node.label} is empty`);
      },
      () => {
        if (!alive.current) return;
        done();
        setFailed((s) => new Set(s).add(e.id));
        setAnnounce(`Could not load ${e.node.label}. Press Enter to try again.`);
      },
    );
  };

  const toggle = (id: string, open?: boolean) => {
    const e = index.byId.get(id);
    if (!e?.branch) return;
    const isOpen = expanded.has(id);
    const want = open ?? !isOpen;
    if (want === isOpen) {
      if (want && failed.has(id)) load(e);
      return;
    }
    const next = new Set(expanded);
    if (want) next.add(id);
    else next.delete(id);
    setExpanded(next);
    if (want) {
      setJustOpened(id);
      if (failed.has(id)) load(e);
    }
  };

  // Any open branch whose children are not loaded yet starts loading: one the user opened, one open on first render,
  // or one opened through the controlled `expanded` prop.
  useEffect(() => {
    for (const id of expanded) {
      const e = index.byId.get(id);
      if (e?.pending && !failed.has(id)) load(e);
    }
  });

  const setSelection = (next: ReadonlySet<string>) => {
    if (next.size === selected.size && [...next].every((x) => selected.has(x))) return;
    if (!selectedProp) setOwnSelected(next);
    // Hand selections back in tree order, whatever order they were picked in.
    onSelectedChange?.([...index.byId.keys()].filter((id) => next.has(id)));
  };

  const selectOnly = (id: string) => {
    if (!selecting || index.byId.get(id)?.node.disabled) return;
    anchor.current = id;
    setSelection(new Set([id]));
  };
  const toggleOne = (id: string) => {
    if (!selecting || index.byId.get(id)?.node.disabled) return;
    if (!multi) return selectOnly(id);
    anchor.current = id;
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelection(next);
  };
  const selectRange = (to: string, add = false) => {
    if (!multi) return selectOnly(to);
    const from = anchor.current ?? to;
    const range = rangeBetween(index, visible, from, to);
    setSelection(new Set(add ? [...selected, ...range] : range));
  };

  const check = (id: string) => {
    const e = index.byId.get(id);
    if (!checkable || !e || e.node.disabled) return;
    const next = toggleChecked(index, leaves, checks, id);
    if (!checkedProp) setOwnLeaves(next);
    onCheckedChange?.(checkedIds(index, checkStates(index, next)));
  };

  const move = (id: string | undefined) => {
    if (id === undefined) return;
    setFocusId(id);
    const el = refs.current.get(id);
    if (el) el.focus();
    else pending.current = id;
  };

  const act = (e: TreeViewEntry) => {
    if (e.node.disabled) return;
    if (e.branch) toggle(e.id);
    onAction?.(e.id, e.node);
  };

  const onKeyDown = (ev: KeyboardEvent<HTMLUListElement>) => {
    const cur = tabStop;
    if (cur === null) return;
    const e = index.byId.get(cur)!;
    const at = visible.indexOf(cur);
    const mod = ev.ctrlKey || ev.metaKey;
    if (ev.altKey) return;
    let handled = true;
    switch (ev.key) {
      case "ArrowDown":
      case "ArrowUp": {
        if (mod) {
          handled = false;
          break;
        }
        const next = visible[ev.key === "ArrowDown" ? at + 1 : at - 1];
        if (next === undefined) break;
        move(next);
        if (ev.shiftKey && multi) {
          if (anchor.current === null || !selected.has(anchor.current)) anchor.current = cur;
          selectRange(next);
        }
        break;
      }
      case "Home":
      case "End": {
        const target = ev.key === "Home" ? visible[0] : visible[visible.length - 1];
        move(target);
        if (target !== undefined && multi && mod && ev.shiftKey) {
          anchor.current = cur;
          selectRange(target);
        }
        break;
      }
      case "ArrowRight":
        if (mod) handled = false;
        else if (e.branch) {
          if (!expanded.has(cur)) toggle(cur, true);
          else if (failed.has(cur)) load(e);
          else move(e.kids[0]);
        }
        break;
      case "ArrowLeft":
        if (mod) handled = false;
        else if (e.branch && expanded.has(cur)) toggle(cur, false);
        else if (e.parent !== null) move(e.parent);
        break;
      case "Enter":
        if (e.branch && failed.has(cur)) load(e);
        else act(e);
        if (selecting && !multi) selectOnly(cur);
        break;
      case " ":
        if (checkable) check(cur);
        else if (multi && ev.shiftKey) selectRange(cur);
        else if (multi) toggleOne(cur);
        else selectOnly(cur);
        break;
      case "*": {
        const siblings = e.parent === null ? index.roots : index.byId.get(e.parent)!.kids;
        const next = new Set(expanded);
        for (const s of siblings) {
          const se = index.byId.get(s);
          if (se?.branch) next.add(s);
        }
        setExpanded(next);
        break;
      }
      default:
        handled = false;
        if (mod && ev.key.toLowerCase() === "a" && multi) {
          anchor.current = cur;
          setSelection(new Set(visible.filter((id) => !index.byId.get(id)?.node.disabled)));
          handled = true;
        } else if (!mod && ev.key.length === 1 && ev.key !== " ") {
          const now = ev.timeStamp;
          const text = now - typed.current.at < 600 ? typed.current.text + ev.key : ev.key;
          typed.current = { text, at: now };
          move(typeaheadMatch(index, visible, cur, text));
          handled = true;
        }
    }
    // Any other key ends a type-to-find run, so "arc", Down, "c" searches for "c", not "arcc".
    if (!(ev.key.length === 1 && ev.key !== " " && !mod)) typed.current.text = "";
    if (handled) {
      ev.preventDefault();
      ev.stopPropagation();
    }
  };

  const onRowClick = (ev: MouseEvent<HTMLDivElement>, e: TreeViewEntry) => {
    setFocusId(e.id);
    refs.current.get(e.id)?.focus({ preventScroll: true });
    if (e.node.disabled) return;
    if (checkable) {
      check(e.id);
      return;
    }
    const mod = ev.metaKey || ev.ctrlKey;
    if (multi && ev.shiftKey) selectRange(e.id);
    else if (multi && mod) toggleOne(e.id);
    else {
      if (e.branch) toggle(e.id);
      selectOnly(e.id);
    }
  };

  const renderList = (ids: string[]): ReactNode =>
    ids.map((id) => {
      const e = index.byId.get(id)!;
      const open = e.branch && expanded.has(id);
      const isSelected = selecting && selected.has(id);
      const isLoading = loading.has(id);
      const isFailed = failed.has(id);
      const state = checks.get(id) ?? false;
      const pad = 6 + (e.level - 1) * indent;
      const descId = e.node.description !== undefined ? `${base}-${encodeURIComponent(id)}` : undefined;
      return (
        <li
          key={id}
          ref={(el) => {
            if (el) refs.current.set(id, el);
            else refs.current.delete(id);
          }}
          role="treeitem"
          aria-level={e.level}
          aria-setsize={e.setSize}
          aria-posinset={e.posInSet}
          aria-expanded={e.branch ? open : undefined}
          aria-selected={selecting ? isSelected : undefined}
          aria-checked={checkable ? state === "mixed" ? "mixed" : state : undefined}
          aria-disabled={e.node.disabled || undefined}
          aria-busy={isLoading || undefined}
          aria-label={isLoading ? `${e.node.label}, loading` : isFailed ? `${e.node.label}, could not load` : e.node.label}
          aria-describedby={descId}
          tabIndex={tabStop === id ? 0 : -1}
          onFocus={(ev) => {
            if (ev.target === ev.currentTarget) setFocusId(id);
          }}
          className="outline-none [&:focus-visible>[data-tv-row]]:outline-2 [&:focus-visible>[data-tv-row]]:-outline-offset-2 [&:focus-visible>[data-tv-row]]:outline-ring [&:focus-visible>[data-tv-row]]:outline-solid"
        >
          <div
            data-tv-row=""
            data-selected={isSelected || undefined}
            onClick={(ev) => onRowClick(ev, e)}
            onDoubleClick={() => {
              if (!e.node.disabled && onAction) onAction(id, e.node);
            }}
            onMouseDown={(ev) => {
              // Shift-click would otherwise select the page text between the two rows.
              if (ev.shiftKey) ev.preventDefault();
            }}
            style={{ paddingLeft: pad }}
            className={cn(
              "flex h-7 min-w-0 cursor-pointer items-center gap-1.5 rounded-[7px] pr-2 text-[13px] leading-none select-none pointer-coarse:h-9",
              "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.05] motion-reduce:transition-none",
              isSelected ? "bg-foreground/[0.08] text-foreground hover:bg-foreground/[0.08] dark:bg-foreground/[0.12] dark:hover:bg-foreground/[0.12]" : "text-foreground/90",
              e.node.disabled && "cursor-not-allowed text-muted-foreground hover:bg-transparent",
            )}
          >
            <span
              className="-mr-0.5 flex size-4 flex-none items-center justify-center text-muted-foreground"
              onClick={(ev) => {
                // The chevron opens and closes without checking or selecting the row.
                if (!e.branch || e.node.disabled) return;
                ev.stopPropagation();
                setFocusId(id);
                refs.current.get(id)?.focus({ preventScroll: true });
                toggle(id);
              }}
            >
              {e.branch && (isLoading ? <Spinner /> : <Chevron open={open} />)}
            </span>
            {checkable && <CheckBox state={state} disabled={e.node.disabled} />}
            {e.node.icon !== undefined && <span className="flex size-4 flex-none items-center justify-center text-muted-foreground [&_svg]:size-4">{e.node.icon}</span>}
            <span className={cn("min-w-0 truncate py-1", isSelected && "font-medium")} title={e.node.label}>
              {e.node.label}
            </span>
            {e.node.description !== undefined && (
              <span id={descId} className="min-w-0 flex-1 truncate py-1 text-[12px] text-muted-foreground">
                {e.node.description}
              </span>
            )}
            {e.node.trailing !== undefined && <span className="ml-auto flex flex-none items-center pl-2 text-[12px] text-muted-foreground tabular-nums">{e.node.trailing}</span>}
          </div>
          {open && (
            <ul
              role="group"
              className={cn(
                "relative m-0 list-none p-0",
                guides && "before:pointer-events-none before:absolute before:inset-y-0.5 before:left-(--tv-guide) before:w-px before:bg-border",
                justOpened === id && "animate-[su-tree-in_var(--su-dur)_var(--su-ease-out)] motion-reduce:animate-none",
              )}
              style={{ "--tv-guide": `${pad + 7.5}px` } as CSSProperties}
            >
              {e.kids.length ? (
                renderList(e.kids)
              ) : (
                <li role="none" className="flex h-7 items-center gap-1.5 text-[12.5px] text-muted-foreground pointer-coarse:h-9" style={{ paddingLeft: pad + indent + 22 }}>
                  {isLoading ? (
                    <span aria-hidden="true">Loading…</span>
                  ) : isFailed ? (
                    <>
                      <span className="text-red-700 dark:text-red-400">Could not load.</span>
                      <span
                        aria-hidden="true"
                        className="cursor-pointer font-medium text-foreground underline decoration-foreground/30 underline-offset-2 hover:decoration-foreground"
                        onClick={() => {
                          move(id);
                          load(e);
                        }}
                      >
                        Try again
                      </span>
                    </>
                  ) : (
                    <span aria-hidden="true" className="italic">
                      Empty
                    </span>
                  )}
                </li>
              )}
            </ul>
          )}
        </li>
      );
    });

  return (
    <div
      data-slot="tree-view"
      style={maxHeight === undefined ? undefined : { maxHeight }}
      className={cn("min-w-0 text-foreground", !flush && "rounded-[12px] border border-border bg-card p-1.5", maxHeight !== undefined && "overflow-y-auto overscroll-contain", className)}
    >
      {items.length === 0 ? (
        <p className="m-0 px-3 py-6 text-center text-[13px] text-muted-foreground">{empty ?? "Nothing here yet."}</p>
      ) : (
        <ul role="tree" aria-label={label} aria-multiselectable={multi || undefined} onKeyDown={onKeyDown} className="m-0 list-none p-0">
          {renderList(index.roots)}
        </ul>
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {announce}
      </span>
    </div>
  );
}
