"use client";

/**
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan) src/app/(main)/dashboard/file-manager/_components/{folders-section,file-grid-view,file-list-view}.tsx @5758ace.
 *
 * The content of the File Manager template: the folder cards, the files as a grid or a sortable list with
 * selection, and the empty states.
 */
import { useRef, type ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { DataTableActionBar } from "@/components/ui/some-uiux/data-table/data-table-action-bar";
import { ariaSort, headerState, toggleShown, toggleSort, type SortRule } from "@/components/ui/some-uiux/data-table/table-utils";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ICON, ME, glyph, type FmItem } from "./file-manager-data";
import { FileTile, FolderCard, ItemMenu, KindTile, type ItemAction, type OpenMods } from "./file-manager-parts";
import { formatWhen, sizeText } from "./file-manager-utils";

const SectionHead = ({ id, title, count, children }: { id: string; title: string; count: number; children?: ReactNode }) => (
  <div className="flex min-h-7 items-center gap-2.5">
    {children}
    <h2 id={id} className="text-[14px] font-semibold tracking-tight">
      {title}
    </h2>
    <span className="text-[12.5px] text-muted-foreground tabular-nums">{count}</span>
  </div>
);

export function FolderSection({
  folders,
  statsOf,
  trashed,
  onOpen,
  onAction,
}: {
  folders: FmItem[];
  statsOf: (id: string) => { count: number; size: number };
  trashed: boolean;
  onOpen: (item: FmItem) => void;
  onAction: (action: ItemAction, item: FmItem) => void;
}) {
  return (
    <section aria-labelledby="fm-folders" className="flex min-w-0 flex-col gap-3">
      <SectionHead id="fm-folders" title="Folders" count={folders.length} />
      {/* A row that scrolls sideways on a phone, a grid from 640px. */}
      <ul
        aria-labelledby="fm-folders"
        className="su-scroll-auto -mx-4 grid snap-x snap-mandatory auto-cols-[minmax(13rem,72%)] grid-flow-col gap-3 overflow-x-auto scroll-px-4 px-4 pt-0.5 pb-1.5 sm:mx-0 sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] sm:overflow-visible sm:px-0 sm:pb-0 [&>li]:snap-start"
      >
        {folders.map((f) => (
          <FolderCard key={f.id} item={f} stats={statsOf(f.id)} trashed={trashed} onOpen={onOpen} onAction={onAction} />
        ))}
      </ul>
    </section>
  );
}

export interface FilesProps {
  files: FmItem[];
  selected: string[];
  trashed: boolean;
  /** Where each file lives, when the view mixes folders (search, Shared, Recent, Starred). */
  locationOf?: (item: FmItem) => string;
  /** A plain click opens the preview; Shift adds a range to the selection, Cmd / Ctrl toggles one file. */
  onOpen: (item: FmItem, mods?: OpenMods) => void;
  onCheck: (item: FmItem, mods: { shift: boolean }) => void;
  onSelectedChange: (ids: string[]) => void;
  onAction: (action: ItemAction, item: FmItem) => void;
  /** The buttons of the selection bar. */
  bulk: ReactNode;
}

export function FilesGrid({ files, selected, trashed, locationOf, onOpen, onCheck, onSelectedChange, onAction, bulk }: FilesProps) {
  const ids = files.map((f) => f.id);
  const head = headerState(selected, ids);
  const picked = selected.filter((s) => ids.includes(s)).length;
  return (
    <section
      aria-labelledby="fm-files"
      className="relative flex min-w-0 flex-col gap-3"
      onKeyDown={(e) => {
        if (e.key === "Escape" && !e.defaultPrevented && picked > 0) onSelectedChange([]);
      }}
    >
      <SectionHead id="fm-files" title="Files" count={files.length}>
        <Checkbox size="sm" aria-label={head.checked ? "Clear selection" : "Select all files"} checked={head.checked} indeterminate={head.indeterminate} onChange={() => onSelectedChange(toggleShown(selected, ids))} />
      </SectionHead>
      <ul aria-labelledby="fm-files" className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(12rem,1fr))]">
        {files.map((f) => (
          <FileTile key={f.id} item={f} selected={selected.includes(f.id)} trashed={trashed} location={locationOf?.(f)} onOpen={onOpen} onCheck={onCheck} onAction={onAction} />
        ))}
      </ul>
      <DataTableActionBar count={picked} onClear={() => onSelectedChange([])} noun={["file", "files"]}>
        {bulk}
      </DataTableActionBar>
    </section>
  );
}

/* The list keeps the look of the kit's DataTable (surface, hairlines, sort glyph, selected row). */
const HAIR = "[border-color:color-mix(in_srgb,var(--foreground)_8%,transparent)]";
const SURFACE = cn(
  "rounded-2xl border bg-card text-[13px] text-card-foreground",
  HAIR,
  "shadow-[inset_0_1px_0_color-mix(in_srgb,var(--foreground)_5%,transparent),0_1px_2px_rgb(0_0_0/0.04)]",
  "dark:[background:color-mix(in_srgb,var(--card)_70%,#000)] dark:shadow-[inset_0_1px_0_color-mix(in_srgb,var(--foreground)_7%,transparent)]",
);

const SortGlyph = ({ dir }: { dir: "ascending" | "descending" | "none" }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-3 flex-none transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)", dir === "none" ? "opacity-0 group-hover:opacity-40 group-focus-visible:opacity-40" : "opacity-80")} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {dir === "descending" ? <path d="M8 3.5v9M4.5 9 8 12.5 11.5 9" /> : <path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" />}
  </svg>
);

export function FilesList({ files, selected, trashed, locationOf, compact, sort, onSortChange, onOpen, onCheck, onSelectedChange, onAction, bulk }: FilesProps & { compact: boolean; sort: SortRule[]; onSortChange: (s: SortRule[]) => void }) {
  const ids = files.map((f) => f.id);
  const head = headerState(selected, ids);
  const picked = selected.filter((s) => ids.includes(s)).length;
  const shift = useRef(false);
  const when = trashed ? "trashed" : "modified";
  const cols: { id: string; label: string; width?: string; end?: boolean }[] = compact
    ? [{ id: "name", label: "Name" }]
    : [
        { id: "name", label: "Name" },
        { id: "owner", label: "Owner", width: "19%" },
        { id: when, label: trashed ? "Deleted" : "Modified", width: "17%" },
        { id: "size", label: "Size", width: "11%", end: true },
      ];
  const cell = cn("border-b group-last/row:border-b-0", HAIR);

  return (
    <section
      aria-labelledby="fm-files"
      className="relative flex min-w-0 flex-col gap-3"
      onKeyDown={(e) => {
        if (e.key === "Escape" && !e.defaultPrevented && picked > 0) onSelectedChange([]);
      }}
    >
      <SectionHead id="fm-files" title="Files" count={files.length} />
      <div className={SURFACE}>
        <div className="su-scroll su-scroll-fade-x overflow-x-auto rounded-2xl">
          <table aria-labelledby="fm-files" className={cn("w-full table-fixed border-separate border-spacing-0", !compact && "min-w-[38rem]")}>
            <colgroup>
              <col style={{ width: 44 }} />
              {cols.map((c) => (
                <col key={c.id} style={{ width: c.width }} />
              ))}
              <col style={{ width: 52 }} />
            </colgroup>
            <thead>
              <tr className="h-[38px]">
                <th scope="col" className={cn("border-b pl-4 text-left", HAIR)}>
                  <Checkbox size="sm" aria-label={head.checked ? "Clear selection" : "Select all files"} checked={head.checked} indeterminate={head.indeterminate} onChange={() => onSelectedChange(toggleShown(selected, ids))} />
                </th>
                {cols.map((c) => {
                  const dir = ariaSort(sort, c.id);
                  return (
                    <th key={c.id} scope="col" aria-sort={dir} className={cn("border-b px-3 text-[12px] font-medium whitespace-nowrap text-muted-foreground", c.end ? "text-right" : "text-left", HAIR)}>
                      <button
                        type="button"
                        onClick={() => onSortChange(toggleSort(sort, c.id))}
                        className={cn("group -mx-1.5 inline-flex items-center gap-1 rounded-[6px] px-1.5 py-1 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:text-foreground", dir !== "none" && "text-foreground", focusRing)}
                      >
                        {c.end && <SortGlyph dir={dir} />}
                        {c.label}
                        {!c.end && <SortGlyph dir={dir} />}
                      </button>
                    </th>
                  );
                })}
                <th scope="col" className={cn("border-b", HAIR)}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {files.map((f) => {
                const on = selected.includes(f.id);
                const sub = compact ? (trashed ? `Deleted ${formatWhen(f.trashedAt!, true)}` : `${sizeText(f.size ?? 0)} · ${formatWhen(f.modified, true)}`) : locationOf?.(f);
                return (
                  <tr
                    key={f.id}
                    aria-selected={on}
                    onClick={(e) => onOpen(f, { shift: e.shiftKey, toggle: e.metaKey || e.ctrlKey })}
                    className={cn(
                      "group/row h-12 cursor-pointer transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)]",
                      on && "bg-[color-mix(in_srgb,var(--ring)_8%,transparent)] hover:bg-[color-mix(in_srgb,var(--ring)_11%,transparent)]",
                    )}
                  >
                    <td
                      className={cn(cell, "pl-4")}
                      onClick={(e) => e.stopPropagation()}
                      onClickCapture={(e) => (shift.current = e.shiftKey)}
                      onKeyDownCapture={(e) => (shift.current = e.shiftKey)}
                    >
                      <Checkbox size="sm" aria-label={`Select ${f.name}`} checked={on} onChange={() => onCheck(f, { shift: shift.current })} />
                    </td>
                    <td className={cn(cell, "px-3")}>
                      <span className="flex min-w-0 items-center gap-2.5">
                        <KindTile item={f} size="sm" />
                        <span className="flex min-w-0 flex-col">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpen(f, { shift: e.shiftKey, toggle: e.metaKey || e.ctrlKey });
                              }}
                              className={cn("-mx-0.5 truncate rounded-[5px] px-0.5 text-left text-[13px] leading-5 font-medium hover:underline", focusRing)}
                            >
                              {f.name}
                            </button>
                            {f.starred && (
                              <span className="flex-none text-amber-500 [&_svg]:size-3 [&_svg]:fill-current" role="img" aria-label="Starred">
                                {glyph(ICON.star)}
                              </span>
                            )}
                          </span>
                          {sub && <span className="truncate text-[12px] leading-4 text-muted-foreground tabular-nums">{sub}</span>}
                        </span>
                      </span>
                    </td>
                    {!compact && (
                      <>
                        <td className={cn(cell, "px-3")}>
                          <span className="flex min-w-0 items-center gap-2">
                            <Avatar label={f.owner} size="xs" shape="circle" decorative />
                            <span className="truncate">{f.owner === ME ? "You" : f.owner}</span>
                          </span>
                        </td>
                        <td className={cn(cell, "truncate px-3 text-muted-foreground tabular-nums")}>{formatWhen(trashed ? f.trashedAt! : f.modified)}</td>
                        <td className={cn(cell, "px-3 text-right text-muted-foreground tabular-nums")}>{sizeText(f.size ?? 0)}</td>
                      </>
                    )}
                    <td className={cn(cell, "pr-3 text-right")} onClick={(e) => e.stopPropagation()}>
                      <ItemMenu item={f} trashed={trashed} onAction={onAction} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <DataTableActionBar count={picked} onClear={() => onSelectedChange([])} noun={["file", "files"]}>
        {bulk}
      </DataTableActionBar>
    </section>
  );
}
