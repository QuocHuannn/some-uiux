"use client";
/** @registry name="file-tree" type="ui" title="File Tree" description="Files and folders as a tree you drive with the keyboard: arrows, Home and End, type to find, * to open siblings. Git status letters, one selected file, controlled or not." */
// Adapted from shadcn-ui/ui (MIT, © 2023 shadcn) apps/v4/examples/radix/file-tree-demo.tsx @4057453.

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { ancestorsOf, folderIds, indexTree, STATUS_LABEL, typeaheadMatch, visibleIds, type FileTreeEntry, type FileTreeIndex, type FileTreeNode, type FileTreeStatus } from "./file-tree-utils";

export type { FileTreeEntry, FileTreeNode, FileTreeStatus } from "./file-tree-utils";
export { ancestorsOf, compareNodes, folderIds, indexTree, typeaheadMatch, visibleIds } from "./file-tree-utils";

export interface FileTreeProps {
  items: FileTreeNode[];
  /** Name of the tree for screen readers. Default "Files". */
  label?: string;
  /** Open folder ids (controlled). */
  expanded?: string[];
  /** Folders open on first render, or "all". Default: none. */
  defaultExpanded?: string[] | "all";
  onExpandedChange?: (expanded: string[]) => void;
  /** The selected node id (controlled); null for none. */
  selected?: string | null;
  defaultSelected?: string | null;
  /** A node was selected: click, Enter or Space. Selection does not follow the arrow keys. */
  onSelect?: (id: string, node: FileTreeNode) => void;
  /** A file was opened: Enter or double-click. */
  onOpen?: (id: string, node: FileTreeNode) => void;
  /** Folders first, then names A–Z. Default true; false keeps your order. */
  sort?: boolean;
  /** Vertical lines under open folders. Default true. */
  guides?: boolean;
  /** Indent per level in px. Default 14. */
  indent?: number;
  /** Cap the height (px or any CSS length) and scroll inside. */
  maxHeight?: number | string;
  /** No frame, background or padding, for a tree inside a sidebar or card. */
  flush?: boolean;
  /** Shown when `items` is empty. */
  empty?: ReactNode;
  className?: string;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const PAGE = "M4.25 1.75h5L12.75 5.25v8a1 1 0 0 1-1 1h-7.5a1 1 0 0 1-1-1V2.75a1 1 0 0 1 1-1Z";
const FOLD = "M9 1.75v2.75a.75.75 0 0 0 .75.75h3";

const KIND: Record<string, "code" | "data" | "doc" | "image" | "style"> = {};
for (const e of "ts tsx js jsx mjs cjs mts cts py go rs rb java kt swift c h cc cpp hpp cs php sh bash zsh sql vue svelte astro lua dart scala ex exs".split(" ")) KIND[e] = "code";
for (const e of "json jsonc yaml yml toml lock env ini xml csv conf cfg".split(" ")) KIND[e] = "data";
for (const e of "md mdx txt rst adoc log".split(" ")) KIND[e] = "doc";
for (const e of "png jpg jpeg gif svg webp ico avif bmp".split(" ")) KIND[e] = "image";
for (const e of "css scss sass less styl pcss".split(" ")) KIND[e] = "style";

const MARK = {
  code: "m6.6 8.25-1.4 1.5 1.4 1.5M9.4 8.25l1.4 1.5-1.4 1.5",
  data: "M6.9 8c-.6 0-.9.3-.9.85v.35c0 .3-.2.55-.55.55.35 0 .55.25.55.55v.35c0 .55.3.85.9.85M9.1 8c.6 0 .9.3.9.85v.35c0 .3.2.55.55.55-.35 0-.55.25-.55.55v.35c0 .55-.3.85-.9.85",
  doc: "M5.75 8.25h4.5M5.75 10.25h4.5M5.75 12.25h2.75",
  image: "m5.5 12.25 1.75-2 1.4 1.3.95-.95 1.15 1.65",
  style: "m7 8-.5 4.25M9.5 8 9 12.25M5.6 9.4h4.8M5.4 11h4.8",
} as const;

/** The built-in glyph for a file, from its extension (a dotfile like `.env` counts as its name). */
function FileGlyph({ name }: { name: string }) {
  const dot = name.lastIndexOf(".");
  const ext = (dot >= 0 ? name.slice(dot + 1) : name).toLowerCase();
  const kind = KIND[ext];
  return (
    <svg {...S} className="size-4">
      <path d={PAGE} />
      <path d={FOLD} />
      {kind && <path d={MARK[kind]} />}
      {kind === "image" && <circle cx="9.9" cy="8.4" r=".55" fill="currentColor" stroke="none" />}
    </svg>
  );
}

function FolderGlyph({ open }: { open: boolean }) {
  return open ? (
    <svg {...S} className="size-4">
      <path d="M1.75 12V4.25a1 1 0 0 1 1-1h2.9l1.5 1.5h4.6a1 1 0 0 1 1 1V7" />
      <path d="M1.75 12.75 3.4 7.8a1 1 0 0 1 .95-.68h9.15a.75.75 0 0 1 .71.98l-1.4 4.2a.65.65 0 0 1-.62.45Z" />
    </svg>
  ) : (
    <svg {...S} className="size-4">
      <path d="M1.75 4.25a1 1 0 0 1 1-1h2.9l1.5 1.5h6.1a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1H2.75a1 1 0 0 1-1-1Z" />
    </svg>
  );
}

const Chevron = ({ open }: { open: boolean }) => (
  <svg {...S} strokeWidth={1.5} className={cn("size-3.5 transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", open && "rotate-90")}>
    <path d="m6 3.75 4.25 4.25L6 12.25" />
  </svg>
);

const STATUS_INK: Record<FileTreeStatus, string> = {
  A: "text-emerald-700 dark:text-emerald-400",
  U: "text-emerald-700 dark:text-emerald-400",
  M: "text-amber-700 dark:text-amber-400",
  D: "text-red-700 dark:text-red-400",
  R: "text-sky-700 dark:text-sky-400",
};

/**
 * A file tree with the full ARIA tree keyboard model: Up/Down move, Right opens a folder or enters it, Left closes it or
 * goes to the parent, Home/End jump, Enter opens (a file) or toggles (a folder), Space selects, * opens every sibling
 * folder, and typing a name moves to it. One Tab stop: focus roves inside the tree.
 */
export function FileTree({
  items,
  label = "Files",
  expanded: expandedProp,
  defaultExpanded,
  onExpandedChange,
  selected: selectedProp,
  defaultSelected = null,
  onSelect,
  onOpen,
  sort = true,
  guides = true,
  indent = 14,
  maxHeight,
  flush = false,
  empty,
  className,
}: FileTreeProps) {
  const index = useMemo(() => indexTree(items, sort), [items, sort]);
  // Null while "all" stands: the items can come after mount, so the open folders are worked out from what is there.
  const [ownExpanded, setOwnExpanded] = useState<ReadonlySet<string> | null>(() => (defaultExpanded === "all" ? null : new Set(defaultExpanded)));
  const expanded = useMemo<ReadonlySet<string>>(() => (expandedProp ? new Set(expandedProp) : (ownExpanded ?? new Set(folderIds(index)))), [expandedProp, ownExpanded, index]);
  const [ownSelected, setOwnSelected] = useState<string | null>(defaultSelected);
  const selected = selectedProp !== undefined ? selectedProp : ownSelected;
  const visible = useMemo(() => visibleIds(index, expanded), [index, expanded]);

  const [focusId, setFocusId] = useState<string | null>(null);
  const refs = useRef(new Map<string, HTMLDivElement>());
  const pending = useRef<string | null>(null);
  const typed = useRef({ text: "", at: 0 });

  // The one Tab stop: the focused node, else the nearest open ancestor of it (its folder closed), else the selection, else the first row.
  const visibleSet = useMemo(() => new Set(visible), [visible]);
  const settle = (id: string | null) => {
    if (id === null || !index.byId.has(id)) return null;
    if (visibleSet.has(id)) return id;
    const up = ancestorsOf(index, id).filter((a) => visibleSet.has(a));
    return up.length ? up[up.length - 1]! : null;
  };
  const tabStop = settle(focusId) ?? settle(selected) ?? visible[0] ?? null;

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
  const toggle = (id: string, open?: boolean) => {
    const isOpen = expanded.has(id);
    const want = open ?? !isOpen;
    if (want === isOpen) return;
    const next = new Set(expanded);
    if (want) next.add(id);
    else next.delete(id);
    setExpanded(next);
  };
  const select = (e: FileTreeEntry) => {
    if (e.node.disabled) return;
    if (selectedProp === undefined) setOwnSelected(e.id);
    onSelect?.(e.id, e.node);
  };
  const move = (id: string | undefined) => {
    if (id === undefined) return;
    setFocusId(id);
    const el = refs.current.get(id);
    if (el) el.focus();
    else pending.current = id;
  };

  const onKeyDown = (ev: KeyboardEvent<HTMLUListElement>) => {
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    const cur = tabStop;
    if (cur === null) return;
    const e = index.byId.get(cur)!;
    const at = visible.indexOf(cur);
    let handled = true;
    switch (ev.key) {
      case "ArrowDown":
        move(visible[at + 1]);
        break;
      case "ArrowUp":
        move(visible[at - 1]);
        break;
      case "Home":
        move(visible[0]);
        break;
      case "End":
        move(visible[visible.length - 1]);
        break;
      case "ArrowRight":
        if (e.folder) {
          if (!expanded.has(cur)) toggle(cur, true);
          else move(e.kids[0]);
        }
        break;
      case "ArrowLeft":
        if (e.folder && expanded.has(cur)) toggle(cur, false);
        else if (e.parent !== null) move(e.parent);
        break;
      case "Enter":
        if (e.folder) {
          toggle(cur);
          select(e);
        } else {
          select(e);
          if (!e.node.disabled) onOpen?.(e.id, e.node);
        }
        break;
      case " ":
        select(e);
        break;
      case "*": {
        const siblings = e.parent === null ? index.roots : index.byId.get(e.parent)!.kids;
        const next = new Set(expanded);
        for (const s of siblings) if (index.byId.get(s)?.folder) next.add(s);
        setExpanded(next);
        break;
      }
      default:
        handled = false;
        if (ev.key.length === 1 && ev.key !== " ") {
          const now = performance.now();
          const text = now - typed.current.at < 600 ? typed.current.text + ev.key : ev.key;
          typed.current = { text, at: now };
          move(typeaheadMatch(index, visible, cur, text));
          handled = true;
        }
    }
    if (handled) {
      ev.preventDefault();
      ev.stopPropagation();
    }
  };

  const renderList = (ids: string[], idx: FileTreeIndex): ReactNode =>
    ids.map((id) => {
      const e = idx.byId.get(id)!;
      const open = e.folder && expanded.has(id);
      const isSelected = selected === id;
      const status = e.node.status;
      const pad = 6 + (e.level - 1) * indent;
      return (
        // The row is the treeitem and the li is only layout: a treeitem wrapping its open folder's rows would be named by
        // all of their text. Level, size and position are explicit, so the hierarchy survives the sibling group.
        <li key={id} role="none">
          <div
            ref={(el) => {
              if (el) refs.current.set(id, el);
              else refs.current.delete(id);
            }}
            role="treeitem"
            aria-level={e.level}
            aria-setsize={e.setSize}
            aria-posinset={e.posInSet}
            aria-expanded={e.folder ? open : undefined}
            aria-selected={isSelected}
            aria-disabled={e.node.disabled || undefined}
            tabIndex={tabStop === id ? 0 : -1}
            onFocus={(ev) => {
              if (ev.target === ev.currentTarget) setFocusId(id);
            }}
            data-ft-row=""
            data-selected={isSelected || undefined}
            onClick={() => {
              setFocusId(id);
              refs.current.get(id)?.focus({ preventScroll: true });
              if (e.folder) toggle(id);
              select(e);
            }}
            onDoubleClick={() => {
              if (!e.folder && !e.node.disabled) onOpen?.(id, e.node);
            }}
            title={e.node.name}
            style={{ paddingLeft: pad }}
            className={cn(
              "flex h-7 min-w-0 cursor-pointer items-center gap-1 rounded-[7px] pr-2 text-[13px] leading-none outline-none select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid pointer-coarse:h-9",
              "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.05] motion-reduce:transition-none",
              isSelected ? "bg-foreground/[0.08] text-foreground hover:bg-foreground/[0.08] dark:bg-foreground/[0.12] dark:hover:bg-foreground/[0.12]" : "text-foreground/90",
              e.node.disabled && "cursor-default text-muted-foreground hover:bg-transparent",
            )}
          >
            <span className="flex size-4 flex-none items-center justify-center text-muted-foreground">{e.folder && <Chevron open={open} />}</span>
            <span className={cn("flex size-4 flex-none items-center justify-center [&_svg]:size-4", e.folder ? "text-foreground/70" : "text-muted-foreground")}>{e.node.icon ?? (e.folder ? <FolderGlyph open={open} /> : <FileGlyph name={e.node.name} />)}</span>
            <span className={cn("ml-1 min-w-0 flex-1 truncate py-1", isSelected && "font-medium", status === "D" && "text-muted-foreground line-through")}>{e.node.name}</span>
            {e.node.meta !== undefined && <span className="flex-none font-mono text-[11.5px] text-muted-foreground tabular-nums">{e.node.meta}</span>}
            {status && (
              <>
                <span className="sr-only">
                  {`, ${STATUS_LABEL[status].toLowerCase()}`}
                </span>
                <span aria-hidden="true" title={STATUS_LABEL[status]} className={cn("flex w-3 flex-none justify-center font-mono text-[11.5px] font-semibold", STATUS_INK[status])}>
                  {status}
                </span>
              </>
            )}
          </div>
          {e.folder && open && (
            <ul
              role="group"
              className={cn("relative m-0 list-none p-0", guides && "before:pointer-events-none before:absolute before:inset-y-0.5 before:left-(--ft-guide) before:w-px before:bg-border")}
              style={{ "--ft-guide": `${pad + 7.5}px` } as CSSProperties}
            >
              {e.kids.length ? (
                renderList(e.kids, idx)
              ) : (
                <li aria-hidden="true" className="flex h-7 items-center text-[12.5px] text-muted-foreground italic pointer-coarse:h-9" style={{ paddingLeft: pad + indent + 25 }}>
                  Empty
                </li>
              )}
            </ul>
          )}
        </li>
      );
    });

  return (
    <div
      data-slot="file-tree"
      style={maxHeight === undefined ? undefined : { maxHeight }}
      className={cn("min-w-0 text-foreground", !flush && "rounded-[12px] border border-border bg-card p-1.5", maxHeight !== undefined && "overflow-y-auto overscroll-contain", className)}
    >
      {items.length === 0 ? (
        <p className="m-0 px-3 py-6 text-center text-[13px] text-muted-foreground">{empty ?? "No files yet."}</p>
      ) : (
        <ul role="tree" aria-label={label} onKeyDown={onKeyDown} className="m-0 list-none p-0">
          {renderList(index.roots, index)}
        </ul>
      )}
    </div>
  );
}
