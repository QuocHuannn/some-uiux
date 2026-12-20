"use client";
/** @registry name="saved-views" type="ui" title="Saved Views" description="Named views for a table or board: switch between them as tabs or from a menu, see when the current filters differ from the saved ones, then save, discard or save as a new view; create, rename in place (F2), duplicate, set the default and delete with Undo. Optimistic, with async callbacks that roll back and explain on failure, and locked shared views." */
/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/ui/saved-views.tsx @e12e427: tabs and select variants, dirty tracking against current data, optimistic actions that revert on a rejected promise, inline rename with F2, per-view options menu, locked views. Rebuilt on the kit Menu and Button: delete waits for Undo before calling onDelete, name checks, focus hand-offs, announcements. */

/**
 * SavedViews: `views` and `activeId` are controlled or not. Pass `currentData` (what the table shows now) and each
 * view's `data`, and the active view is marked unsaved when they differ (deep comparison, or your `isEqual`). Every
 * change applies at once; a callback that returns a promise marks the view busy, and a rejected one undoes the change
 * and says what failed. Delete is held for six seconds with Undo before `onDelete` runs (it runs at once on unmount).
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { Menu, type MenuItem, type MenuSection } from "../menu";
import { SURFACE, fieldClass } from "../field-class";
import { activeView as pickActive, duplicateView, isViewDirty, newViewId, nextViewName, removeView, restoreView, viewNameProblem, withDefault, type SavedView } from "./saved-views-utils";

export { activeView, duplicateView, isViewDirty, newViewId, nextViewName, removeView, restoreView, sameViewData, uniqueViewName, viewNameProblem, withDefault } from "./saved-views-utils";
export type { SavedView } from "./saved-views-utils";

export type SavedViewAction = "create" | "rename" | "duplicate" | "delete" | "setDefault" | "save";
type MaybePromise = void | PromiseLike<unknown>;

export interface SavedViewsProps<T = unknown> {
  views?: SavedView<T>[];
  defaultViews?: SavedView<T>[];
  onViewsChange?: (views: SavedView<T>[]) => void;
  activeId?: string;
  defaultActiveId?: string;
  onActiveChange?: (id: string) => void;
  /** What the table shows now; compared with the active view's data. */
  currentData?: T;
  isEqual?: (saved: T, current: T) => boolean;
  /** Overrides the comparison. */
  dirty?: boolean;
  /** Saves the active view with `currentData` as its data. */
  onSave?: (view: SavedView<T>) => MaybePromise;
  /** Discard: put the table back to the view's data. */
  onReset?: (view: SavedView<T>) => void;
  onCreate?: (view: SavedView<T>) => MaybePromise;
  onRename?: (view: SavedView<T>, name: string) => MaybePromise;
  onDuplicate?: (view: SavedView<T>, from: SavedView<T>) => MaybePromise;
  /** Runs once the Undo window closes. */
  onDelete?: (view: SavedView<T>) => MaybePromise;
  onSetDefault?: (view: SavedView<T>) => MaybePromise;
  onError?: (error: unknown, action: SavedViewAction) => void;
  /** "tabs" (default): a row of tabs. "select": one menu button, for tight toolbars. */
  variant?: "tabs" | "select";
  allowCreate?: boolean;
  allowRename?: boolean;
  allowDuplicate?: boolean;
  allowDelete?: boolean;
  allowSetDefault?: boolean;
  /** Announce changes politely. Default true. */
  announce?: boolean;
  className?: string;
  "aria-label"?: string;
}

const UNDO_MS = 6000;
const I = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const PlusIcon = () => (
  <svg {...I}>
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const DotsIcon = () => (
  <svg {...I} strokeWidth={2.2}>
    <path d="M4 8h.01M8 8h.01M12 8h.01" />
  </svg>
);
const StarIcon = () => (
  <svg {...I} className="size-3 flex-none">
    <path d="m8 2.25 1.75 3.6 3.95.55-2.85 2.8.68 3.95L8 11.3l-3.53 1.85.68-3.95L2.3 6.4l3.95-.55z" fill="currentColor" stroke="none" />
  </svg>
);
const LockIcon = () => (
  <svg {...I} className="size-3 flex-none">
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
    <path d="M5.5 7V5.25a2.5 2.5 0 0 1 5 0V7" />
  </svg>
);
const ChevronIcon = () => (
  <svg {...I} className="size-3.5 flex-none text-muted-foreground">
    <path d="m4.5 6 3.5 3.5L11.5 6" />
  </svg>
);

export function SavedViews<T = unknown>({
  views: viewsProp,
  defaultViews = [],
  onViewsChange,
  activeId: activeProp,
  defaultActiveId,
  onActiveChange,
  currentData,
  isEqual,
  dirty: dirtyProp,
  onSave,
  onReset,
  onCreate,
  onRename,
  onDuplicate,
  onDelete,
  onSetDefault,
  onError,
  variant = "tabs",
  allowCreate = true,
  allowRename = true,
  allowDuplicate = true,
  allowDelete = true,
  allowSetDefault = true,
  announce = true,
  className,
  "aria-label": ariaLabel = "Saved views",
}: SavedViewsProps<T>) {
  const base = useId();
  const [ownViews, setOwnViews] = useState(defaultViews);
  const views = viewsProp ?? ownViews;
  const [ownActive, setOwnActive] = useState(() => defaultActiveId ?? pickActive(defaultViews)?.id ?? "");
  const active = pickActive(views, activeProp ?? ownActive);
  const isDirty = dirtyProp ?? isViewDirty(active, currentData, isEqual);

  /* Latest values for async callbacks and reverts. */
  const latest = useRef({ views, activeId: active?.id ?? "", onViewsChange, onActiveChange, viewsProp, activeProp });
  useLayoutEffect(() => {
    latest.current = { views, activeId: active?.id ?? "", onViewsChange, onActiveChange, viewsProp, activeProp };
  });
  const applyViews = useCallback((next: SavedView<T>[]) => {
    latest.current.views = next;
    if (latest.current.viewsProp === undefined) setOwnViews(next);
    latest.current.onViewsChange?.(next);
  }, []);
  const applyActive = useCallback((id: string) => {
    latest.current.activeId = id;
    if (latest.current.activeProp === undefined) setOwnActive(id);
    latest.current.onActiveChange?.(id);
  }, []);

  const [pending, setPending] = useState<Record<string, SavedViewAction>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [spoken, setSpoken] = useState("");
  const say = (text: string) => announce && setSpoken(text);

  const tabs = useRef(new Map<string, HTMLElement>());
  const focusView = (id: string | undefined) => requestAnimationFrame(() => id && tabs.current.get(id)?.focus());

  /** Runs a callback; a promise marks the view busy, a rejection reverts and explains. */
  const unmounted = useRef(false);
  const track = (action: SavedViewAction, viewId: string, run: () => MaybePromise, message: string, revert: () => void) => {
    // A delete flushed on unmount still persists, with nothing left on screen to mark busy or roll back.
    if (unmounted.current) return void run();
    setFailure(null);
    let result: MaybePromise;
    try {
      result = run();
    } catch (e) {
      result = Promise.reject(e);
    }
    if (!result || typeof (result as PromiseLike<unknown>).then !== "function") return;
    setPending((p) => ({ ...p, [viewId]: action }));
    const settle = () =>
      !unmounted.current &&
      setPending((p) => {
        const next = { ...p };
        delete next[viewId];
        return next;
      });
    (result as PromiseLike<unknown>).then(settle, (err: unknown) => {
      if (unmounted.current) return onError?.(err, action);
      settle();
      revert();
      const text = `${message} The change was undone.`;
      setFailure(text);
      say(text);
      if (onError) onError(err, action);
    });
  };

  /* Delete waits for Undo. */
  const [undo, setUndo] = useState<{ view: SavedView<T>; index: number; wasActive: boolean } | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const commitDelete = useRef<(() => void) | null>(null);
  const statusRow = useRef<HTMLDivElement>(null);
  /** The Undo or Dismiss button is about to go: if it holds focus, hand focus to the active view first. */
  const keepFocus = () => {
    if (statusRow.current?.contains(document.activeElement)) focusView(latest.current.activeId);
  };
  const flushDelete = () => {
    clearTimeout(undoTimer.current);
    commitDelete.current?.();
    commitDelete.current = null;
    keepFocus();
    setUndo(null);
  };
  useEffect(() => {
    unmounted.current = false;
    return () => {
      unmounted.current = true;
      clearTimeout(undoTimer.current);
      commitDelete.current?.();
    };
  }, []);

  /* Rename in place */
  const [editing, setEditing] = useState<{ id: string; text: string; fresh: boolean } | null>(null);
  const editInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!editing) return;
    editInput.current?.focus();
    editInput.current?.select();
  }, [editing?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // The view being renamed, for rollbacks that run after the render that started the rename.
  const editingId = useRef<string | null>(null);
  useLayoutEffect(() => {
    editingId.current = editing?.id ?? null;
  });
  const editProblem = editing ? viewNameProblem(editing.text, views, editing.id) : null;
  const [showProblem, setShowProblem] = useState(false);
  // Enter commits and unmounts the field, which can also fire blur: one rename per edit.
  const ended = useRef(false);

  const startRename = (v: SavedView<T>, fresh = false) => {
    if (!allowRename || v.isLocked || pending[v.id]) return;
    setShowProblem(false);
    ended.current = false;
    setEditing({ id: v.id, text: v.name, fresh });
  };
  const endRename = (commit: boolean) => {
    if (!editing || ended.current) return;
    const v = views.find((x) => x.id === editing.id);
    const name = editing.text.trim();
    if (commit && editProblem) {
      setShowProblem(true);
      say(editProblem);
      return;
    }
    ended.current = true;
    setEditing(null);
    focusView(editing.id);
    if (!commit || !v || name === v.name) return;
    const before = v.name;
    applyViews(views.map((x) => (x.id === v.id ? { ...x, name } : x)));
    say(`Renamed to ${name}.`);
    track("rename", v.id, () => onRename?.({ ...v, name }, name), `Couldn't rename “${before}”.`, () => applyViews(latest.current.views.map((x) => (x.id === v.id ? { ...x, name: before } : x))));
  };

  const add = (view: SavedView<T>, action: "create" | "duplicate", from?: SavedView<T>) => {
    flushDelete();
    const prev = latest.current.activeId;
    applyViews([...views, view]);
    applyActive(view.id);
    say(action === "create" ? `Created ${view.name}.` : `Duplicated as ${view.name}.`);
    track(action, view.id, () => (action === "create" ? onCreate?.(view) : onDuplicate?.(view, from!)), action === "create" ? `Couldn't create “${view.name}”.` : `Couldn't duplicate “${from?.name}”.`, () => {
      // The rolled-back view may hold focus (its tab, or its name field mid-rename): hand focus to the view shown next.
      const renaming = editingId.current === view.id;
      const focused = renaming || tabs.current.get(view.id) === document.activeElement;
      if (renaming) {
        ended.current = true;
        setEditing(null);
      }
      applyViews(latest.current.views.filter((x) => x.id !== view.id));
      if (latest.current.activeId === view.id) applyActive(prev);
      if (focused) focusView(latest.current.activeId);
    });
  };
  const create = () => {
    const view: SavedView<T> = { id: newViewId(), name: nextViewName(views), ...(currentData !== undefined ? { data: structuredClone(currentData) } : {}) };
    add(view, "create");
    if (allowRename) startRename(view, true);
  };
  const duplicate = (v: SavedView<T>) => {
    if (pending[v.id]) return;
    const copy = duplicateView(v, views);
    add(copy, "duplicate", v);
    focusView(copy.id);
  };
  const remove = (v: SavedView<T>) => {
    if (!allowDelete || v.isLocked || views.length <= 1 || pending[v.id]) return;
    flushDelete();
    const wasActive = active?.id === v.id;
    const r = removeView(views, v.id, active?.id);
    applyViews(r.views);
    if (wasActive && r.activeId) applyActive(r.activeId);
    setUndo({ view: v, index: r.index, wasActive });
    say(`Deleted ${v.name}. Undo is available for a few seconds.`);
    focusView(r.activeId ?? r.views[0]?.id);
    commitDelete.current = () => track("delete", v.id, () => onDelete?.(v), `Couldn't delete “${v.name}”.`, () => applyViews(restoreView(latest.current.views, v, r.index)));
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(flushDelete, UNDO_MS);
  };
  const undoDelete = () => {
    if (!undo) return;
    clearTimeout(undoTimer.current);
    commitDelete.current = null;
    applyViews(restoreView(latest.current.views, undo.view, undo.index));
    if (undo.wasActive) applyActive(undo.view.id);
    say(`Restored ${undo.view.name}.`);
    focusView(undo.view.id);
    setUndo(null);
  };
  const makeDefault = (v: SavedView<T>) => {
    if (v.isDefault) return;
    const prev = views.find((x) => x.isDefault)?.id;
    applyViews(withDefault(views, v.id));
    say(`${v.name} opens by default.`);
    track("setDefault", v.id, () => onSetDefault?.(v), `Couldn't make “${v.name}” the default.`, () => applyViews(latest.current.views.map((x) => ({ ...x, isDefault: x.id === prev }))));
  };
  const save = () => {
    if (!active || active.isLocked || pending[active.id]) return;
    const before = active.data;
    const saved = currentData !== undefined ? { ...active, data: structuredClone(currentData) } : active;
    if (currentData !== undefined) applyViews(views.map((x) => (x.id === active.id ? saved : x)));
    say(`Saved ${active.name}.`);
    focusView(active.id);
    track("save", active.id, () => onSave?.(saved), `Couldn't save “${active.name}”.`, () => applyViews(latest.current.views.map((x) => (x.id === saved.id ? { ...x, data: before } : x))));
  };
  const discard = () => {
    if (!active) return;
    onReset?.(active);
    say(`Changes to ${active.name} discarded.`);
    focusView(active.id);
  };
  const select = (id: string) => {
    if (id === active?.id) return;
    setFailure(null);
    applyActive(id);
  };

  const optionsFor = (v: SavedView<T>): MenuItem[] => [
    // F2 works on a focused tab, so the hint only shows in the tabs layout.
    ...(allowRename ? [{ id: "rename", label: "Rename", shortcut: variant === "tabs" ? "F2" : undefined, disabled: v.isLocked }] : []),
    ...(allowDuplicate ? [{ id: "duplicate", label: "Duplicate" }] : []),
    ...(allowSetDefault ? [{ id: "default", label: v.isDefault ? "Opens by default" : "Open by default", kind: "checkbox" as const, checked: !!v.isDefault, keepOpen: false, disabled: v.isDefault }] : []),
    ...(allowDelete ? [{ id: "delete", label: "Delete", danger: true, disabled: v.isLocked || views.length <= 1, description: v.isLocked ? "Locked views can't be deleted" : views.length <= 1 ? "Keep at least one view" : undefined }] : []),
  ];
  const runOption = (id: string, v: SavedView<T>) => {
    if (id === "rename") startRename(v);
    else if (id === "duplicate") duplicate(v);
    else if (id === "default") makeDefault(v);
    else if (id === "delete") remove(v);
    else if (id === "new") create();
    else if (id.startsWith("view:")) select(id.slice(5));
  };

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, v: SavedView<T>, i: number) => {
    const k = e.key;
    let to: SavedView<T> | undefined;
    if (k === "ArrowRight") to = views[(i + 1) % views.length];
    else if (k === "ArrowLeft") to = views[(i - 1 + views.length) % views.length];
    else if (k === "Home") to = views[0];
    else if (k === "End") to = views[views.length - 1];
    else if (k === "F2") {
      e.preventDefault();
      return startRename(v);
    } else if (k === "Delete" && allowDelete) {
      e.preventDefault();
      return remove(v);
    }
    if (to) {
      e.preventDefault();
      select(to.id);
      tabs.current.get(to.id)?.focus();
    }
  };

  const problemId = `${base}-problem`;
  const renameField = (v: SavedView<T>, wide = false) => (
    <input
      ref={editInput}
      aria-label={`Name of view, was ${v.name}`}
      aria-invalid={showProblem && editProblem ? true : undefined}
      aria-describedby={showProblem && editProblem ? problemId : undefined}
      value={editing?.text ?? ""}
      maxLength={60}
      onChange={(e) => {
        setShowProblem(false);
        setEditing((ed) => (ed ? { ...ed, text: e.target.value } : ed));
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          endRename(true);
        } else if (e.key === "Escape") {
          e.preventDefault();
          endRename(false);
        }
      }}
      onBlur={() => (editProblem ? endRename(false) : endRename(true))}
      style={wide ? undefined : { width: `calc(${Math.max(8, (editing?.text.length ?? 0) + 2)}ch + 12px)` }}
      className={cn(fieldClass, "h-8 max-w-[min(16rem,70vw)] rounded-[8px] px-2.5 text-[13px] pointer-coarse:h-10", wide && "w-full max-w-none")}
    />
  );

  const marks = (v: SavedView<T>, isActive: boolean) => (
    <>
      {v.isDefault && (
        <span className="text-amber-500 dark:text-amber-400" title="Opens by default">
          <StarIcon />
          <span className="sr-only">, default</span>
        </span>
      )}
      {v.isLocked && (
        <span className="text-muted-foreground" title="Locked">
          <LockIcon />
          <span className="sr-only">, locked</span>
        </span>
      )}
      {isActive && isDirty && (
        <span className="size-1.5 flex-none rounded-full bg-amber-500" title="Unsaved changes">
          <span className="sr-only">, unsaved changes</span>
        </span>
      )}
    </>
  );

  /* The tab strip scrolls sideways on narrow screens; its clipped ends fade so the hidden tabs read as more to swipe. */
  const strip = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  useEffect(() => {
    const el = strip.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const read = () => {
      const start = el.scrollLeft > 1;
      const end = el.scrollLeft < el.scrollWidth - el.clientWidth - 1;
      setEdges((e) => (e.start === start && e.end === end ? e : { start, end }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    el.addEventListener("scroll", read, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", read);
    };
  }, [variant]);
  const fade = edges.start || edges.end ? `linear-gradient(to right, ${edges.start ? "transparent, black 20px" : "black"}, ${edges.end ? "black calc(100% - 20px), transparent" : "black"})` : undefined;

  const busy = active ? !!pending[active.id] : false;
  const dirtyBar = isDirty && active && (
    <div className="flex flex-none flex-wrap items-center gap-1.5">
      <span className="mr-1 text-[12px] text-amber-700 dark:text-amber-400">Unsaved changes</span>
      {onReset && (
        <Button size="sm" variant="ghost" onClick={discard}>
          Discard
        </Button>
      )}
      {allowCreate && (
        <Button size="sm" variant={active.isLocked ? "primary" : "secondary"} onClick={create}>
          Save as new
        </Button>
      )}
      {!active.isLocked && (
        <Button size="sm" onClick={save} loading={busy}>
          Save
        </Button>
      )}
    </div>
  );

  const status = (failure || undo || (showProblem && editProblem)) && (
    <div ref={statusRow} className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px]">
      {showProblem && editProblem ? (
        <p id={problemId} data-su-m="arrive" className="text-red-600 dark:text-red-400">
          {editProblem}
        </p>
      ) : failure ? (
        <>
          <p data-su-m="arrive" className="text-red-600 dark:text-red-400">
            {failure}
          </p>
          <Button
            size="xs"
            variant="ghost"
            onClick={() => {
              keepFocus();
              setFailure(null);
            }}
          >
            Dismiss
          </Button>
        </>
      ) : undo ? (
        <>
          <p data-su-m="arrive" className="text-muted-foreground">
            Deleted “{undo.view.name}”.
          </p>
          <Button size="xs" variant="secondary" onClick={undoDelete}>
            Undo
          </Button>
        </>
      ) : null}
    </div>
  );

  if (variant === "select") {
    const items: MenuSection[] = [
      { id: "views", label: "Views", items: views.map((v) => ({ id: `view:${v.id}`, label: v.name, icon: v.icon, kind: "radio" as const, checked: v.id === active?.id, trailing: v.isDefault ? <span className="text-amber-500 dark:text-amber-400"><StarIcon /></span> : v.isLocked ? <LockIcon /> : undefined })) },
      ...(active ? [{ id: "options", label: active.name, items: optionsFor(active) }] : []),
      ...(allowCreate ? [{ id: "create", items: [{ id: "new", label: "New view", icon: <PlusIcon /> }] }] : []),
    ];
    return (
      <div data-slot="saved-views" className={cn("grid min-w-0 gap-2", className)}>
        <MotionStyle />
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
          {editing && active && editing.id === active.id ? (
            <div className="w-[min(16rem,100%)]">{renameField(active, true)}</div>
          ) : (
            <Menu
              aria-label={ariaLabel}
              items={items}
              onSelect={(item) => active && runOption(item.id, active)}
              width={260}
              trigger={
                <button
                  ref={(el) => {
                    if (el && active) tabs.current.set(active.id, el);
                  }}
                  type="button"
                  aria-label={`${ariaLabel}: ${active?.name ?? "none"}${isDirty ? ", unsaved changes" : ""}`}
                  aria-busy={busy || undefined}
                  className={cn("inline-flex h-8 max-w-full min-w-0 cursor-pointer items-center gap-2 rounded-[9px] px-2.5 text-[13px] font-medium outline-none pointer-coarse:h-10", SURFACE, "focus-visible:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]", busy && "motion-safe:animate-pulse")}
                >
                  {active?.icon && <span className="grid size-4 flex-none place-items-center text-muted-foreground [&>svg]:size-4">{active.icon}</span>}
                  <span className="min-w-0 truncate">{active?.name ?? "No views"}</span>
                  {active && marks(active, true)}
                  <ChevronIcon />
                </button>
              }
            />
          )}
          {dirtyBar}
        </div>
        {status}
        {announce && (
          <span role="status" aria-live="polite" className="sr-only">
            {spoken}
          </span>
        )}
      </div>
    );
  }

  return (
    <div data-slot="saved-views" className={cn("grid min-w-0 gap-2", className)}>
      <MotionStyle />
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex min-w-0 max-w-full items-center gap-1">
          <div ref={strip} style={fade ? { maskImage: fade, WebkitMaskImage: fade } : undefined} className="-m-1 min-w-0 overflow-x-auto p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {/* A tablist may only hold tabs: while a name is edited in place, the strip is a plain group of buttons. */}
            <div role={editing ? "group" : "tablist"} aria-label={ariaLabel} className="flex w-max items-center gap-1 rounded-[11px] bg-muted p-1">
              {views.map((v, i) => {
                const isActive = v.id === active?.id;
                if (editing?.id === v.id) return <div key={v.id}>{renameField(v)}</div>;
                return (
                  <button
                    key={v.id}
                    ref={(el) => {
                      if (el) tabs.current.set(v.id, el);
                      else tabs.current.delete(v.id);
                    }}
                    type="button"
                    role={editing ? undefined : "tab"}
                    aria-selected={editing ? undefined : isActive}
                    aria-current={editing && isActive ? true : undefined}
                    aria-busy={pending[v.id] ? true : undefined}
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => select(v.id)}
                    onDoubleClick={() => startRename(v)}
                    onKeyDown={(e) => onTabKey(e, v, i)}
                    className={cn(
                      "inline-flex h-7 max-w-[13rem] cursor-pointer items-center gap-1.5 rounded-[8px] px-2.5 text-[13px] whitespace-nowrap transition-[background-color,color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-9",
                      isActive ? "bg-card font-medium text-foreground shadow-[0_0_0_1px_var(--border),0_1px_3px_rgb(0_0_0/0.08)] dark:bg-[color-mix(in_srgb,var(--foreground)_12%,var(--card))]" : "text-muted-foreground hover:text-foreground",
                      pending[v.id] && "motion-safe:animate-pulse",
                      focusRing,
                    )}
                  >
                    {v.icon && <span className="grid size-3.5 flex-none place-items-center [&>svg]:size-3.5">{v.icon}</span>}
                    <span className="min-w-0 truncate">{v.name}</span>
                    {marks(v, isActive)}
                  </button>
                );
              })}
            </div>
          </div>
          {active && !editing && (allowRename || allowDuplicate || allowDelete || allowSetDefault) && (
            <Menu aria-label={`Options for ${active.name}`} items={optionsFor(active)} onSelect={(item) => runOption(item.id, active)} align="end" trigger={<Button size="sm" variant="ghost" icon={<DotsIcon />} aria-label={`Options for ${active.name}`} className="flex-none" />} />
          )}
          {allowCreate && <Button size="sm" variant="ghost" icon={<PlusIcon />} aria-label="New view" onClick={create} disabled={!!editing} className="flex-none" />}
        </div>
        <div className="ml-auto">{dirtyBar}</div>
      </div>
      {status}
      {announce && (
        <span role="status" aria-live="polite" className="sr-only">
          {spoken}
        </span>
      )}
    </div>
  );
}
