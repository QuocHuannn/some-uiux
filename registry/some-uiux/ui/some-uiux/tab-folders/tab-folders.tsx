"use client";
/** @registry name="tab-folders" type="ui" title="Tab Folders" description="A compact tab strip where open tabs can be gathered into coloured folders: pick several with Shift or Ctrl/Cmd click (Space from the keyboard), press Group or Ctrl/Cmd+G, and they glide together behind a named chip that folds them away and opens them again. Arrow keys move along the strip; every change is announced." */
/* Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/tab-folders/index.tsx @dae24ee. */

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { useFlip } from "@/lib/some-uiux/motion";

export interface FolderTab {
  id: string;
  title: string;
  /** A small decorative glyph; a dot is drawn when there is none. */
  icon?: ReactNode;
}

export interface TabFolder {
  id: string;
  name: string;
  tabs: string[];
  collapsed: boolean;
}

export interface TabFoldersProps {
  tabs: readonly FolderTab[];
  /** The open tab (controlled). */
  active?: string;
  defaultActive?: string;
  onActiveChange?: (id: string) => void;
  /** Folders at first render. */
  defaultFolders?: readonly TabFolder[];
  onFoldersChange?: (folders: TabFolder[]) => void;
  /** Name for a new folder, from its tabs. Defaults to the first tab's title. */
  nameFolder?: (tabs: FolderTab[]) => string;
  /** The page under the strip; a function receives the open tab's id. */
  children?: ReactNode | ((active: string | undefined) => ReactNode);
  /** Accessible name of the strip. */
  label?: string;
  /** Read selections and folder changes politely. */
  announce?: boolean;
  className?: string;
}

const TINTS = [
  "bg-chart-1/12 ring-chart-1/35 [--su-tf-ink:var(--chart-1)]",
  "bg-chart-3/14 ring-chart-3/40 [--su-tf-ink:var(--chart-3)]",
  "bg-chart-4/14 ring-chart-4/40 [--su-tf-ink:var(--chart-4)]",
  "bg-chart-5/12 ring-chart-5/35 [--su-tf-ink:var(--chart-5)]",
];

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function TabFolders({
  tabs,
  active: activeProp,
  defaultActive,
  onActiveChange,
  defaultFolders = [],
  onFoldersChange,
  nameFolder = (t) => t[0]?.title ?? "Folder",
  children,
  label = "Open tabs",
  announce = true,
  className,
}: TabFoldersProps) {
  const [ownActive, setOwnActive] = useState(defaultActive ?? tabs[0]?.id);
  const active = activeProp ?? ownActive;
  const [folders, setFolders] = useState<TabFolder[]>(() => [...defaultFolders]);
  const [selected, setSelected] = useState<string[]>([]);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const strip = useRef<HTMLDivElement>(null);
  const anchor = useRef<string | undefined>(undefined);
  const pendingFocus = useRef<string | null>(null);
  const seq = useRef(folders.length);

  const known = new Set(tabs.map((t) => t.id));
  // Folders keep only tabs that still exist; an emptied folder goes away.
  const live = folders.map((f) => ({ ...f, tabs: f.tabs.filter((id) => known.has(id)) })).filter((f) => f.tabs.length > 0);
  const folderOf = (id: string) => live.find((f) => f.tabs.includes(id));
  const sel = selected.filter((id) => known.has(id) && !folderOf(id));

  useFlip(strip, { selector: "[data-su-flip]" });

  useLayoutEffect(() => {
    const key = pendingFocus.current;
    pendingFocus.current = null;
    if (key) strip.current?.querySelector<HTMLElement>(`[data-su-tf="${CSS.escape(key)}"]`)?.focus();
  });

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(t);
  }, [message]);

  const say = (text: string) => announce && setMessage((m) => (m === text ? `${text}\u00a0` : text));

  const commitFolders = (next: TabFolder[]) => {
    setFolders(next);
    onFoldersChange?.(next);
  };

  const open = (id: string) => {
    if (activeProp === undefined) setOwnActive(id);
    onActiveChange?.(id);
  };

  const choose = (next: string[]) => {
    setSelected(next);
    if (next.length) say(`${plural(next.length, "tab", "tabs")} selected.`);
  };

  const group = () => {
    const ids = tabs.filter((t) => sel.includes(t.id)).map((t) => t.id);
    if (!ids.length) return;
    const id = `f${++seq.current}`;
    const name = nameFolder(tabs.filter((t) => ids.includes(t.id)));
    commitFolders([...live, { id, name, tabs: ids, collapsed: false }]);
    setSelected([]);
    pendingFocus.current = `folder:${id}`;
    setFocusKey(`folder:${id}`);
    say(`Grouped ${plural(ids.length, "tab", "tabs")} as ${name}.`);
  };

  const toggleFolder = (f: TabFolder) => {
    commitFolders(live.map((x) => (x.id === f.id ? { ...x, collapsed: !x.collapsed } : x)));
    say(`${f.name} ${f.collapsed ? "opened" : "folded"}.`);
  };

  const ungroup = (f: TabFolder) => {
    commitFolders(live.filter((x) => x.id !== f.id));
    // The folder's buttons are about to go: focus its first tab.
    pendingFocus.current = `tab:${f.tabs[0]}`;
    setFocusKey(`tab:${f.tabs[0]}`);
    say(`${f.name} ungrouped.`);
  };

  const pressTab = (e: MouseEvent<HTMLButtonElement>, tab: FolderTab, nested: boolean) => {
    if (nested) return open(tab.id);
    if (e.shiftKey) {
      const order = tabs.filter((t) => !folderOf(t.id)).map((t) => t.id);
      // The range starts at the last picked tab, else at the open tab (as tab strips do), else at this one.
      const from = [anchor.current, active, tab.id].find((id) => id && order.includes(id))!;
      anchor.current = from;
      const a = order.indexOf(from);
      const b = order.indexOf(tab.id);
      return choose(order.slice(Math.min(a, b), Math.max(a, b) + 1));
    }
    anchor.current = tab.id;
    if (e.metaKey || e.ctrlKey) return choose(sel.includes(tab.id) ? sel.filter((x) => x !== tab.id) : [...sel, tab.id]);
    setSelected([]);
    open(tab.id);
  };

  /** Ctrl/Cmd+G, Ctrl/Cmd+Shift+G and Escape, from the strip or the Group bar. Returns true when handled. */
  const shortcut = (e: KeyboardEvent<HTMLElement>, fromBar: boolean) => {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "g") {
      // Only claim the keys when they do something, so the browser's find-next still works otherwise.
      if (e.shiftKey) {
        const f = fromBar ? undefined : live.find((x) => focusKey === `folder:${x.id}` || x.tabs.some((t) => focusKey === `tab:${t}`));
        if (!f) return false;
        e.preventDefault();
        ungroup(f);
      } else {
        if (!sel.length) return false;
        e.preventDefault();
        group();
      }
      return true;
    }
    if (e.key === "Escape" && sel.length) {
      e.preventDefault();
      setSelected([]);
      say("Selection cleared.");
      // The bar is about to hide: a focused Group button hands focus back to the strip.
      if (fromBar) {
        const key = stop ?? null;
        if (key) {
          pendingFocus.current = key;
          setFocusKey(key);
        }
      }
      return true;
    }
    return false;
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = [...(strip.current?.querySelectorAll<HTMLElement>("[data-su-tf]") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    const rtl = strip.current ? getComputedStyle(strip.current).direction === "rtl" : false;
    const step = (d: number) => {
      const el = items[(i + d + items.length) % items.length];
      if (!el) return;
      setFocusKey(el.dataset.suTf!);
      el.focus();
      el.scrollIntoView({ block: "nearest", inline: "nearest" });
    };
    if (shortcut(e, false)) return;
    if (i < 0) return;
    const k = e.key;
    if (k === "ArrowRight") step(rtl ? -1 : 1);
    else if (k === "ArrowLeft") step(rtl ? 1 : -1);
    else if (k === "Home") step(-i);
    else if (k === "End") step(items.length - 1 - i);
    else if (k === " ") {
      // Space picks a loose tab for grouping; Enter opens it.
      const key = items[i]!.dataset.suTf!;
      if (!key.startsWith("tab:")) return;
      const id = key.slice(4);
      if (folderOf(id)) return;
      anchor.current = id;
      choose(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
    } else return;
    e.preventDefault();
  };

  // Keys of every focusable control in strip order; the roving stop is always one that is on screen.
  const visible: string[] = [];
  for (const t of tabs) {
    const f = folderOf(t.id);
    if (!f) visible.push(`tab:${t.id}`);
    else if (f.tabs[0] === t.id) {
      visible.push(`folder:${f.id}`);
      if (!f.collapsed) visible.push(...f.tabs.map((id) => `tab:${id}`), `ungroup:${f.id}`);
    }
  }
  const stop = [focusKey, active && `tab:${active}`].find((k) => k && visible.includes(k)) ?? visible[0];
  const tabStop = (key: string) => (stop === key ? 0 : -1);

  const tabButton = (tab: FolderTab, nested: boolean, hidden = false) => {
    const isActive = active === tab.id;
    const picked = sel.includes(tab.id);
    const key = `tab:${tab.id}`;
    return (
      <button
        key={tab.id}
        type="button"
        data-su-flip={tab.id}
        data-su-tf={hidden ? undefined : key}
        tabIndex={hidden ? -1 : tabStop(key)}
        aria-label={tab.title}
        title={isActive ? undefined : tab.title}
        aria-current={isActive ? "page" : undefined}
        aria-pressed={nested ? undefined : picked}
        onClick={(e) => pressTab(e, tab, nested)}
        onFocus={() => setFocusKey(key)}
        className={cn(
          "relative flex h-9 flex-none items-center gap-1.5 rounded-lg border border-transparent text-[12.5px] text-foreground transition-[background-color,border-color,box-shadow] duration-(--su-dur) ease-(--su-ease-out)",
          focusRing,
          isActive ? "bg-card px-2.5 shadow-[0_1px_2px_rgb(0_0_0/0.08)] dark:bg-foreground/10" : "w-8 justify-center px-0 hover:bg-foreground/[0.06]",
          picked && "border-primary/50 bg-primary/10 ring-1 ring-primary/25",
        )}
      >
        <span aria-hidden="true" className="grid size-4 flex-none place-items-center text-muted-foreground [&_svg]:size-3.5">
          {tab.icon ?? <span className="size-1.5 rounded-full bg-current" />}
        </span>
        {isActive ? <span className="max-w-28 truncate font-medium">{tab.title}</span> : null}
      </button>
    );
  };

  const content = typeof children === "function" ? children(active) : children;

  return (
    <section aria-label={label} className={cn("relative w-full overflow-hidden rounded-2xl border border-border bg-card", className)}>
      <div className="border-b border-border bg-muted/60">
      <div
        ref={strip}
        role="toolbar"
        aria-label={`${label}. Shift or Ctrl click, or Space, to pick tabs; Ctrl or Cmd and G groups them.`}
        onKeyDown={onKey}
        className="relative flex items-center gap-0.5 overflow-x-auto p-1.5 pe-6 [scrollbar-width:none] [mask-image:linear-gradient(to_right,black_calc(100%-20px),transparent)] rtl:[mask-image:linear-gradient(to_left,black_calc(100%-20px),transparent)]"
      >
        {tabs.map((tab) => {
          const f = folderOf(tab.id);
          if (!f) return tabButton(tab, false);
          if (f.tabs[0] !== tab.id) return null;
          const tint = TINTS[Math.max(0, (Number(f.id.replace(/\D/g, "")) || 1) - 1) % TINTS.length];
          const fkey = `folder:${f.id}`;
          const holdsActive = !!active && f.tabs.includes(active);
          return (
            <div key={f.id} data-su-flip={fkey} role="group" aria-label={f.name} className={cn("flex flex-none items-center gap-0.5 rounded-xl p-0.5 ring-1", tint)}>
              <button
                type="button"
                data-su-tf={fkey}
                tabIndex={tabStop(fkey)}
                aria-expanded={!f.collapsed}
                onClick={() => toggleFolder(f)}
                onFocus={() => setFocusKey(fkey)}
                className={cn("flex h-8 flex-none items-center gap-1 rounded-lg px-2 text-[12px] font-medium text-foreground hover:bg-foreground/[0.06]", focusRing)}
              >
                <span aria-hidden="true" className="size-2 rounded-full bg-(--su-tf-ink)" />
                <span className="max-w-24 truncate">{f.name}</span>
                {f.collapsed ? <span className="text-muted-foreground tabular-nums">{f.tabs.length}</span> : null}
                {f.collapsed && holdsActive ? <span className="sr-only">, holds the open tab</span> : null}
                <svg viewBox="0 0 12 12" aria-hidden="true" className={cn("size-3 text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", f.collapsed && "-rotate-90 rtl:rotate-90")} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m3 4.5 3 3 3-3" />
                </svg>
              </button>
              <div
                className={cn(
                  "grid transition-[grid-template-columns,opacity] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
                  f.collapsed ? "grid-cols-[0fr] opacity-0" : "grid-cols-[1fr] opacity-100",
                )}
                inert={f.collapsed || undefined}
              >
                <div className="flex min-w-0 items-center gap-0.5 overflow-hidden">
                  {f.tabs.map((id) => tabButton(tabs.find((t) => t.id === id)!, true, f.collapsed))}
                  <button
                    type="button"
                    data-su-tf={f.collapsed ? undefined : `ungroup:${f.id}`}
                    tabIndex={f.collapsed ? -1 : tabStop(`ungroup:${f.id}`)}
                    aria-label={`Ungroup ${f.name}`}
                    onClick={() => ungroup(f)}
                    onFocus={() => setFocusKey(`ungroup:${f.id}`)}
                    className={cn("grid size-7 flex-none place-items-center rounded-md text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground", focusRing)}
                  >
                    <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                      <path d="m3.5 3.5 5 5M8.5 3.5l-5 5" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      </div>
      <div className="relative">
        <div
          className={cn(
            "pointer-events-none absolute inset-x-2 top-2 z-20 flex justify-center transition-[opacity,transform] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
            sel.length ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0",
          )}
        >
          <div
            className={cn("flex max-w-full items-center gap-2 rounded-xl border border-border bg-popover py-1 ps-3 pe-1 text-[12px] text-popover-foreground shadow-md", sel.length && "pointer-events-auto")}
            inert={!sel.length || undefined}
            onKeyDown={(e) => shortcut(e, true)}
          >
            <span className="tabular-nums">{plural(Math.max(1, sel.length), "tab", "tabs")} picked</span>
            <button
              type="button"
              onClick={group}
              className={cn("flex h-8 items-center gap-2 rounded-lg bg-primary px-2.5 font-medium text-primary-foreground hover:bg-primary/90", focusRing)}
            >
              Group
              <kbd aria-hidden="true" className="rounded border border-primary-foreground/25 px-1 font-sans text-[11px] text-primary-foreground/75">
                Ctrl G
              </kbd>
            </button>
          </div>
        </div>
        {content}
      </div>
      {announce ? (
        <span role="status" className="sr-only">
          {message}
        </span>
      ) : null}
    </section>
  );
}

export default TabFolders;
