"use client";

/**
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan) src/app/(main)/dashboard/file-manager/_components/{folders-section,file-grid-view,file-actions}.tsx @5758ace.
 *
 * Pieces of the File Manager template: thumbnails drawn from each file's content, the folder card, the file tile,
 * the storage meter for the sidebar and the per-item menu.
 */
import { useRef } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Menu, type MenuItem, type MenuSection } from "@/components/ui/some-uiux/menu";
import { Progress } from "@/components/ui/some-uiux/progress";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { CATEGORY, ICON, KIND_LABEL, KIND_TONE, ME, QUOTA, glyph, kindIcon, type FmItem } from "./file-manager-data";
import { CATEGORY_ORDER, formatWhen, namesText, plural, sizeText, storageOf } from "./file-manager-utils";

/** Modifier keys of a click on a file: Shift adds a range to the selection, Cmd / Ctrl toggles one file. */
export interface OpenMods {
  shift: boolean;
  toggle: boolean;
}

/* ── Thumbnails ── */

export const svgUrl = (markup: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;

/** An image file's picture: its asset, its upload or its SVG markup. */
export const imageSrc = (item: FmItem) => item.src ?? (item.content?.startsWith("<svg") ? svgUrl(item.content) : undefined);

/** Small stable number from a string, for drawing (waveforms). */
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const lines = (item: FmItem) => (item.content ?? "").split("\n").filter((l) => l.trim());

/** A paper sheet with the shape of the file's first lines. */
function Paper({ item }: { item: FmItem }) {
  const rows = lines(item).slice(0, 9);
  if (item.kind === "sheet") {
    const cells = rows.slice(0, 6).map((r) => r.split(",").slice(0, 4));
    return (
      <span className="grid w-[64%] gap-px overflow-hidden rounded-[3px] bg-border p-px shadow-[0_1px_3px_rgb(0_0_0/0.08)]" style={{ gridTemplateColumns: "repeat(4,minmax(0,1fr))" }}>
        {cells.flatMap((r, i) =>
          [0, 1, 2, 3].map((j) => (
            <span key={`${i}-${j}`} className={cn("flex h-2.5 items-center px-[3px]", i === 0 ? "bg-emerald-500/20" : "bg-background")}>
              <span className={cn("h-[2px] rounded-full", i === 0 ? "bg-emerald-700/60 dark:bg-emerald-300/60" : "bg-foreground/25")} style={{ width: `${Math.min(100, 30 + (r[j]?.length ?? 0) * 7)}%` }} />
            </span>
          )),
        )}
      </span>
    );
  }
  const code = item.kind === "code";
  return (
    <span className={cn("flex h-[84%] w-[60%] flex-col gap-[5px] rounded-[4px] p-[10%] shadow-[0_1px_3px_rgb(0_0_0/0.1),0_0_0_1px_color-mix(in_srgb,var(--foreground)_8%,transparent)]", code ? "bg-foreground/[0.04] dark:bg-background/60" : "bg-background")}>
      {rows.map((r, i) => {
        const indent = code ? Math.min(3, (r.match(/^ */)?.[0].length ?? 0) / 2) : 0;
        const head = !code && (i === 0 || r.startsWith("#"));
        return (
          <span
            key={i}
            className={cn("block flex-none rounded-full", head ? "h-[4px] bg-foreground/55" : "h-[2.5px] bg-foreground/20", code && (i % 3 === 1 ? "bg-indigo-500/45" : i % 3 === 2 ? "bg-emerald-500/40" : "bg-foreground/25"))}
            style={{ width: `${Math.max(18, Math.min(100, r.trim().length * (head ? 4.2 : 2.6)))}%`, marginLeft: `${indent * 10}%` }}
          />
        );
      })}
    </span>
  );
}

/** A picture of the file: the image itself, or a drawing of its content. */
export function FileThumb({ item, className }: { item: FmItem; className?: string }) {
  const kind = item.kind ?? "file";
  const img = kind === "image" ? imageSrc(item) : undefined;
  return (
    <span aria-hidden="true" className={cn("relative grid place-items-center overflow-hidden bg-[color-mix(in_srgb,var(--muted)_70%,transparent)]", className)}>
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt="" loading="lazy" draggable={false} className="size-full object-cover" />
      ) : kind === "video" ? (
        <span className="grid size-full place-items-center bg-[linear-gradient(135deg,color-mix(in_srgb,var(--color-amber-500)_22%,var(--card)),color-mix(in_srgb,var(--foreground)_12%,var(--card)))]">
          <span className="grid size-9 place-items-center rounded-full bg-background/90 text-foreground shadow-sm [&_svg]:ml-0.5 [&_svg]:size-4 [&_svg]:fill-current">{glyph(ICON.play)}</span>
          {item.duration && <span className="absolute right-2 bottom-2 rounded-[5px] bg-background/90 px-1.5 py-px text-[11px] font-medium tabular-nums text-foreground">{item.duration}</span>}
        </span>
      ) : kind === "audio" ? (
        <span className="flex h-[38%] w-[72%] items-center gap-[3px]">
          {Array.from({ length: 24 }, (_, i) => {
            const h = 18 + ((hash(item.id + i) % 82) * (0.55 + 0.45 * Math.sin((i / 23) * Math.PI)));
            return <span key={i} className="flex-1 rounded-full bg-violet-500/55" style={{ height: `${h}%` }} />;
          })}
        </span>
      ) : kind === "doc" || kind === "pdf" || kind === "code" || kind === "sheet" ? (
        <>
          <Paper item={item} />
          {kind === "pdf" && <span className="absolute bottom-[12%] left-[26%] rounded-[3px] bg-red-600 px-1 text-[9px] leading-[13px] font-semibold text-white">PDF</span>}
        </>
      ) : (
        <span className={cn("grid size-12 place-items-center rounded-xl [&_svg]:size-6", KIND_TONE[kind])}>{kindIcon(kind)}</span>
      )}
    </span>
  );
}

/** The kind icon in a tinted tile, for rows and cards. */
export function KindTile({ item, size = "md" }: { item: FmItem; size?: "sm" | "md" }) {
  const box = size === "sm" ? "size-7 rounded-[8px] [&_svg]:size-3.5" : "size-9 rounded-[10px] [&_svg]:size-4";
  if (item.type === "folder") return <span aria-hidden="true" className={cn("grid flex-none place-items-center bg-sky-500/12 text-sky-700 dark:text-sky-300", box)}>{glyph(ICON.folder)}</span>;
  const img = item.kind === "image" ? imageSrc(item) : undefined;
  return (
    <span aria-hidden="true" className={cn("grid flex-none place-items-center overflow-hidden", box, img ? "bg-muted" : KIND_TONE[item.kind ?? "file"])}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {img ? <img src={img} alt="" loading="lazy" draggable={false} className="size-full object-cover" /> : kindIcon(item.kind)}
    </span>
  );
}

/* ── Menu ── */

export type ItemAction = "open" | "download" | "rename" | "share" | "move" | "star" | "trash" | "restore" | "purge";

const menuIcon = (d: string) => glyph(d);

/** What the per-item menu offers: the trash only restores or deletes forever. */
export function itemMenu(item: FmItem, trashed: boolean): MenuSection[] {
  const folder = item.type === "folder";
  if (trashed)
    return [
      { id: "view", items: folder ? [] : [{ id: "open", label: "Preview", icon: menuIcon(ICON.eye) }] },
      { id: "fix", items: [{ id: "restore", label: "Restore", icon: menuIcon(ICON.restore) }] },
      { id: "end", items: [{ id: "purge", label: "Delete forever", icon: menuIcon(ICON.trash), danger: true }] },
    ].filter((s) => s.items.length > 0);
  return [
    {
      id: "view",
      items: [
        { id: "open", label: folder ? "Open" : "Preview", icon: menuIcon(folder ? ICON.folder : ICON.eye) },
        { id: "download", label: folder ? "Download as ZIP" : "Download", icon: menuIcon(ICON.download) },
      ],
    },
    {
      id: "edit",
      items: [
        { id: "rename", label: "Rename", icon: menuIcon(ICON.rename) },
        { id: "share", label: "Share", icon: menuIcon(ICON.share) },
        { id: "move", label: "Move", icon: menuIcon(ICON.move) },
        { id: "star", label: item.starred ? "Remove star" : "Star", icon: menuIcon(ICON.star) },
      ],
    },
    { id: "end", items: [{ id: "trash", label: "Move to trash", icon: menuIcon(ICON.trash), danger: true }] },
  ];
}

export function ItemMenu({ item, trashed, onAction, className }: { item: FmItem; trashed: boolean; onAction: (action: ItemAction, item: FmItem) => void; className?: string }) {
  return (
    <Menu
      aria-label={`Actions for ${item.name}`}
      align="end"
      items={itemMenu(item, trashed)}
      onSelect={(m: MenuItem) => onAction(m.id as ItemAction, item)}
      trigger={<Button variant="ghost" size="sm" aria-label={`Actions for ${item.name}`} icon={glyph(ICON.more, "[stroke-width:2.4]")} className={className} />}
    />
  );
}

/* ── Cards ── */

const CARD = cn(
  "group/card relative rounded-xl border bg-card text-card-foreground",
  "[border-color:color-mix(in_srgb,var(--foreground)_9%,transparent)] shadow-[0_1px_2px_rgb(0_0_0/0.04)]",
  "transition-[background-color,box-shadow,border-color] duration-(--su-dur-fast) ease-(--su-ease-out) hover:[border-color:color-mix(in_srgb,var(--foreground)_16%,transparent)]",
  "dark:[background:color-mix(in_srgb,var(--card)_70%,#000)]",
);
const SELECTED = "[border-color:color-mix(in_srgb,var(--ring)_70%,transparent)]! bg-[color-mix(in_srgb,var(--ring)_7%,var(--card))] dark:[background:color-mix(in_srgb,var(--ring)_10%,var(--card))]";

/** The whole card is one button; the checkbox and the menu sit above it. */
const COVER = cn("absolute inset-0 z-0 rounded-[11px] outline-none", focusRing);

const Star = ({ className }: { className?: string }) => (
  <span aria-hidden="true" className={cn("text-amber-500 [&_svg]:size-3.5 [&_svg]:fill-current", className)}>
    {glyph(ICON.star)}
  </span>
);

export function FolderCard({
  item,
  stats,
  trashed,
  onOpen,
  onAction,
}: {
  item: FmItem;
  stats: { count: number; size: number };
  trashed: boolean;
  onOpen: (item: FmItem) => void;
  onAction: (action: ItemAction, item: FmItem) => void;
}) {
  const shared = item.shared.length > 0 || item.access === "workspace";
  const meta = trashed ? `Deleted ${formatWhen(item.trashedAt!)}` : `${plural(stats.count, "item")} · ${sizeText(stats.size)}`;
  return (
    <li className={CARD}>
      <button type="button" className={COVER} onClick={() => onOpen(item)} aria-label={`${item.name}, folder, ${meta}${item.starred ? ", starred" : ""}${shared ? ", shared" : ""}`} />
      <div className="pointer-events-none relative flex items-center gap-3 py-3 pr-2 pl-3">
        <KindTile item={item} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[13.5px] leading-5 font-medium">
            <span className="truncate">{item.name}</span>
            {item.starred && <Star className="flex-none" />}
          </p>
          <p className="flex items-center gap-1 truncate text-[12px] leading-4 text-muted-foreground tabular-nums">
            {shared && <span className="flex-none [&_svg]:size-3">{glyph(ICON.shared)}</span>}
            <span className="truncate">{meta}</span>
          </p>
        </div>
        <ItemMenu item={item} trashed={trashed} onAction={onAction} className="pointer-events-auto relative z-[1]" />
      </div>
    </li>
  );
}

export function FileTile({
  item,
  selected,
  trashed,
  location,
  onOpen,
  onCheck,
  onAction,
}: {
  item: FmItem;
  selected: boolean;
  trashed: boolean;
  /** Where it lives, shown under the name in search results and flat views. */
  location?: string;
  onOpen: (item: FmItem, mods?: OpenMods) => void;
  onCheck: (item: FmItem, mods: { shift: boolean }) => void;
  onAction: (action: ItemAction, item: FmItem) => void;
}) {
  const meta = trashed ? `Deleted ${formatWhen(item.trashedAt!, true)}` : `${sizeText(item.size ?? 0)} · ${formatWhen(item.modified, true)}`;
  const shift = useRef(false);
  return (
    <li className={cn(CARD, "p-1.5", selected && SELECTED)}>
      <button
        type="button"
        className={COVER}
        onClick={(e) => onOpen(item, { shift: e.shiftKey, toggle: e.metaKey || e.ctrlKey })}
        aria-label={`${item.name}, ${KIND_LABEL[item.kind ?? "file"]}, ${meta}${location ? `, in ${location}` : ""}${item.starred ? ", starred" : ""}`}
      />
      <div className="pointer-events-none relative">
        <FileThumb item={item} className="aspect-[4/3] w-full rounded-lg" />
        <span
          className={cn(
            "pointer-events-auto absolute top-1.5 left-1.5 z-[1] grid size-7 place-items-center rounded-[8px] bg-background/92 shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent),0_1px_2px_rgb(0_0_0/0.08)] transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)",
            selected ? "opacity-100" : "opacity-0 group-hover/card:opacity-100 group-has-[:focus-visible]/card:opacity-100 pointer-coarse:opacity-100",
          )}
          onClickCapture={(e) => (shift.current = e.shiftKey)}
          onKeyDownCapture={(e) => (shift.current = e.shiftKey)}
        >
          <Checkbox size="sm" aria-label={`Select ${item.name}`} checked={selected} onChange={() => onCheck(item, { shift: shift.current })} />
        </span>
        {item.starred && (
          <span className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-[8px] bg-background/92 shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_10%,transparent)]">
            <Star />
          </span>
        )}
      </div>
      <div className="pointer-events-none relative flex items-start gap-2 pt-2 pb-0.5 pl-1.5">
        <span aria-hidden="true" className={cn("mt-0.5 grid size-4 flex-none place-items-center [&_svg]:size-3.5", KIND_TONE[item.kind ?? "file"], "bg-transparent")}>
          {kindIcon(item.kind)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] leading-5 font-medium">{item.name}</p>
          {/* The folder it is in when the view mixes folders; the whole path is in the button's name. */}
          <p className="truncate text-[12px] leading-4 text-muted-foreground tabular-nums">{location ? `In ${location.split(" / ").at(-1)}` : meta}</p>
        </div>
        <ItemMenu item={item} trashed={trashed} onAction={onAction} className="pointer-events-auto relative z-[1] -mt-0.5" />
      </div>
    </li>
  );
}

/* ── Storage ── */

export function StorageMeter({ items, onReviewTrash }: { items: FmItem[]; onReviewTrash: () => void }) {
  const { used, parts, trash } = storageOf(items);
  return (
    <section aria-label="Storage" className="flex flex-col gap-2.5 rounded-lg bg-muted/60 px-3 py-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[13.5px] font-medium">Storage</h2>
        <span className="text-[12px] text-muted-foreground tabular-nums">{Math.round((used / QUOTA) * 100)}% used</span>
      </div>
      <Progress
        aria-label="Storage used"
        max={QUOTA}
        size="sm"
        valueLabel="none"
        segments={CATEGORY_ORDER.map((c) => ({ value: parts[c], color: CATEGORY[c].color, label: CATEGORY[c].label }))}
        format={() => `${sizeText(used)} of ${sizeText(QUOTA)}`}
      />
      <p className="text-[12.5px] text-muted-foreground tabular-nums">
        <span className="text-foreground">{sizeText(used)}</span> of {sizeText(QUOTA)}
      </p>
      <ul className="flex flex-col gap-1 text-[12px]">
        {CATEGORY_ORDER.map((c) => (
          <li key={c} className="flex min-w-0 items-center gap-1.5">
            <span aria-hidden="true" className="size-2 flex-none rounded-full" style={{ background: CATEGORY[c].color }} />
            <span className="truncate text-muted-foreground">{CATEGORY[c].label}</span>
            <span className="ml-auto tabular-nums">{sizeText(parts[c])}</span>
          </li>
        ))}
      </ul>
      {trash > 0 && (
        <button type="button" onClick={onReviewTrash} className={cn("-mx-1 self-start rounded-[6px] px-1 text-left text-[12.5px] font-medium hover:underline", focusRing)}>
          {sizeText(trash)} in the trash
        </button>
      )}
    </section>
  );
}

/** "Shared with Theo Park and Ines Duarte", "Priya Raman shared it with you and Sam Okafor", "Anyone at Halden with the link", "Only you". */
export function accessText(item: FmItem): string {
  const names = item.shared.map((n) => (n === ME ? "you" : n));
  if (item.owner !== ME) return `${item.owner} shared it with ${namesText(names)}`;
  if (item.access === "workspace") return "Anyone at Halden with the link";
  if (names.length) return `Shared with ${namesText(names)}`;
  return "Only you";
}
