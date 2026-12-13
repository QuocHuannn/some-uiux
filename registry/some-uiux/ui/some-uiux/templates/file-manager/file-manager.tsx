"use client";

/**
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan) src/app/(main)/dashboard/file-manager/page.tsx and _components/file-manager-toolbar.tsx @5758ace.
 *
 * FileManagerTemplate: a team drive on the App Shell. My files, Shared, Recent, Starred and Trash in the sidebar,
 * with the storage used by type in its footer; folder cards and a path to walk back up; the files as a grid or a
 * sortable list, search, a type filter, selection with Shift ranges and actions for the selected files; a menu
 * on every item (preview, download, rename, share, move, star, trash); uploads with progress per file, by dialog
 * or by dropping files on the page; a preview that steps through the files with the arrow keys; and the trash with
 * restore, delete forever and Undo.
 *
 * The data is in file-manager-data.tsx: a fictional drive for the Halden workspace. Replace ITEMS with yours.
 */
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type DragEvent, type MouseEvent } from "react";
import { AppShell, type SidebarNode } from "@/components/ui/some-uiux/blocks/app-shell/app-shell";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Breadcrumb } from "@/components/ui/some-uiux/breadcrumb";
import { Button } from "@/components/ui/some-uiux/button";
import { selectRange, toggleId, type SortRule } from "@/components/ui/some-uiux/data-table/table-utils";
import { Empty } from "@/components/ui/some-uiux/empty";
import { fileKind } from "@/components/ui/some-uiux/file-drop";
import { Input } from "@/components/ui/some-uiux/input";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ToastProvider, useToast } from "@/components/ui/some-uiux/toast";
import { UserMenu } from "@/components/ui/some-uiux/user-menu";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { CATEGORY, ICON, ITEMS, ME, NOW, QUOTA, categoryOf, glyph, type Category, type FmItem, type View } from "./file-manager-data";
import { ConfirmDialog, MoveDialog, NameDialog, ShareDialog, UploadDialog, type Upload } from "./file-manager-dialogs";
import { StorageMeter, type ItemAction, type OpenMods } from "./file-manager-parts";
import { PreviewDialog } from "./file-manager-preview";
import { CATEGORY_ORDER, compareBy, descendants, download, folderStats, indexItems, isGone, isInside, itemsOfView, pathOf, plural, sizeText, storageOf, uniqueName } from "./file-manager-utils";
import { FilesGrid, FilesList, FolderSection } from "./file-manager-views";

export interface FileManagerTemplateProps {
  /** "page": the window scrolls and the sidebar and topbar stick. "fill": the page fills its parent and the main column scrolls. Default "page". */
  layout?: "page" | "fill";
  /** For a page shown inside another page: no second main or aside landmark. */
  embedded?: boolean;
  /** Prefixes the shell's landmark names so several previews on one page stay unique. */
  labelPrefix?: string;
  className?: string;
}

const COMPACT = "(max-width: 767.98px)";
const subscribeCompact = (cb: () => void) => {
  const mq = window.matchMedia(COMPACT);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
/** True below 768px, where the App Shell turns its sidebar into a sheet. False on the server. */
const useCompact = () => useSyncExternalStore(subscribeCompact, () => window.matchMedia(COMPACT).matches, () => false);

const VIEWS: { id: View; label: string; icon: string; blurb: string }[] = [
  { id: "my", label: "My files", icon: ICON.my, blurb: "Everything in the Halden drive." },
  { id: "shared", label: "Shared", icon: ICON.shared, blurb: "Files and folders you share, and the ones shared with you." },
  { id: "recent", label: "Recent", icon: ICON.recent, blurb: "Files changed in the last three weeks, newest first." },
  { id: "starred", label: "Starred", icon: ICON.star, blurb: "The files and folders you starred." },
  { id: "trash", label: "Trash", icon: ICON.trash, blurb: "Items here still use storage. Restore them, or delete them forever to free space." },
];

const SORTS: { id: string; label: string; short: string; rule: SortRule }[] = [
  { id: "name-asc", label: "Name, A to Z", short: "A to Z", rule: { id: "name", desc: false } },
  { id: "name-desc", label: "Name, Z to A", short: "Z to A", rule: { id: "name", desc: true } },
  { id: "modified-desc", label: "Modified, newest first", short: "Newest", rule: { id: "modified", desc: true } },
  { id: "modified-asc", label: "Modified, oldest first", short: "Oldest", rule: { id: "modified", desc: false } },
  { id: "size-desc", label: "Size, largest first", short: "Largest", rule: { id: "size", desc: true } },
  { id: "size-asc", label: "Size, smallest first", short: "Smallest", rule: { id: "size", desc: false } },
];
const TRASH_SORTS = [
  { id: "trashed-desc", label: "Deleted, newest first", short: "Last deleted", rule: { id: "trashed", desc: true } },
  { id: "trashed-asc", label: "Deleted, oldest first", short: "First deleted", rule: { id: "trashed", desc: false } },
  ...SORTS,
];
const defaultSort = (v: View): SortRule[] => [v === "recent" ? { id: "modified", desc: true } : v === "trash" ? { id: "trashed", desc: true } : { id: "name", desc: false }];

type DialogKind = "rename" | "share" | "move" | "new-folder" | "upload" | "purge" | "empty-trash";
type UploadRun = Upload & { file: File; target: string | null; startedAt: number; duration: number };

let seq = 0;
const nextId = (prefix: string) => `${prefix}-${++seq}`;

export function FileManagerTemplate(props: FileManagerTemplateProps) {
  return (
    <ToastProvider>
      <FileManager {...props} />
    </ToastProvider>
  );
}

function FileManager({ layout = "page", embedded, labelPrefix, className }: FileManagerTemplateProps) {
  const toast = useToast();
  const compact = useCompact();
  const [items, setItems] = useState(ITEMS);
  const [view, setView] = useState<View>("my");
  const [openId, setFolder] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [types, setTypes] = useState<Category[]>([]);
  const [sort, setSort] = useState<SortRule[]>(defaultSort("my"));
  const [display, setDisplay] = useState<"grid" | "list">("grid");
  const [selected, setSelected] = useState<string[]>([]);
  const anchor = useRef<string | null>(null);
  const [preview, setPreview] = useState<{ id: string; open: boolean } | null>(null);
  const [dialog, setDialog] = useState<{ kind: DialogKind; ids: string[]; key: number } | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [uploads, setUploads] = useState<UploadRun[]>([]);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const searchRef = useRef<HTMLInputElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  const keepHere = (e: MouseEvent) => {
    if ((e.target as Element).closest?.("a[href^='#']")) e.preventDefault();
  };

  /* ── Derived ── */

  const map = useMemo(() => indexItems(items), [items]);
  // The open folder, or the nearest one above it that is not in the trash (it may have just been deleted).
  const openPath = pathOf(openId, map);
  const cut = openPath.findIndex((p) => p.trashedAt !== undefined);
  const folder = cut < 0 ? (openPath.at(-1)?.id ?? null) : (openPath[cut - 1]?.id ?? null);
  const stats = useMemo(() => new Map(items.filter((i) => i.type === "folder").map((f) => [f.id, folderStats(f.id, items)])), [items]);
  const statsOf = (id: string) => stats.get(id) ?? { count: 0, size: 0 };
  const sizeOf = (i: FmItem) => (i.type === "folder" ? statsOf(i.id).size : (i.size ?? 0));
  const trashView = view === "trash";
  const q = query.trim().toLowerCase();
  const searching = q.length > 0;

  const scoped = useMemo(() => {
    if (!searching || view !== "my") return itemsOfView(view, folder, items, map);
    // Search in My files looks through the open folder and everything below it.
    return items.filter((i) => !isGone(i, map) && (folder ? i.id !== folder && isInside(i.id, folder, map) : true));
  }, [searching, view, folder, items, map]);

  const shown = scoped.filter((i) => (!q || i.name.toLowerCase().includes(q)) && (types.length === 0 || (i.type === "file" && types.includes(categoryOf(i.kind)))));
  const compare = compareBy(sort, sizeOf);
  const folders = shown.filter((i) => i.type === "folder").sort(compare);
  const files = shown.filter((i) => i.type === "file").sort(compare);
  const fileIds = files.map((f) => f.id);
  const picked = selected.filter((id) => fileIds.includes(id));
  const pickedItems = picked.map((id) => map.get(id)!);
  const flat = searching || (view !== "my" && view !== "trash");
  const placeOf = (parent: string | null) => ["My files", ...pathOf(parent, map).map((p) => p.name)].join(" / ");
  const locationOf = flat ? (i: FmItem) => placeOf(i.parent) : undefined;
  const path = view === "my" ? pathOf(folder, map) : [];
  const current = VIEWS.find((v) => v.id === view)!;
  const here = path.at(-1);
  const counts = useMemo(
    () => ({
      shared: itemsOfView("shared", null, items, map).length,
      starred: itemsOfView("starred", null, items, map).length,
      trash: itemsOfView("trash", null, items, map).length,
    }),
    [items, map],
  );
  const uploadTarget = view === "my" ? folder : null;
  const uploadTargetName = uploadTarget ? (map.get(uploadTarget)?.name ?? "My files") : "My files";
  /* ── Navigation ── */

  const clearSelection = () => {
    setSelected([]);
    anchor.current = null;
  };
  const go = (v: View, f: string | null = null) => {
    if (v !== view) setSort(defaultSort(v));
    setView(v);
    setFolder(f);
    setQuery("");
    clearSelection();
  };
  const openFolder = (f: FmItem) => {
    if (isGone(f, map))
      return toast({ title: `“${f.name}” is in the trash`, description: "Restore it to open it.", action: { label: "Restore", onClick: () => restore([f.id]) } });
    go("my", f.id);
  };

  /* ── Changes ── */

  const patch = (ids: string[], fn: (i: FmItem) => Partial<FmItem>) => setItems((all) => all.map((i) => (ids.includes(i.id) ? { ...i, ...fn(i) } : i)));
  const nameOf = (ids: string[]) => (ids.length === 1 ? `“${map.get(ids[0]!)?.name}”` : plural(ids.length, "item"));
  /** When the focused item leaves the page (trash, move, delete), keep the keyboard in the content: the first item, else the search field. */
  const keepFocus = () =>
    setTimeout(() => {
      const a = document.activeElement;
      if (a && a !== document.body && a.isConnected) return;
      (pageRef.current?.querySelector<HTMLElement>("[aria-labelledby=fm-folders] li > button, [aria-labelledby=fm-files] li > button, [aria-labelledby=fm-files] td button") ?? searchRef.current)?.focus();
    }, 60);

  const trash = (ids: string[]) => {
    patch(ids, () => ({ trashedAt: NOW }));
    setSelected((s) => s.filter((x) => !ids.includes(x)));
    if (preview && ids.includes(preview.id)) setPreview({ ...preview, open: false });
    toast({ title: `Moved ${nameOf(ids)} to the trash`, action: { label: "Undo", onClick: () => patch(ids, () => ({ trashedAt: undefined })) } });
    keepFocus();
  };

  const restore = (ids: string[]) => {
    setItems((all) => {
      const m = indexItems(all);
      return all.map((i) => (ids.includes(i.id) ? { ...i, trashedAt: undefined, parent: i.parent && m.get(i.parent) && !isGone(m.get(i.parent)!, m) ? i.parent : null } : i));
    });
    setSelected((s) => s.filter((x) => !ids.includes(x)));
    const one = ids.length === 1 ? map.get(ids[0]!) : undefined;
    const back = one?.parent && map.get(one.parent) && !isGone(map.get(one.parent)!, map) ? one.parent : null;
    toast({
      title: `Restored ${nameOf(ids)}`,
      description: one ? `It is back in ${back ? map.get(back)!.name : "My files"}.` : undefined,
      tone: "success",
      action: one ? { label: "Show", onClick: () => go("my", one.type === "folder" ? one.id : back) } : undefined,
    });
    keepFocus();
  };

  const purge = (ids: string[]) => {
    const gone = new Set(ids.flatMap((id) => [id, ...descendants(id, items).map((d) => d.id)]));
    for (const id of gone) {
      const src = map.get(id)?.src;
      if (src?.startsWith("blob:")) URL.revokeObjectURL(src);
    }
    const freed = [...gone].reduce((s, id) => s + (map.get(id)?.size ?? 0), 0);
    setItems((all) => all.filter((i) => !gone.has(i.id)));
    setSelected((s) => s.filter((x) => !gone.has(x)));
    toast({ title: `Deleted ${nameOf(ids)} forever`, description: `${sizeText(freed)} freed.` });
    keepFocus();
  };

  const star = (ids: string[]) => {
    const on = !ids.every((id) => map.get(id)?.starred);
    patch(ids, () => ({ starred: on }));
    toast({ title: on ? `Starred ${nameOf(ids)}` : `Removed the star from ${nameOf(ids)}`, action: { label: "Undo", onClick: () => patch(ids, () => ({ starred: !on })) } });
  };

  const move = (ids: string[], dest: string | null) => {
    const before = new Map(ids.map((id) => [id, { parent: map.get(id)!.parent, name: map.get(id)!.name }]));
    setItems((all) => {
      const next = [...all];
      for (const id of ids) {
        const at = next.findIndex((i) => i.id === id);
        const siblings = next.filter((i) => i.parent === dest && i.id !== id && i.trashedAt === undefined);
        next[at] = { ...next[at]!, parent: dest, name: uniqueName(next[at]!.name, siblings) };
      }
      return next;
    });
    setSelected((s) => s.filter((x) => !ids.includes(x)));
    setDialogOpen(false);
    toast({
      title: `Moved ${nameOf(ids)} to ${dest ? map.get(dest)!.name : "My files"}`,
      action: { label: "Undo", onClick: () => setItems((all) => all.map((i) => (before.has(i.id) ? { ...i, ...before.get(i.id)! } : i))) },
    });
    keepFocus();
  };

  const save = async (targets: FmItem[]) => {
    if (!targets.length) return;
    const many = targets.length > 1 || targets[0]!.type === "folder";
    try {
      const zip = targets.length === 1 ? `${targets[0]!.name}.zip` : `Halden files (${targets.length}).zip`;
      const n = await download(targets, items, zip);
      toast({ title: many ? `Downloaded ${plural(n, "file")} as a ZIP` : `Downloaded “${targets[0]!.name}”`, tone: "success" });
    } catch {
      toast({ title: "The download did not start", description: "Check your connection and try again.", tone: "danger" });
    }
  };

  const openDialog = (kind: DialogKind, ids: string[] = []) => {
    setDialog((d) => ({ kind, ids, key: (d?.key ?? 0) + 1 }));
    setDialogOpen(true);
  };

  const act = (action: ItemAction, item: FmItem) => {
    if (action === "open") return item.type === "folder" ? openFolder(item) : setPreview({ id: item.id, open: true });
    if (action === "download") return void save([item]);
    if (action === "star") return star([item.id]);
    if (action === "trash") return trash([item.id]);
    if (action === "restore") return restore([item.id]);
    openDialog(action === "purge" ? "purge" : action, [item.id]);
  };

  /* ── Selection ── */

  const check = (item: FmItem, { shift }: { shift: boolean }) => {
    setSelected((s) => (shift && anchor.current ? selectRange(s, fileIds, anchor.current, item.id) : toggleId(s, item.id)));
    anchor.current = item.id;
  };
  const openFile = (item: FmItem, mods?: OpenMods) => {
    if (mods?.shift || mods?.toggle) return check(item, { shift: mods.shift });
    setPreview({ id: item.id, open: true });
  };

  /* ── Uploads ── */

  const uploadsRef = useRef(uploads);
  useEffect(() => {
    uploadsRef.current = uploads;
  }, [uploads]);
  const textOf = useRef(new Map<string, string>());

  const used = storageOf(items).used;
  const room = (extra: number, except?: string) => used + uploads.filter((u) => u.status === "uploading" && u.id !== except).reduce((s, u) => s + u.size, 0) + extra <= QUOTA;
  const full = "Not enough space left. Delete files in the trash to free some.";

  const startUploads = (list: File[]) => {
    let pending = uploads.filter((u) => u.status === "uploading").reduce((s, u) => s + u.size, 0);
    const now = performance.now();
    const runs: UploadRun[] = list.map((file) => {
      const id = nextId("up");
      const fits = used + pending + file.size <= QUOTA;
      if (fits) pending += file.size;
      if (fits && file.size < 512 * 1024 && /^(text\/|application\/json)/.test(file.type || "text/plain") && ["doc", "code", "sheet"].includes(fileKind(file.name))) {
        file.text().then((t) => textOf.current.set(id, t.slice(0, 6000)), () => {});
      }
      return { id, name: file.name, size: file.size, file, target: uploadTarget, startedAt: now, duration: 900 + Math.min(2600, file.size / 4000), progress: 0, status: fits ? "uploading" : "failed", error: fits ? undefined : full };
    });
    setUploads((u) => [...u, ...runs]);
  };

  const uploadShown = useRef(false);
  const toastRef = useRef(toast);
  useEffect(() => {
    uploadShown.current = dialogOpen && dialog?.kind === "upload";
    toastRef.current = toast;
  });
  const running = uploads.some((u) => u.status === "uploading");
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      const now = performance.now();
      const finished: UploadRun[] = [];
      const next = uploadsRef.current.map((u) => {
        if (u.status !== "uploading") return u;
        const progress = Math.min(100, ((now - u.startedAt) / u.duration) * 100);
        if (progress < 100) return { ...u, progress };
        const done = { ...u, progress: 100, status: "done" as const };
        finished.push(done);
        return done;
      });
      uploadsRef.current = next;
      setUploads(next);
      if (!finished.length) return;
      const fresh: FmItem[] = finished.map((u) => ({ id: u.id, name: u.name, type: "file", kind: fileKind(u.name), parent: u.target, size: u.size, modified: NOW, owner: ME, shared: [], src: URL.createObjectURL(u.file), content: textOf.current.get(u.id) }));
      setItems((all) => {
        const added = [...all];
        for (const f of fresh) added.push({ ...f, name: uniqueName(f.name, added.filter((i) => i.parent === f.parent && i.trashedAt === undefined)) });
        return added;
      });
      // With the dialog hidden, say when the last file is in.
      if (!uploadShown.current && !next.some((u) => u.status === "uploading")) {
        const n = next.filter((u) => u.status === "done").length;
        toastRef.current({ title: `Uploaded ${plural(n, "file")}`, tone: "success" });
      }
    }, 100);
    return () => clearInterval(t);
  }, [running]);

  // Blob URLs of uploads live as long as the page.
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  useEffect(() => () => itemsRef.current.forEach((i) => i.src?.startsWith("blob:") && URL.revokeObjectURL(i.src)), []);

  const openUpload = () => {
    // A fresh dialog when nothing is still on its way.
    if (!uploads.some((u) => u.status === "uploading")) setUploads([]);
    openDialog("upload");
  };

  /* ── Drop files on the page ── */

  const hasFiles = (e: DragEvent) => [...e.dataTransfer.types].includes("Files");
  const dropProps = !(view === "my" || view === "recent")
    ? {}
    : {
        onDragEnter: (e: DragEvent) => {
          if (!hasFiles(e)) return;
          e.preventDefault();
          dragDepth.current++;
          setDragging(true);
        },
        onDragOver: (e: DragEvent) => {
          if (!hasFiles(e)) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
        },
        onDragLeave: () => {
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setDragging(false);
        },
        onDrop: (e: DragEvent) => {
          if (!hasFiles(e)) return;
          e.preventDefault();
          dragDepth.current = 0;
          setDragging(false);
          if (!uploads.some((u) => u.status === "uploading")) setUploads([]);
          startUploads([...e.dataTransfer.files]);
          openDialog("upload");
        },
      };

  /* ── Preview ── */

  const previewIndex = preview ? fileIds.indexOf(preview.id) : -1;
  const previewItem = preview ? map.get(preview.id) : undefined;
  const step = (dir: -1 | 1) => {
    if (fileIds.length < 2) return;
    setPreview((p) => (p ? { ...p, id: fileIds[(fileIds.indexOf(p.id) + dir + fileIds.length) % fileIds.length]! } : p));
  };

  /* ── Pieces ── */

  const dialogItems = (dialog?.ids ?? []).map((id) => map.get(id)).filter((i): i is FmItem => !!i);
  const one = dialogItems[0];
  const siblingsOf = (parent: string | null) => items.filter((i) => i.parent === parent && i.trashedAt === undefined);

  const bulk = trashView ? (
    <>
      <Button size="sm" variant="secondary" icon={glyph(ICON.restore)} onClick={() => restore(picked)}>
        Restore
      </Button>
      <Button size="sm" variant="secondary" icon={glyph(ICON.trash)} className="text-red-700 dark:text-red-300" onClick={() => openDialog("purge", picked)}>
        Delete forever
      </Button>
    </>
  ) : (
    <>
      <Button size="sm" variant="secondary" icon={glyph(ICON.download)} onClick={() => void save(pickedItems)}>
        Download
      </Button>
      <Button size="sm" variant="secondary" icon={glyph(ICON.move)} onClick={() => openDialog("move", picked)}>
        Move
      </Button>
      <Button size="sm" variant="secondary" icon={glyph(ICON.star)} onClick={() => star(picked)}>
        {pickedItems.length > 0 && pickedItems.every((i) => i.starred) ? "Unstar" : "Star"}
      </Button>
      <Button size="sm" variant="secondary" icon={glyph(ICON.trash)} className="text-red-700 dark:text-red-300" onClick={() => trash(picked)}>
        Delete
      </Button>
    </>
  );

  const sorts = trashView ? TRASH_SORTS : SORTS;
  const sortEntry = sorts.find((s) => s.rule.id === sort[0]?.id && s.rule.desc === sort[0]?.desc);
  const sortId = sortEntry?.id;
  // A header of the list can sort by a column the menu does not offer (Owner).
  const sortShort = sortEntry?.short ?? `${sort[0]?.id === "owner" ? "Owner" : "Name"}${sort[0]?.desc ? ", Z to A" : ", A to Z"}`;
  const sortItems: MenuItem[] = sorts.map((s) => ({ id: s.id, label: s.label, kind: "radio", checked: s.id === sortId }));
  const typeItems: MenuItem[] = CATEGORY_ORDER.map((c) => ({ id: c, label: CATEGORY[c].label, kind: "checkbox", checked: types.includes(c), keepOpen: true }));

  const nav: SidebarNode[] = VIEWS.map((v) => ({
    id: v.id,
    label: v.label,
    href: `#/${v.id}`,
    icon: glyph(v.icon),
    count: v.id === "shared" ? counts.shared : v.id === "starred" ? counts.starred : v.id === "trash" ? counts.trash || undefined : undefined,
  }));

  const filtering = searching || types.length > 0;
  const nothing = folders.length === 0 && files.length === 0;
  const total = scoped.length;

  const summary = filtering
    ? `${plural(folders.length + files.length, "result")}${searching ? ` for “${query.trim()}”` : ""}${types.length ? ` in ${types.map((t) => CATEGORY[t].label.toLowerCase()).join(", ")}` : ""}`
    : view === "my" && here
      ? `${plural(statsOf(here.id).count, "item")} · ${sizeText(statsOf(here.id).size)}`
      : `${plural(total, "item")}`;

  const empty = filtering ? (
    <Empty
      role="status"
      bordered
      icon={glyph(ICON.search)}
      title={searching ? `Nothing matches “${query.trim()}”` : "No files of that type here"}
      description={searching ? (view === "my" ? `Searched ${here ? `“${here.name}” and the folders in it` : "every folder in My files"}. Check the spelling or try fewer words.` : "Check the spelling or try fewer words.") : "Choose another type, or clear the filter."}
      actions={
        <Button
          variant="secondary"
          onClick={() => {
            setQuery("");
            setTypes([]);
          }}
        >
          Clear {searching && types.length ? "search and filter" : searching ? "search" : "filter"}
        </Button>
      }
    />
  ) : view === "my" ? (
    <Empty
      bordered
      icon={glyph(ICON.folder)}
      title={here ? "This folder is empty" : "Nothing in My files yet"}
      description="Upload files or drop them anywhere on this page. Folders you create show up here too."
      actions={
        <>
          <Button icon={glyph(ICON.upload)} onClick={openUpload}>
            Upload
          </Button>
          <Button variant="secondary" icon={glyph(ICON.newFolder)} onClick={() => openDialog("new-folder")}>
            New folder
          </Button>
        </>
      }
    />
  ) : view === "trash" ? (
    <Empty bordered icon={glyph(ICON.trash)} title="The trash is empty" description="Deleted files and folders wait here, so you can restore them, until you delete them forever." />
  ) : view === "starred" ? (
    <Empty bordered icon={glyph(ICON.star)} title="Nothing starred yet" description="Star the files and folders you open often, from their menu, to find them here." />
  ) : view === "shared" ? (
    <Empty bordered icon={glyph(ICON.shared)} title="Nothing shared yet" description="Share a file or folder from its menu, and it shows up here with what others share with you." />
  ) : (
    <Empty bordered icon={glyph(ICON.recent)} title="No recent files" description="Files you or your team change show up here for three weeks." />
  );

  return (
    <div onClickCapture={keepHere} className={cn(layout === "fill" && "h-full min-h-0", className)}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        sidebarWidth={232}
        workspaces={[{ id: "halden", name: "Halden", description: "Business · 24 members" }]}
        workspace="halden"
        nav={nav}
        active={view}
        onSelect={(n) => go(n.id as View)}
        onHome={() => go("my")}
        sidebarFooter={<StorageMeter items={items} onReviewTrash={() => go("trash")} />}
        breadcrumb={[{ label: "Halden", href: "#/my", onClick: () => go("my") }, { label: current.label }]}
        search={{ onOpen: () => searchRef.current?.focus(), label: "Search files" }}
        user={
          <UserMenu
            user={{ name: ME, email: "mara@halden.example" }}
            items={[
              { id: "shared", label: "Shared with me" },
              { id: "starred", label: "Starred" },
            ]}
            onSelect={(i) => go(i.id as View)}
            onSignOut={() => toast({ title: "Sign out is off in this preview" })}
            sheet="never"
          />
        }
      >
        <div ref={pageRef} className="relative flex w-full min-w-0 flex-col gap-6 px-4 pt-6 pb-10 sm:px-5" {...dropProps}>
          {path.length > 0 && (
            <Breadcrumb
              aria-label="Folder path"
              size="sm"
              className="-mb-3.5 -ml-1"
              items={[{ label: "My files", href: "#/my", onClick: () => go("my") }, ...path.map((p, i) => ({ label: p.name, href: i < path.length - 1 ? `#/my/${p.id}` : undefined, onClick: () => go("my", p.id) }))]}
            />
          )}
          <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 sm:flex-nowrap">
            <div className="flex min-w-0 flex-col gap-1.5 sm:flex-1">
              <h1 className="truncate text-[19px] leading-6 font-semibold tracking-[-0.01em]">{here?.name ?? current.label}</h1>
              <p className="text-[14px] leading-[22px] text-muted-foreground">{view === "my" && here ? summary : current.blurb}</p>
            </div>
            {/* Folders and uploads are made where they show up: in My files (uploads also in Recent). */}
            {(trashView || view === "my" || view === "recent") && (
              <div className="flex shrink-0 items-center gap-2">
                {trashView ? (
                  <Button variant="secondary" icon={glyph(ICON.trash)} disabled={counts.trash === 0} onClick={() => openDialog("empty-trash")}>
                    Empty trash
                  </Button>
                ) : (
                  <>
                    {view === "my" && (
                      <Button variant="secondary" icon={glyph(ICON.newFolder)} onClick={() => openDialog("new-folder")} aria-label={compact ? "New folder" : undefined}>
                        {!compact && "New folder"}
                      </Button>
                    )}
                    <Button icon={glyph(ICON.upload)} onClick={openUpload}>
                      Upload
                    </Button>
                  </>
                )}
              </div>
            )}
          </header>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-full min-w-0 sm:w-auto sm:max-w-sm sm:flex-[1_1_10rem]">
              <Input
                ref={searchRef}
                type="search"
                aria-label={view === "my" ? "Search My files" : `Search ${current.label}`}
                placeholder={view === "my" ? (here ? `Search in ${here.name}` : "Search My files") : `Search ${current.label.toLowerCase()}`}
                icon={glyph(ICON.search)}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && query) {
                    e.preventDefault();
                    setQuery("");
                  }
                }}
              />
            </div>
            {/* Basis auto, so the controls move to their own line rather than overflow when the search leaves too little room. */}
            <div className="flex flex-[1_0_auto] items-center gap-2 sm:justify-end">
              <Menu
                aria-label="Filter by type"
                align="end"
                items={types.length ? [{ id: "types", items: typeItems }, { id: "reset", items: [{ id: "clear", label: "Clear filter" }] }] : typeItems}
                onSelect={(m) => (m.id === "clear" ? setTypes([]) : setTypes((t) => (t.includes(m.id as Category) ? t.filter((x) => x !== m.id) : [...t, m.id as Category])))}
                trigger={
                  <button type="button" className={cn("flex h-8 items-center gap-1.5 rounded-[9px] border border-dashed px-3 text-[13px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:text-foreground pointer-coarse:h-10", focusRing)}>
                    {glyph(ICON.filter, "size-3.5")}
                    Type
                    {types.length > 0 && (
                      <Badge size="sm" tone="info">
                        {types.length === 1 ? CATEGORY[types[0]!].label : `${types.length} types`}
                      </Badge>
                    )}
                  </button>
                }
              />
              <Menu
                aria-label="Sort"
                align="end"
                items={sortItems}
                onSelect={(m) => setSort([sorts.find((s) => s.id === m.id)!.rule])}
                trigger={
                  <Button variant="secondary" icon={glyph(ICON.sort)} aria-label={`Sort: ${sortShort}${sortEntry ? ` (${sortEntry.label})` : ""}`}>
                    {sortShort}
                  </Button>
                }
              />
              <SegmentedControl
                className="ml-auto sm:ml-0"
                aria-label="Show files as"
                value={display}
                onValueChange={(v) => setDisplay(v as "grid" | "list")}
                options={[
                  { value: "grid", icon: glyph(ICON.grid), label: <span className="sr-only">Grid</span> },
                  { value: "list", icon: glyph(ICON.list), label: <span className="sr-only">List</span> },
                ]}
              />
            </div>
          </div>

          <p role="status" aria-live="polite" className={cn("-mt-3 flex min-h-5 items-center gap-2 text-[12.5px] text-muted-foreground", !filtering && "sr-only")}>
            {summary}
            {filtering && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setTypes([]);
                }}
                className="rounded-[5px] px-0.5 font-medium text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Clear
              </button>
            )}
          </p>

          {nothing ? (
            empty
          ) : (
            <>
              {folders.length > 0 && <FolderSection folders={folders} statsOf={statsOf} trashed={trashView} onOpen={openFolder} onAction={act} />}
              {files.length > 0 &&
                (display === "grid" ? (
                  <FilesGrid files={files} selected={selected} trashed={trashView} locationOf={locationOf} onOpen={openFile} onCheck={check} onSelectedChange={setSelected} onAction={act} bulk={bulk} />
                ) : (
                  <FilesList
                    files={files}
                    selected={selected}
                    trashed={trashView}
                    locationOf={locationOf}
                    compact={compact}
                    sort={sort}
                    onSortChange={(s) => setSort(s.length ? s : defaultSort(view))}
                    onOpen={openFile}
                    onCheck={check}
                    onSelectedChange={setSelected}
                    onAction={act}
                    bulk={bulk}
                  />
                ))}
            </>
          )}

          {dragging && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-2 z-20 rounded-2xl border-2 border-dashed border-[color-mix(in_srgb,var(--ring)_80%,transparent)] bg-[color-mix(in_srgb,var(--background)_82%,transparent)]">
              <div className="sticky top-1/3 flex flex-col items-center gap-2 py-16 text-center">
                <span className="grid size-10 place-items-center rounded-xl bg-card text-foreground shadow-sm [&_svg]:size-5">{glyph(ICON.upload)}</span>
                <p className="text-[14px] font-medium">Drop to upload to {uploadTargetName}</p>
              </div>
            </div>
          )}
        </div>
      </AppShell>

      <PreviewDialog
        item={previewItem}
        open={!!preview?.open && !!previewItem}
        index={Math.max(0, previewIndex)}
        count={fileIds.length}
        location={previewItem ? placeOf(previewItem.parent) : ""}
        trashed={!!previewItem && isGone(previewItem, map)}
        onStep={step}
        onDownload={(i) => void save([i])}
        onShare={(i) => {
          setPreview((p) => (p ? { ...p, open: false } : p));
          openDialog("share", [i.id]);
        }}
        onOpenChange={(o) => setPreview((p) => (p ? { ...p, open: o } : p))}
      />

      {dialog && (dialog.kind === "rename" || dialog.kind === "new-folder") && (
        <NameDialog
          key={dialog.key}
          open={dialogOpen}
          title={dialog.kind === "rename" ? `Rename ${one?.type === "folder" ? "folder" : "file"}` : "New folder"}
          description={dialog.kind === "new-folder" ? `In ${uploadTargetName}.` : undefined}
          initial={dialog.kind === "rename" ? (one?.name ?? "") : "Untitled folder"}
          siblings={siblingsOf(dialog.kind === "rename" ? (one?.parent ?? null) : uploadTarget)}
          selfId={dialog.kind === "rename" ? one?.id : undefined}
          submitLabel={dialog.kind === "rename" ? "Rename" : "Create"}
          onOpenChange={setDialogOpen}
          onSubmit={(name) => {
            setDialogOpen(false);
            if (dialog.kind === "rename" && one) {
              const old = one.name;
              patch([one.id], () => ({ name }));
              toast({ title: `Renamed to “${name}”`, action: { label: "Undo", onClick: () => patch([one.id], () => ({ name: old })) } });
              return;
            }
            const id = nextId("folder");
            setItems((all) => [...all, { id, name, type: "folder", parent: uploadTarget, modified: NOW, owner: ME, shared: [] }]);
            toast({ title: `Created “${name}”`, tone: "success", action: { label: "Open", onClick: () => go("my", id) } });
          }}
        />
      )}
      <ShareDialog
        key={`share-${dialog?.key}`}
        open={dialogOpen && dialog?.kind === "share" && !!one}
        item={dialog?.kind === "share" ? one : undefined}
        onOpenChange={setDialogOpen}
        onChange={(p) => one && patch([one.id], () => p)}
        onCopied={() => toast({ title: "Link copied", description: "Anyone with access can open it." })}
      />
      {dialog?.kind === "move" && dialogItems.length > 0 && <MoveDialog key={dialog.key} open={dialogOpen} targets={dialogItems} items={items} onMove={(dest) => move(dialog.ids, dest)} onOpenChange={setDialogOpen} />}
      <UploadDialog
        open={dialogOpen && dialog?.kind === "upload"}
        target={uploadTargetName}
        uploads={uploads}
        onFiles={startUploads}
        onCancel={(id) => setUploads((u) => u.filter((x) => x.id !== id))}
        onRetry={(id) => setUploads((list) => list.map((u) => (u.id !== id ? u : room(u.size, u.id) ? { ...u, status: "uploading", error: undefined, progress: 0, startedAt: performance.now() } : { ...u, error: full })))}
        onDismiss={(id) => setUploads((u) => u.filter((x) => x.id !== id))}
        onOpenChange={setDialogOpen}
      />
      <ConfirmDialog
        open={dialogOpen && (dialog?.kind === "purge" || dialog?.kind === "empty-trash")}
        title={dialog?.kind === "empty-trash" ? "Empty the trash?" : `Delete ${nameOf(dialog?.ids ?? [])} forever?`}
        description={
          dialog?.kind === "empty-trash"
            ? `${plural(counts.trash, "item")} and everything in them will be deleted. This frees ${sizeText(storageOf(items).trash)} and cannot be undone.`
            : "It will be gone for good and its space freed. This cannot be undone."
        }
        confirmLabel={dialog?.kind === "empty-trash" ? "Empty trash" : "Delete forever"}
        onConfirm={() => {
          setDialogOpen(false);
          purge(dialog?.kind === "empty-trash" ? itemsOfView("trash", null, items, map).map((i) => i.id) : (dialog?.ids ?? []));
        }}
        onOpenChange={setDialogOpen}
      />
    </div>
  );
}
