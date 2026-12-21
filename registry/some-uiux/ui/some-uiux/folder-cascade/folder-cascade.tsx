"use client";
/** @registry name="folder-cascade" type="ui" title="Folder Cascade" description="Drag a file onto a folder and hold: the folder springs open into a menu of its subfolders, and holding over a subfolder opens the next level beside it, so a file travels down a whole tree in one drag. Drop on any row to move it there. From the keyboard, a file opens the same cascade as a menu with Move here at each level." */
/* Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/folder-cascade/index.tsx @dae24ee. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, prefersReducedMotion } from "@/lib/some-uiux/motion";

export interface CascadeFolder {
  id: string;
  name: string;
  folders?: readonly CascadeFolder[];
  /** Names of files already inside, listed under the subfolders. */
  files?: readonly string[];
}

export interface CascadeFile {
  id: string;
  name: string;
}

export interface FolderCascadeProps {
  /** The folder on the desktop and everything under it. */
  root: CascadeFolder;
  /** Files lying on the desktop, ready to be filed. */
  files: readonly CascadeFile[];
  /** Called after a file lands, with the folders from the root down to the one it went into. */
  onMove?: (file: CascadeFile, path: CascadeFolder[]) => void;
  /** How long to hold over a folder before it springs open, in ms. */
  holdMs?: number;
  /** Name of the desktop area. */
  label?: string;
  /** Shown on the desktop once every file has been filed. */
  emptyState?: ReactNode;
  /** Read each move politely. */
  announce?: boolean;
  className?: string;
}

const PANEL_W = 148;
const ROOT_X = 16;
const ROOT_W = 76;

function FolderGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 32" aria-hidden="true" className={className}>
      <path d="M2 5a3 3 0 0 1 3-3h9.4a3 3 0 0 1 2.2 1L19 6h16a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3Z" fill="color-mix(in oklch, var(--chart-1) 55%, var(--card))" />
      <rect x="1" y="10" width="38" height="20" rx="3" fill="color-mix(in oklch, var(--chart-1) 82%, var(--card))" />
      <path d="M4 10.6h32" stroke="var(--card)" strokeOpacity=".6" strokeLinecap="round" />
    </svg>
  );
}

function FileGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 34" aria-hidden="true" className={className}>
      <path d="M3 3a2 2 0 0 1 2-2h12l8 8v22a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" className="fill-card stroke-border" strokeWidth="1.5" />
      <path d="M17 1v6a2 2 0 0 0 2 2h6" className="fill-none stroke-border" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M8 16h12M8 20h12M8 24h8" className="stroke-muted-foreground" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

const keyOf = (path: readonly string[]) => path.join("/");

export function FolderCascade({ root, files, onMove, holdMs = 400, label = "Desktop", emptyState, announce = true, className }: FolderCascadeProps) {
  const [placed, setPlaced] = useState<Record<string, string[]>>({});
  const [open, setOpen] = useState<string[] | null>(null);
  const [moving, setMoving] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [width, setWidth] = useState(0);
  const surface = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const rootBtn = useRef<HTMLButtonElement>(null);
  const fileBtns = useRef(new Map<string, HTMLButtonElement>());
  const held = useRef<{ id: number; file: string; x: number; y: number; live: boolean } | null>(null);
  const timer = useRef<{ key: string; t: number } | null>(null);
  const focusAfter = useRef<(() => void) | null>(null);
  // A drag that ends on its own button is followed by a click: swallow it.
  const dragged = useRef(false);
  const openRef = useRef<string[] | null>(null);
  const menuId = useId();

  const onDesk = files.filter((f) => !placed[f.id]);

  // Walk a path of ids down from the root; stops at the first unknown id.
  const resolve = (path: readonly string[]): CascadeFolder[] => {
    const out: CascadeFolder[] = [];
    let at: CascadeFolder | undefined = path[0] === root.id ? root : undefined;
    for (let i = 0; at; i++) {
      out.push(at);
      const next = path[i + 1];
      at = next ? at.folders?.find((c) => c.id === next) : undefined;
    }
    return out;
  };

  const show = (next: string[] | null) => {
    openRef.current = next;
    setOpen(next);
  };

  const clearTimer = () => {
    if (timer.current) window.clearTimeout(timer.current.t);
    timer.current = null;
    setPending(null);
  };
  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current.t);
  }, []);

  useLayoutEffect(() => {
    const f = focusAfter.current;
    focusAfter.current = null;
    f?.();
  });

  useEffect(() => {
    const el = surface.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const say = (text: string) => {
    if (!announce) return;
    setMessage((m) => (m === text ? `${text}\u00a0` : text));
  };
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(t);
  }, [message]);

  const closeAll = () => {
    clearTimer();
    show(null);
    setMoving(null);
  };

  // A press outside the menus closes them (not during a drag: the pointer is captured then).
  useEffect(() => {
    if (!open || dragging) return;
    const down = (e: globalThis.PointerEvent) => {
      const t = e.target as Element | null;
      if (t?.closest(`[data-su-cascade-menu="${menuId}"]`) || t?.closest(`[data-su-cascade-trigger="${menuId}"]`)) return;
      clearTimer();
      openRef.current = null;
      setOpen(null);
      setMoving(null);
    };
    document.addEventListener("pointerdown", down, true);
    return () => document.removeEventListener("pointerdown", down, true);
  }, [open, dragging, menuId]);

  const bump = () => {
    const el = rootBtn.current;
    if (!el || prefersReducedMotion() || typeof el.animate !== "function") return;
    el.animate([{ transform: "scale(1)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }], { duration: 320, easing: EASE.out });
  };

  const moveTo = (fileId: string, path: string[], viaKeyboard: boolean) => {
    const file = files.find((f) => f.id === fileId);
    const folders = resolve(path);
    if (!file || !folders.length) return;
    const ids = folders.map((f) => f.id);
    const index = onDesk.findIndex((f) => f.id === fileId);
    const rest = onDesk.filter((f) => f.id !== fileId);
    setPlaced((p) => ({ ...p, [fileId]: ids }));
    closeAll();
    bump();
    say(`Moved ${file.name} to ${folders.map((f) => f.name).join(" / ")}`);
    onMove?.(file, folders);
    // The file leaves the desktop: focus the next file, else the folder.
    const hadFocus = viaKeyboard || fileBtns.current.get(fileId) === document.activeElement;
    if (hadFocus) {
      const next = rest[Math.min(index, rest.length - 1)];
      focusAfter.current = () => (next ? fileBtns.current.get(next.id) : rootBtn.current)?.focus();
    }
  };

  const focusPanelItem = (depth: number, which: "first" | string) => {
    focusAfter.current = () => {
      const panel = surface.current?.querySelector<HTMLElement>(`[data-su-cascade-depth="${depth}"]`);
      const items = Array.from(panel?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
      const hit = which === "first" ? items[0] : items.find((i) => i.dataset.suFolderPath === which);
      (hit ?? items[0])?.focus();
    };
  };

  const openFromKeyboard = (fileId: string | null) => {
    setMoving(fileId);
    show([root.id]);
    focusPanelItem(0, "first");
  };

  // ── Drag ────────────────────────────────────────────────────────────────
  const targetAt = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-su-folder-path]");
    return el && surface.current?.contains(el) ? el.dataset.suFolderPath! : null;
  };

  const placeGhost = (x: number, y: number) => {
    const s = surface.current;
    const g = ghost.current;
    if (!s || !g) return;
    const r = s.getBoundingClientRect();
    const sx = s.offsetWidth ? r.width / s.offsetWidth : 1;
    const sy = s.offsetHeight ? r.height / s.offsetHeight : 1;
    g.style.transform = `translate(${(x - r.left) / sx}px, ${(y - r.top) / sy}px)`;
  };

  const hover = (key: string | null) => {
    if (key === null) {
      clearTimer();
      return;
    }
    const cur = openRef.current ? keyOf(openRef.current) : null;
    if (key === cur || timer.current?.key === key) return;
    clearTimer();
    setPending(key);
    timer.current = {
      key,
      t: window.setTimeout(() => {
        timer.current = null;
        setPending(null);
        show(key.split("/"));
      }, holdMs),
    };
  };

  const endDrag = (drop: string | null) => {
    const h = held.current;
    held.current = null;
    if (h?.live) dragged.current = true;
    setDragging(false);
    clearTimer();
    if (h?.live && drop) moveTo(h.file, drop.split("/"), false);
    else if (h?.live) {
      show(null);
      setMoving(null);
    }
  };

  const filePointer = {
    onPointerDown: (e: PointerEvent<HTMLButtonElement>, file: string) => {
      if (e.button !== 0 || !e.isPrimary) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragged.current = false;
      held.current = { id: e.pointerId, file, x: e.clientX, y: e.clientY, live: false };
    },
    onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
      const h = held.current;
      if (h?.id !== e.pointerId) return;
      if (!h.live) {
        if (Math.hypot(e.clientX - h.x, e.clientY - h.y) < 6) return;
        h.live = true;
        show(null);
        setMoving(h.file);
        setDragging(true);
      }
      placeGhost(e.clientX, e.clientY);
      hover(targetAt(e.clientX, e.clientY));
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      if (held.current?.id !== e.pointerId) return;
      endDrag(held.current.live ? targetAt(e.clientX, e.clientY) : null);
    },
  };

  // The ghost is placed before paint on the first live frame.
  useLayoutEffect(() => {
    if (dragging && held.current) placeGhost(held.current.x, held.current.y);
  }, [dragging]);

  // ── Menus ───────────────────────────────────────────────────────────────
  const panels = open ? resolve(open) : [];
  const paths = panels.map((_, d) => open!.slice(0, d + 1));
  const movingFile = moving ? files.find((f) => f.id === moving) : undefined;
  const filesIn = (path: string[]) => {
    const k = keyOf(path);
    const extra = files.filter((f) => placed[f.id] && keyOf(placed[f.id]!) === k).map((f) => f.name);
    return [...(resolve(path).at(-1)?.files ?? []), ...extra];
  };

  // Cascade to the right of the folder; when the desktop is narrow, later panels overlap the earlier ones.
  const start = ROOT_X + ROOT_W + 8;
  const room = Math.max(0, width - start - PANEL_W - 12);
  const step = panels.length > 1 ? Math.max(28, Math.min(PANEL_W + 6, room / (panels.length - 1))) : 0;

  const onMenuKey = (e: KeyboardEvent<HTMLElement>, depth: number) => {
    const panel = e.currentTarget;
    const items = Array.from(panel.querySelectorAll<HTMLElement>('[role="menuitem"]'));
    const i = items.indexOf(document.activeElement as HTMLElement);
    // Levels open towards the inline end, so the open and back keys swap on a right-to-left page.
    const rtl = getComputedStyle(panel).direction === "rtl";
    const k = rtl && e.key === "ArrowLeft" ? "ArrowRight" : rtl && e.key === "ArrowRight" ? "ArrowLeft" : e.key;
    if (k.length === 1 && k.trim() && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Typeahead: the next item whose name starts with the typed character.
      const ch = k.toLocaleLowerCase();
      const order = [...items.slice(i + 1), ...items.slice(0, i + 1)];
      order.find((it) => it.textContent?.trim().toLocaleLowerCase().startsWith(ch))?.focus();
    } else if (k === "ArrowDown") items[(i + 1) % items.length]?.focus();
    else if (k === "ArrowUp") items[(i - 1 + items.length) % items.length]?.focus();
    else if (k === "Home") items[0]?.focus();
    else if (k === "End") items.at(-1)?.focus();
    else if (k === "ArrowLeft" && depth > 0) {
      show(open!.slice(0, depth));
      focusPanelItem(depth - 1, keyOf(paths[depth]!));
    } else if (k === "Escape" || k === "Tab") {
      const back = moving ? fileBtns.current.get(moving) : rootBtn.current;
      closeAll();
      (back ?? rootBtn.current)?.focus();
    } else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div className={cn("w-full", className)}>
      <div
        ref={surface}
        role="group"
        aria-label={label}
        className="relative h-80 w-full overflow-hidden rounded-xl border border-border bg-[linear-gradient(160deg,color-mix(in_oklch,var(--muted)_70%,var(--background)),var(--muted))]"
        onKeyDown={(e) => {
          if (e.key === "Escape" && held.current?.live) {
            e.preventDefault();
            endDrag(null);
          } else if (e.key === "Escape" && open) {
            // Menus opened with the pointer leave focus on the trigger (or a file): Escape still closes them.
            e.preventDefault();
            const back = moving ? fileBtns.current.get(moving) : rootBtn.current;
            const focusInside = surface.current?.contains(document.activeElement);
            closeAll();
            if (focusInside) (back ?? rootBtn.current)?.focus();
          }
        }}
      >
        <button
          ref={rootBtn}
          type="button"
          data-su-folder-path={root.id}
          data-su-cascade-trigger={menuId}
          aria-haspopup="menu"
          aria-expanded={open !== null}
          aria-label={`Open ${root.name}`}
          onClick={(e) => {
            if (open) closeAll();
            else if (e.detail === 0) openFromKeyboard(null);
            else show([root.id]);
          }}
          className={cn(
            "absolute top-4 z-10 grid w-[76px] justify-items-center gap-1 rounded-lg p-1.5 text-[12px] text-foreground transition-colors duration-(--su-dur-fast)",
            focusRing,
            pending === root.id ? "bg-chart-1/15" : "hover:bg-foreground/[0.06]",
          )}
          style={{ insetInlineStart: ROOT_X }}
        >
          <FolderGlyph className="h-9 w-11 drop-shadow-sm" />
          <span className="max-w-full truncate">{root.name}</span>
        </button>

        <ul aria-label="Files on the desktop" className="absolute end-4 top-4 grid w-[84px] gap-1">
          {onDesk.map((f) => (
            <li key={f.id} className="list-none">
              <button
                ref={(el) => {
                  if (el) fileBtns.current.set(f.id, el);
                  else fileBtns.current.delete(f.id);
                }}
                type="button"
                data-su-cascade-trigger={menuId}
                aria-haspopup="menu"
                aria-expanded={moving === f.id && open !== null}
                aria-label={`Move ${f.name}`}
                onClick={(e) => {
                  // A keyboard press (detail 0) or a plain click opens the menu; a drag never clicks.
                  // The click that follows a drag (or a cancelled one) is the pointer's; a keyboard click has detail 0.
                  if (held.current?.live || (dragged.current && e.detail !== 0)) {
                    dragged.current = false;
                    return;
                  }
                  if (moving === f.id && open) closeAll();
                  else if (e.detail === 0) openFromKeyboard(f.id);
                  else {
                    setMoving(f.id);
                    show([root.id]);
                  }
                }}
                onPointerDown={(e) => filePointer.onPointerDown(e, f.id)}
                onPointerMove={filePointer.onPointerMove}
                onPointerUp={filePointer.onPointerUp}
                onPointerCancel={() => endDrag(null)}
                onLostPointerCapture={() => {
                  if (held.current) endDrag(null);
                }}
                className={cn(
                  "grid w-full touch-none select-none justify-items-center gap-1 rounded-lg p-1.5 text-center text-[11px] leading-[14px] text-foreground transition-[opacity,background-color] duration-(--su-dur-fast)",
                  focusRing,
                  moving === f.id ? "bg-chart-1/10" : "hover:bg-foreground/[0.06]",
                  dragging && moving === f.id && "opacity-30",
                )}
              >
                <FileGlyph className="h-8 w-7" />
                <span className="line-clamp-2 max-w-full break-words">{f.name}</span>
              </button>
            </li>
          ))}
        </ul>

        {onDesk.length === 0 && emptyState ? <div className="absolute inset-x-4 bottom-4 grid place-items-center">{emptyState}</div> : null}

        {panels.map((folder, d) => {
          const path = paths[d]!;
          const pk = keyOf(path);
          const childPath = (c: CascadeFolder) => keyOf([...path, c.id]);
          const names = filesIn(path);
          return (
            <div
              key={pk}
              role="menu"
              aria-label={movingFile ? `Move ${movingFile.name}: ${folder.name}` : folder.name}
              data-su-cascade-menu={menuId}
              data-su-cascade-depth={d}
              data-su-folder-path={pk}
              onKeyDown={(e) => onMenuKey(e, d)}
              className="absolute z-20 motion-safe:animate-[su-cascade-in_180ms_cubic-bezier(0.22,1,0.36,1)_both] max-h-[calc(100%-1.5rem)] overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-[0_8px_24px_-8px_rgb(0_0_0/0.25)]"
              style={{ insetInlineStart: start + d * step, top: 16 + d * 18, width: PANEL_W }}
            >
              <div className="flex items-center gap-1.5 px-1.5 pt-0.5 pb-1 text-[11px] font-medium text-muted-foreground">
                <FolderGlyph className="h-3 w-3.5 flex-none" />
                <span className="truncate">{folder.name}</span>
              </div>
              {movingFile && !dragging ? (
                <button
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  data-su-folder-path={pk}
                  onClick={() => moveTo(movingFile.id, path, true)}
                  className={cn("flex min-h-8 w-full items-center rounded-md px-1.5 text-start text-[12px] font-medium text-foreground hover:bg-accent focus-visible:bg-accent", focusRing, "focus-visible:outline-offset-[-2px]")}
                >
                  <span className="truncate">Move here</span>
                </button>
              ) : null}
              {folder.folders?.map((c) => {
                const ck = childPath(c);
                const isOpen = open!.length > d + 1 && open![d + 1] === c.id;
                const loading = pending === ck;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="menuitem"
                    tabIndex={-1}
                    aria-haspopup="menu"
                    aria-expanded={isOpen}
                    data-su-folder-path={ck}
                    onClick={() => show(isOpen ? path : [...path, c.id])}
                    onKeyDown={(e) => {
                      const forward = getComputedStyle(e.currentTarget).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
                      if (e.key !== forward && e.key !== "Enter" && e.key !== " ") return;
                      e.preventDefault();
                      e.stopPropagation();
                      show([...path, c.id]);
                      focusPanelItem(d + 1, "first");
                    }}
                    className={cn(
                      "relative flex min-h-8 w-full items-center gap-1.5 overflow-hidden rounded-md px-1.5 text-start text-[12px]",
                      focusRing,
                      "focus-visible:outline-offset-[-2px]",
                      isOpen ? "bg-primary text-primary-foreground" : "hover:bg-accent",
                    )}
                  >
                    {loading ? <span aria-hidden="true" className="absolute inset-0 origin-left bg-chart-1/20 rtl:origin-right motion-safe:animate-[su-cascade-load_400ms_linear_both]" style={{ animationDuration: `${holdMs}ms` }} /> : null}
                    <FolderGlyph className="relative h-3 w-3.5 flex-none" />
                    <span className="relative min-w-0 flex-1 truncate">{c.name}</span>
                    <svg viewBox="0 0 8 8" aria-hidden="true" className="relative size-2 flex-none opacity-60 rtl:-scale-x-100">
                      <path d="M2.5 1 5.5 4 2.5 7" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                );
              })}
              {names.map((n) => (
                <div key={n} className="truncate px-1.5 py-1 text-[11px] text-muted-foreground">
                  {n}
                </div>
              ))}
              {!folder.folders?.length && !names.length ? <div className="px-1.5 py-1 text-[11px] text-muted-foreground">Empty</div> : null}
            </div>
          );
        })}

        {dragging && movingFile ? (
          <div ref={ghost} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 z-30">
            <div className="grid -translate-x-1/2 -translate-y-3/4 justify-items-center gap-0.5 drop-shadow-lg">
              <FileGlyph className="h-9 w-8" />
              <span className="max-w-24 truncate rounded bg-[color-mix(in_oklch,var(--chart-1)_76%,black)] px-1 text-[10px] leading-[14px] text-white">{movingFile.name}</span>
            </div>
          </div>
        ) : null}
      </div>
      {announce ? (
        <span role="status" className="sr-only">
          {message}
        </span>
      ) : null}
    </div>
  );
}

export default FolderCascade;
