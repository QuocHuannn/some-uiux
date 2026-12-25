"use client";
/** @registry name="template-product-catalog" type="block" title="Product Catalog" description="A shop's products on the App Shell: collections and sales channels scope the catalog, status filters with counts, search, sort and a picture grid or a list you reorder by dragging; select products for bulk status changes with Undo, and a details panel edits name, status, prices, shelf stock and channels. Each product also opens as a full page with tabs for the overview, stock by place and fourteen days of sales, a panel per variant for price, cost and stock, and a draft you save or discard." */

/**
 * ProductCatalogTemplate: the products area of a store admin. The products screen filters and sorts in one pass and
 * edits straight into the list (changes there apply at once, with Undo for bulk moves). "Edit the whole product" opens
 * the product page, which works on a draft: every edit is kept per product until you Save (⌘ or Ctrl + S) or Discard,
 * even when you go back to the list.
 *
 * Panes: from 1280px a details panel sits beside the products (and the variant panel beside the product page); below
 * that both open as sheets. The grid shows two to four columns by the width of its pane.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { AppShell } from "../../app-shell/app-shell";
import type { SidebarNode } from "../../sidebar/sidebar-utils";
import { Badge } from "../../../badge";
import { Button } from "../../../button";
import { Menu } from "../../../menu";
import { SegmentedControl } from "../../../segmented-control";
import { Sheet } from "../../../sheet";
import { ToastProvider, useToast } from "../../../toast";
import { TickNumber } from "@/lib/some-uiux/motion";
import { cn, dateText, focusRing } from "@/lib/some-uiux/utils";
import { ProductPicture } from "./product-catalog-art";
import {
  SAMPLE_CHANNELS,
  SAMPLE_COLLECTIONS,
  SAMPLE_LOCATIONS,
  SAMPLE_PRODUCTS,
  SAMPLE_SHOP,
  formatPrice,
  levelOf,
  priceRange,
  stockOf,
  type CatalogPlace,
  type CatalogProduct,
  type CatalogVariant,
  type ProductStatus,
} from "./product-catalog-data";
import { GLYPH, OverviewTab, QuickPanel, STATUS_LABEL, STATUS_TONE, SalesChart, StockLabel, StockTab, VariantPanel, glyph } from "./product-catalog-parts";

export * from "./product-catalog-data";
export { ProductPicture } from "./product-catalog-art";

export interface ProductCatalogTemplateProps {
  products?: CatalogProduct[];
  /** Places stock is kept; the first is the one the details panel steps. */
  locations?: CatalogPlace[];
  channels?: CatalogPlace[];
  collections?: CatalogPlace[];
  shop?: string;
  /** Opens this product's page first. */
  defaultProduct?: string;
  defaultLayout?: "grid" | "list";
  /** The last day of the sales chart (ISO). Default: the sample's day. */
  today?: string;
  /** Called with every product after each change. */
  onProductsChange?: (products: CatalogProduct[]) => void;
  /** Called with the product when its page is saved. */
  onSave?: (product: CatalogProduct) => void;
  layout?: "page" | "fill";
  embedded?: boolean;
  labelPrefix?: string;
  className?: string;
}

type Mode = "wide" | "narrow";
const WIDE = "(min-width: 1280px)";
const subscribe = (cb: () => void) => {
  const m = matchMedia(WIDE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const readMode = (): Mode => (matchMedia(WIDE).matches ? "wide" : "narrow");

type Scope = "all" | `coll:${string}` | `chan:${string}`;
type Sort = "manual" | "price-up" | "price-down" | "stock" | "name";
const SORTS: { id: Sort; label: string }[] = [
  { id: "manual", label: "Shop order (drag to change)" },
  { id: "name", label: "Name" },
  { id: "price-up", label: "Price, lowest first" },
  { id: "price-down", label: "Price, highest first" },
  { id: "stock", label: "Stock, lowest first" },
];
const minPrice = (p: CatalogProduct) => Math.min(...p.variants.map((x) => x.price));

let made = 0;
const newId = (p: string) => `${p}-new-${++made}`;

export function ProductCatalogTemplate(props: ProductCatalogTemplateProps) {
  return (
    <ToastProvider>
      <ProductCatalog {...props} />
    </ToastProvider>
  );
}

function ProductCatalog({
  products: initial = SAMPLE_PRODUCTS,
  locations = SAMPLE_LOCATIONS,
  channels = SAMPLE_CHANNELS,
  collections = SAMPLE_COLLECTIONS,
  shop = SAMPLE_SHOP,
  defaultProduct,
  defaultLayout = "grid",
  today = "2026-12-17",
  onProductsChange,
  onSave,
  layout = "fill",
  embedded,
  labelPrefix,
  className,
}: ProductCatalogTemplateProps) {
  const toast = useToast();
  const uid = useId();
  const mode = useSyncExternalStore(subscribe, readMode, () => "wide" as Mode);
  const [products, setProducts] = useState(initial);
  const prodRef = useRef(products);
  const [scope, setScope] = useState<Scope>("all");
  const [status, setStatus] = useState<"all" | ProductStatus>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("manual");
  const [view, setView] = useState<"grid" | "list">(defaultLayout);
  const [selected, setSelected] = useState<string | null>(initial[0]?.id ?? null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [sheet, setSheet] = useState(false);
  const [page, setPage] = useState<string | null>(defaultProduct ?? null);
  const [drafts, setDrafts] = useState<Record<string, CatalogProduct>>({});
  const [tab, setTab] = useState<"overview" | "stock" | "sales">("overview");
  const [variant, setVariant] = useState<string | null>(null);
  const [variantSheet, setVariantSheet] = useState(false);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved">("idle");
  const [announce, setAnnounce] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);

  const gridRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const pageTitleRef = useRef<HTMLHeadingElement>(null);
  const variantHeadingRef = useRef<HTMLHeadingElement>(null);
  const emptyRef = useRef<HTMLParagraphElement>(null);
  const focusAfter = useRef<{ item?: string; name?: boolean; pageTitle?: boolean; variant?: string; empty?: boolean; search?: boolean } | null>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const dragEnd = useRef<(() => void) | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    const t = timers.current;
    return () => {
      t.forEach(clearTimeout);
      dragEnd.current?.();
    };
  }, []);
  useEffect(() => {
    prodRef.current = products;
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    onProductsChange?.(products);
  }, [products, onProductsChange]);
  useEffect(() => {
    const f = focusAfter.current;
    if (!f) return;
    focusAfter.current = null;
    if (f.item) gridRef.current?.querySelector<HTMLElement>(`[data-item="${CSS.escape(f.item)}"]`)?.focus();
    else if (f.name) nameRef.current?.focus();
    else if (f.pageTitle) pageTitleRef.current?.focus();
    else if (f.variant) document.querySelector<HTMLElement>(`[data-variant="${CSS.escape(f.variant)}"]`)?.focus();
    else if (f.empty) emptyRef.current?.focus();
    else if (f.search) searchRef.current?.focus();
  });

  const say = (t: string) => setAnnounce((a) => (a === t ? `${t}\u00a0` : t));
  const later = (fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  };

  /* ── Derived ── */
  const inScope = useCallback((p: CatalogProduct, s: Scope) => (s === "all" ? true : s.startsWith("coll:") ? p.collection === s.slice(5) : p.channels.includes(s.slice(5))), []);
  const scoped = products.filter((p) => inScope(p, scope));
  const statusCount = (s: "all" | ProductStatus) => scoped.filter((p) => s === "all" || p.status === s).length;
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => inScope(p, scope) && (status === "all" || p.status === status) && (!q || [p.name, ...p.tags, ...p.variants.map((x) => `${x.name} ${x.sku}`)].some((s) => s.toLowerCase().includes(q))));
    if (sort === "manual") return list;
    return [...list].sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : sort === "price-up" ? minPrice(a) - minPrice(b) : sort === "price-down" ? minPrice(b) - minPrice(a) : stockOf(a) - stockOf(b)));
  }, [products, scope, status, query, sort, inScope]);
  const current = products.find((p) => p.id === selected);
  const pageSaved = products.find((p) => p.id === page);
  const pageDraft = page ? (drafts[page] ?? pageSaved) : undefined;
  const dirty = !!(page && drafts[page]);
  const units = products.filter((p) => p.status !== "archived").reduce((s, p) => s + stockOf(p), 0);
  const value = products.filter((p) => p.status !== "archived").reduce((s, p) => s + p.variants.reduce((a, x) => a + x.cost * Object.values(x.stock).reduce((m, n) => m + n, 0), 0), 0);
  const days = useMemo(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
    const end = Date.parse(`${today}T00:00:00Z`);
    return Array.from({ length: 14 }, (_, i) => dateText(fmt, new Date(end - (13 - i) * 86400000)));
  }, [today]);

  /* ── Changes on the products screen ── */
  const patch = (id: string, change: Partial<CatalogProduct>) => setProducts((all) => all.map((p) => (p.id === id ? { ...p, ...change } : p)));
  const bulk = (s: ProductStatus) => {
    const ids = [...checked];
    if (!ids.length) return;
    const before = prodRef.current;
    setProducts((all) => all.map((p) => (ids.includes(p.id) ? { ...p, status: s } : p)));
    setChecked(new Set());
    const title = `${ids.length} product${ids.length === 1 ? "" : "s"} set to ${STATUS_LABEL[s].toLowerCase()}`;
    say(title);
    // The toolbar goes with the selection: focus moves to the first of the changed products, or the empty message.
    const stay = visible.filter((p) => status === "all" || status === s || !ids.includes(p.id));
    focusAfter.current = stay.find((p) => ids.includes(p.id)) ? { item: ids.find((id) => stay.some((p) => p.id === id)) } : stay[0] ? { item: stay[0].id } : { empty: true };
    toast({
      title,
      action: {
        label: "Undo",
        onClick: () => {
          setProducts((all) => all.map((p) => ({ ...p, status: before.find((b) => b.id === p.id)?.status ?? p.status })));
          say("Undone.");
        },
      },
    });
  };
  const addProduct = () => {
    const p: CatalogProduct = { id: newId("p"), name: "New product", art: "cards", tint: "#71717a", collection: scope.startsWith("coll:") ? scope.slice(5) : (collections[0]?.id ?? ""), status: "draft", description: "", tags: [], variants: [{ id: newId("v"), name: "Default", price: 0, cost: 0, sku: "", stock: Object.fromEntries(locations.map((l) => [l.id, 0])) }], channels: [], daily: Array(14).fill(0), lowAt: 5 };
    setProducts((all) => [p, ...all]);
    setStatus((s) => (s === "all" || s === "draft" ? s : "all"));
    setQuery("");
    setSelected(p.id);
    if (mode === "narrow") setSheet(true);
    focusAfter.current = { name: true };
    say("New draft product added.");
  };
  const openDetails = (id: string) => {
    setSelected(id);
    setFocusId(id);
    if (mode === "narrow") setSheet(true);
  };
  const toggleCheck = (id: string) =>
    setChecked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const moveTo = (id: string, to: number) => {
    // Manual order is the order of the full list; move among the visible ones by their positions in it.
    const all = prodRef.current;
    const vis = all.filter((p) => visible.some((x) => x.id === p.id));
    const from = vis.findIndex((p) => p.id === id);
    const dest = Math.max(0, Math.min(vis.length - 1, to));
    if (from < 0 || from === dest) return;
    const target = vis[dest]!;
    const moving = all.find((p) => p.id === id)!;
    const rest = all.filter((p) => p.id !== id);
    const at = rest.findIndex((p) => p.id === target.id) + (dest > from ? 1 : 0);
    rest.splice(at, 0, moving);
    prodRef.current = rest;
    setProducts(rest);
    say(`${moving.name} moved to ${dest + 1} of ${vis.length}.`);
  };
  const startDrag = (e: ReactPointerEvent<HTMLButtonElement>, id: string) => {
    if (e.button !== 0 || sort !== "manual") return;
    e.preventDefault();
    const onMove = (ev: PointerEvent) => {
      const rows = Array.from(gridRef.current?.querySelectorAll<HTMLElement>("tr[data-row]") ?? []);
      const from = rows.findIndex((r) => r.dataset.row === id);
      let to = rows.findIndex((r) => {
        const b = r.getBoundingClientRect();
        return ev.clientY < b.top + b.height / 2;
      });
      if (to === -1) to = rows.length - 1;
      else if (to > from) to -= 1;
      if (to !== from) moveTo(id, to);
    };
    const end = () => {
      dragEnd.current = null;
      setDragId(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    dragEnd.current = end;
    setDragId(id);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  /* ── Keys on the products screen ── */
  const tabStop = visible.some((p) => p.id === (focusId ?? selected)) ? (focusId ?? selected) : (visible[0]?.id ?? null);
  const onItemKey = (e: ReactKeyboardEvent<HTMLElement>, id: string) => {
    const at = visible.findIndex((p) => p.id === id);
    let cols = 1;
    if (view === "grid" && gridRef.current) cols = getComputedStyle(gridRef.current).gridTemplateColumns.split(" ").length;
    const map: Record<string, number> = { ArrowRight: view === "grid" ? 1 : 0, ArrowLeft: view === "grid" ? -1 : 0, ArrowDown: cols, ArrowUp: -cols };
    let to: number | null = null;
    if (e.key in map && map[e.key]) to = at + map[e.key]!;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = visible.length - 1;
    else if (e.key.toLowerCase() === "x" && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      toggleCheck(id);
      say(checked.has(id) ? "Unselected." : "Selected.");
      return;
    }
    if (to === null) return;
    e.preventDefault();
    const next = visible[Math.max(0, Math.min(visible.length - 1, to))];
    if (!next) return;
    setFocusId(next.id);
    gridRef.current?.querySelector<HTMLElement>(`[data-item="${CSS.escape(next.id)}"]`)?.focus();
  };

  /* ── Product page ── */
  const openPage = (id: string) => {
    setPage(id);
    setSheet(false);
    setTab("overview");
    setVariant(products.find((p) => p.id === id)?.variants[0]?.id ?? null);
    setSaving("idle");
    focusAfter.current = { pageTitle: true };
  };
  const closePage = () => {
    const id = page;
    setPage(null);
    setVariantSheet(false);
    if (id) {
      setSelected(id);
      setFocusId(id);
      focusAfter.current = visible.some((p) => p.id === id) ? { item: id } : visible[0] ? { item: visible[0].id } : { empty: true };
    }
    if (dirty) say("Unsaved changes are kept on this product until you save or discard them.");
  };
  const editPage = (change: Partial<CatalogProduct>) => {
    if (!page || !pageDraft) return;
    setDrafts((d) => ({ ...d, [page]: { ...(d[page] ?? pageDraft), ...change } }));
    setSaving("idle");
  };
  const editVariant = (vid: string, change: Partial<CatalogVariant>) => pageDraft && editPage({ variants: pageDraft.variants.map((x) => (x.id === vid ? { ...x, ...change } : x)) });
  const save = () => {
    if (!page || !drafts[page] || saving === "saving") return;
    const next = drafts[page];
    setSaving("saving");
    later(() => {
      setProducts((all) => all.map((p) => (p.id === page ? next : p)));
      // Edits typed while saving stay as a draft on top of what was saved.
      setDrafts((d) => {
        if (d[page] !== next) return d;
        const rest = { ...d };
        delete rest[page];
        return rest;
      });
      setSaving("saved");
      onSave?.(next);
      say(`${next.name} saved.`);
    }, 450);
  };
  const discard = () => {
    if (!page || !drafts[page]) return;
    setDrafts((d) => {
      const rest = { ...d };
      delete rest[page];
      return rest;
    });
    say("Changes discarded.");
  };
  const onVariantKey = (e: ReactKeyboardEvent<HTMLButtonElement>, id: string) => {
    if (!pageDraft) return;
    const list = pageDraft.variants;
    const at = list.findIndex((x) => x.id === id);
    const to = e.key === "ArrowDown" ? at + 1 : e.key === "ArrowUp" ? at - 1 : e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const next = list[Math.max(0, Math.min(list.length - 1, to))];
    if (!next) return;
    setVariant(next.id);
    focusAfter.current = { variant: next.id };
  };
  const pickVariant = (id: string) => {
    setVariant(id);
    if (mode === "narrow") setVariantSheet(true);
  };
  const onPageKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      save();
      return;
    }
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement;
    if (t.closest("input, textarea, select, [role='menu'], dialog, [role='radiogroup'], [role='tablist']")) return;
    const k = e.key.toLowerCase();
    if ((k === "j" || k === "k") && pageDraft) {
      e.preventDefault();
      const list = pageDraft.variants;
      const at = list.findIndex((x) => x.id === variant);
      const next = list[Math.max(0, Math.min(list.length - 1, at + (k === "j" ? 1 : -1)))];
      if (next) {
        setVariant(next.id);
        say(`${next.name}.`);
      }
    } else if (e.key === "Escape" && !variantSheet) {
      e.preventDefault();
      closePage();
    }
  };
  const onListKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement;
    if (t.closest("input, textarea, select, [role='menu'], dialog")) {
      if (e.key === "Escape" && t === searchRef.current && query) {
        e.preventDefault();
        setQuery("");
      } else if ((e.key === "ArrowDown" || e.key === "Enter") && t === searchRef.current && visible[0]) {
        e.preventDefault();
        setFocusId(visible[0].id);
        gridRef.current?.querySelector<HTMLElement>(`[data-item="${CSS.escape(visible[0].id)}"]`)?.focus();
      }
      return;
    }
    if (e.key === "/") {
      e.preventDefault();
      searchRef.current?.focus();
    } else if (e.key === "Escape" && checked.size) {
      e.preventDefault();
      if (t.closest("[role=toolbar]")) focusAfter.current = { search: true };
      setChecked(new Set());
      say("Selection cleared.");
    }
  };

  /* ── Sidebar ── */
  const nav: SidebarNode[] = [{ id: "all", label: "All products", href: "#/products", icon: glyph(GLYPH.box), count: products.length }];
  const groups = [
    { id: "coll", label: "Collections", collapsible: false, items: collections.map((c) => ({ id: `coll:${c.id}`, label: c.name, href: `#/collection/${c.id}`, count: products.filter((p) => p.collection === c.id).length })) },
    { id: "chan", label: "Sold through", collapsible: false, items: channels.map((c) => ({ id: `chan:${c.id}`, label: c.name, href: `#/channel/${c.id}`, icon: glyph(GLYPH.shop), count: products.filter((p) => p.channels.includes(c.id)).length })) },
  ];
  const scopeLabel = scope === "all" ? "All products" : [...collections, ...channels].find((c) => c.id === scope.slice(5))?.name ?? "Products";

  /* ── Products screen ── */
  const allChecked = visible.length > 0 && visible.every((p) => checked.has(p.id));
  const someChecked = !allChecked && visible.some((p) => checked.has(p.id));
  const listing = (
    <section aria-labelledby={`${uid}-h`} className="flex min-h-0 min-w-0 flex-1 flex-col" onKeyDown={onListKey}>
      <div className="space-y-3 border-b border-border/70 px-4 py-3">
        <div className="flex items-center gap-3">
          <h1 id={`${uid}-h`} className="min-w-0 flex-1 truncate text-[16px] font-semibold">
            {scopeLabel} <span className="font-normal text-muted-foreground tabular-nums">{visible.length}</span>
          </h1>
          <Button size="sm" icon={glyph(GLYPH.plus)} onClick={addProduct}>
            <span className="max-[440px]:sr-only">Add product</span>
          </Button>
        </div>
        <div className="-mx-1 overflow-x-auto px-1 pb-0.5">
          <SegmentedControl
            size="sm"
            aria-label="Status"
            value={status}
            onValueChange={(v) => setStatus(v as "all" | ProductStatus)}
            options={(["all", "active", "draft", "archived"] as const).map((s) => ({
              value: s,
              label: (
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  {s === "all" ? "All" : STATUS_LABEL[s]}
                  <span className="text-muted-foreground tabular-nums">{statusCount(s)}</span>
                </span>
              ),
            }))}
          />
        </div>
        {checked.size ? (
          <div role="toolbar" aria-label="Selected products" className="flex h-8 flex-wrap items-center gap-1.5">
            <input
              type="checkbox"
              aria-label={allChecked ? "Unselect all" : "Select all shown"}
              checked={allChecked}
              ref={(el) => {
                if (el) el.indeterminate = someChecked;
              }}
              onChange={() => {
                // Unselecting all unmounts this bar; the search field takes its place and the focus.
                if (allChecked) focusAfter.current = { search: true };
                setChecked(allChecked ? new Set() : new Set(visible.map((p) => p.id)));
              }}
              className={cn("ml-1 size-3.5 cursor-pointer accent-[var(--primary)]", focusRing)}
            />
            <span className="mr-auto text-[12.5px] tabular-nums">{checked.size} selected</span>
            <Button size="xs" variant="secondary" onClick={() => bulk("active")}>
              Set active
            </Button>
            <Button size="xs" variant="secondary" onClick={() => bulk("draft")}>
              Set draft
            </Button>
            <Button size="xs" variant="secondary" onClick={() => bulk("archived")}>
              Archive
            </Button>
            <Button
              size="xs"
              variant="ghost"
              icon={glyph(GLYPH.close)}
              aria-label="Clear selection"
              onClick={() => {
                setChecked(new Set());
                focusAfter.current = { search: true };
              }}
            />
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <label className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-[9px] border border-border bg-background px-2.5 focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ring">
              {glyph(GLYPH.search, "size-3.5 text-muted-foreground")}
              <span className="sr-only">Search products</span>
              <input ref={searchRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, tag or stock code" className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/80 [&::-webkit-search-cancel-button]:hidden" />
              <kbd className="hidden rounded border border-border px-1 text-[10.5px] text-muted-foreground sm:inline">/</kbd>
            </label>
            <Menu
              aria-label="Sort"
              align="end"
              trigger={
                <Button variant="secondary" size="sm" icon={glyph(GLYPH.sort)} aria-label={`Sort: ${SORTS.find((s) => s.id === sort)?.label}`}>
                  <span className="max-[640px]:hidden">Sort</span>
                </Button>
              }
              items={SORTS.map((s) => ({ id: s.id, label: s.label, kind: "radio" as const, checked: sort === s.id }))}
              onSelect={(i) => setSort(i.id as Sort)}
            />
            <SegmentedControl
              size="sm"
              aria-label="Layout"
              value={view}
              onValueChange={(v) => setView(v as "grid" | "list")}
              options={[
                { value: "grid", label: <span className="flex items-center gap-1.5">{glyph(GLYPH.grid, "size-3.5")}<span className="max-[640px]:sr-only">Grid</span></span> },
                { value: "list", label: <span className="flex items-center gap-1.5">{glyph(GLYPH.list, "size-3.5")}<span className="max-[640px]:sr-only">List</span></span> },
              ]}
            />
          </div>
        )}
      </div>
      <div className="@container min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4">
        {visible.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <p ref={emptyRef} tabIndex={-1} className="text-[13px] font-medium outline-none">
              {query ? "No products match" : "Nothing in this view"}
            </p>
            <p className="mt-1 text-[12.5px] text-muted-foreground">{query ? "Try a tag or a stock code." : "Change the status filter or add a product."}</p>
          </div>
        ) : view === "grid" ? (
          <div ref={gridRef} role="list" aria-label="Products" className="grid grid-cols-2 gap-3 @min-[560px]:grid-cols-3 @min-[820px]:grid-cols-4">
            {visible.map((p) => {
              const on = checked.has(p.id);
              const cur = p.id === selected && mode === "wide";
              return (
                <div role="listitem" key={p.id} className={cn("group/card relative rounded-[14px] border bg-card transition-colors", cur ? "border-primary/60 shadow-[0_0_0_1px_var(--primary)]" : on ? "border-primary/40" : "border-border hover:border-foreground/20")}>
                  <button
                    type="button"
                    data-item={p.id}
                    tabIndex={p.id === tabStop ? 0 : -1}
                    aria-current={cur || undefined}
                    aria-label={`${p.name}, ${priceRange(p)}, ${STATUS_LABEL[p.status]}, ${levelOf(p) === "out" ? "sold out" : `${stockOf(p)} in stock`}${drafts[p.id] ? ", unsaved changes" : ""}`}
                    onClick={() => openDetails(p.id)}
                    onFocus={() => setFocusId(p.id)}
                    onKeyDown={(e) => onItemKey(e, p.id)}
                    className="block w-full rounded-[14px] p-2 text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span className="block overflow-hidden rounded-[10px]">
                      <ProductPicture art={p.art} tint={p.tint} />
                    </span>
                    <span className="mt-2 block truncate px-1 text-[13px] font-medium">{p.name}</span>
                    <span className="mt-0.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 px-1 pb-1">
                      <span className="truncate text-[12.5px] tabular-nums">{priceRange(p)}</span>
                      <StockLabel product={p} className="shrink-0" />
                    </span>
                    <span className="flex flex-wrap gap-1 px-1 pb-0.5 empty:hidden">
                      {p.status !== "active" && (
                        <Badge size="sm" tone={STATUS_TONE[p.status]}>
                          {STATUS_LABEL[p.status]}
                        </Badge>
                      )}
                      {drafts[p.id] && (
                        <Badge size="sm" tone="info">
                          Unsaved
                        </Badge>
                      )}
                    </span>
                  </button>
                  <input type="checkbox" tabIndex={-1} checked={on} onChange={() => toggleCheck(p.id)} aria-label={`Select ${p.name}`} className={cn("absolute top-3.5 left-3.5 size-4 cursor-pointer accent-[var(--primary)]", !on && "opacity-0 group-hover/card:opacity-100 pointer-coarse:opacity-100")} />
                </div>
              );
            })}
          </div>
        ) : (
          <div ref={gridRef}>
            <table className="w-full table-fixed border-separate border-spacing-0 text-[13px]">
              <caption className="sr-only">Products{sort === "manual" ? ", in shop order; move a row with its handle" : ""}</caption>
              <thead>
                <tr className="text-left text-[11.5px] text-muted-foreground">
                  <th scope="col" className="w-14 border-b border-border pb-2 font-normal">
                    <span className="sr-only">Order and select</span>
                  </th>
                  <th scope="col" aria-sort={sort === "name" ? "ascending" : undefined} className="border-b border-border pb-2 font-normal">
                    Product
                  </th>
                  <th scope="col" className="w-24 border-b border-border pb-2 font-normal @max-[560px]:hidden">
                    Status
                  </th>
                  <th scope="col" aria-sort={sort === "price-up" ? "ascending" : sort === "price-down" ? "descending" : undefined} className="w-28 border-b border-border pb-2 text-right font-normal @max-[480px]:hidden">
                    Price
                  </th>
                  <th scope="col" aria-sort={sort === "stock" ? "ascending" : undefined} className="w-32 border-b border-border pb-2 pr-2 text-right font-normal">
                    Stock
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((p, i) => {
                  const cur = p.id === selected && mode === "wide";
                  return (
                    <tr key={p.id} data-row={p.id} className={cn(cur ? "bg-muted" : checked.has(p.id) ? "bg-primary/5" : "hover:bg-muted/50", dragId === p.id && "relative z-10 shadow-[0_8px_24px_rgb(0_0_0/0.14)]")}>
                      <td className="border-b border-border/60 py-1.5">
                        <span className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Move ${p.name}, position ${i + 1} of ${visible.length}. Up and Down arrows`}
                            aria-disabled={sort !== "manual" || undefined}
                            tabIndex={-1}
                            onPointerDown={(e) => startDrag(e, p.id)}
                            onKeyDown={(e) => {
                              if (sort !== "manual" || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
                              e.preventDefault();
                              e.stopPropagation();
                              moveTo(p.id, i + (e.key === "ArrowUp" ? -1 : 1));
                              focusAfter.current = null;
                              requestAnimationFrame(() => gridRef.current?.querySelector<HTMLElement>(`tr[data-row="${CSS.escape(p.id)}"] [aria-label^="Move"]`)?.focus());
                            }}
                            className={cn("grid h-7 w-5 touch-none place-items-center rounded-[6px] text-muted-foreground", sort === "manual" ? "cursor-grab hover:bg-muted active:cursor-grabbing" : "cursor-default opacity-30", focusRing)}
                          >
                            {glyph(GLYPH.grip)}
                          </button>
                          <input type="checkbox" tabIndex={-1} checked={checked.has(p.id)} onChange={() => toggleCheck(p.id)} aria-label={`Select ${p.name}`} className="size-3.5 cursor-pointer accent-[var(--primary)]" />
                        </span>
                      </td>
                      <td className="border-b border-border/60 py-1.5 pr-2">
                        <button
                          type="button"
                          data-item={p.id}
                          tabIndex={p.id === tabStop ? 0 : -1}
                          aria-current={cur || undefined}
                          onClick={() => openDetails(p.id)}
                          onFocus={() => setFocusId(p.id)}
                          onKeyDown={(e) => {
                            if (e.key === "ArrowUp" && e.altKey && sort === "manual") {
                              e.preventDefault();
                              moveTo(p.id, i - 1);
                              return;
                            }
                            if (e.key === "ArrowDown" && e.altKey && sort === "manual") {
                              e.preventDefault();
                              moveTo(p.id, i + 1);
                              return;
                            }
                            onItemKey(e, p.id);
                          }}
                          className="flex w-full min-w-0 items-center gap-2.5 rounded-[8px] text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        >
                          <span className="w-12 shrink-0 overflow-hidden rounded-[7px]">
                            <ProductPicture art={p.art} tint={p.tint} />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-medium">{p.name}</span>
                            <span className="block truncate text-[11.5px] text-muted-foreground">
                              <span className="@min-[481px]:hidden">{priceRange(p)} · </span>
                              {p.variants.length} variant{p.variants.length === 1 ? "" : "s"}
                              {drafts[p.id] ? " · unsaved" : ""}
                            </span>
                          </span>
                        </button>
                      </td>
                      <td className="border-b border-border/60 py-1.5 @max-[560px]:hidden">
                        <Badge size="sm" tone={STATUS_TONE[p.status]} dot>
                          {STATUS_LABEL[p.status]}
                        </Badge>
                      </td>
                      <td className="border-b border-border/60 py-1.5 text-right tabular-nums @max-[480px]:hidden">{priceRange(p)}</td>
                      <td className="border-b border-border/60 py-1.5 pr-2 text-right">
                        <StockLabel product={p} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );

  const quick = current ? <QuickPanel product={current} channels={channels} shelf={locations[0]!} onChange={(c, text) => (patch(current.id, c), text && say(text))} onOpenPage={() => openPage(current.id)} nameRef={nameRef} /> : null;

  /* ── Product page ── */
  const pv = pageDraft?.variants.find((x) => x.id === variant) ?? pageDraft?.variants[0];
  const variantBody = pv ? <VariantPanel variant={pv} locations={locations} onChange={(c) => editVariant(pv.id, c)} headingRef={variantHeadingRef} /> : null;
  const productPage = pageDraft ? (
    <section aria-labelledby={`${uid}-page`} className="flex min-h-0 min-w-0 flex-1 flex-col" onKeyDown={onPageKey}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border/70 px-4 py-2.5">
        <Button variant="ghost" size="sm" icon={glyph(GLYPH.back)} onClick={closePage} className="-ml-1.5">
          <span className="max-[440px]:sr-only">Products</span>
        </Button>
        <div className="flex min-w-[10rem] flex-1 items-center gap-2">
          <h1 id={`${uid}-page`} ref={pageTitleRef} tabIndex={-1} className="min-w-0 truncate text-[15px] font-semibold outline-none">
            {pageDraft.name || "Untitled product"}
          </h1>
          <Badge size="sm" tone={STATUS_TONE[pageDraft.status]} dot>
            {STATUS_LABEL[pageDraft.status]}
          </Badge>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="text-[12px] text-muted-foreground max-[440px]:hidden" aria-hidden="true">
            {saving === "saving" ? "Saving…" : dirty ? "Unsaved changes" : saving === "saved" ? "Saved" : "No changes"}
          </span>
          <Button variant="ghost" size="sm" onClick={discard} aria-disabled={!dirty || undefined} className={cn(!dirty && "opacity-50")}>
            Discard
          </Button>
          <Button size="sm" onClick={save} loading={saving === "saving"} aria-disabled={!dirty || undefined} aria-keyshortcuts="Meta+S Control+S" className={cn(!dirty && saving !== "saving" && "opacity-50")}>
            Save
          </Button>
        </div>
      </header>
      <div className="@container min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
        <div className="mx-auto max-w-[56rem]">
          <SegmentedControl
            role="tablist"
            size="sm"
            aria-label="Product page"
            value={tab}
            onValueChange={(v) => setTab(v as typeof tab)}
            options={[
              { value: "overview", label: "Overview", id: `${uid}-t-overview`, controls: `${uid}-p` },
              { value: "stock", label: "Stock", id: `${uid}-t-stock`, controls: `${uid}-p` },
              { value: "sales", label: "Sales", id: `${uid}-t-sales`, controls: `${uid}-p` },
            ]}
          />
          <div id={`${uid}-p`} role="tabpanel" aria-labelledby={`${uid}-t-${tab}`} key={tab} className="mt-4 motion-safe:animate-[su-product-catalog-fade_var(--su-dur,180ms)_ease-out]">
            {tab === "overview" ? (
              <OverviewTab product={pageDraft} collections={collections} onChange={editPage} variant={pv?.id ?? null} onVariant={pickVariant} onVariantKey={onVariantKey} />
            ) : tab === "stock" ? (
              <StockTab product={pageDraft} locations={locations} onVariant={editVariant} />
            ) : (
              <SalesChart product={pageDraft} days={days} />
            )}
          </div>
        </div>
      </div>
    </section>
  ) : null;

  return (
    <div className={cn(layout === "fill" ? "h-full min-h-0 [container-type:size]" : "min-h-dvh", className)}>
      <AppShell
        layout={layout}
        embedded={embedded}
        labelPrefix={labelPrefix}
        hotkey={false}
        workspaces={[{ id: "shop", name: shop, description: `${products.filter((p) => p.status === "active").length} products for sale` }]}
        workspace="shop"
        nav={nav}
        active={page ? undefined : scope}
        onSelect={(n) => {
          if (page) closePage();
          setScope(n.id as Scope);
          setChecked(new Set());
        }}
        groups={groups}
        breadcrumb={page && pageDraft ? [{ label: shop }, { label: "Products", onClick: closePage }, { label: pageDraft.name || "Untitled" }] : [{ label: shop }, { label: scopeLabel }]}
        sidebarFooter={
          <dl className="space-y-1.5 text-[12px]">
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-muted-foreground">Units on hand</dt>
              <dd className="font-medium tabular-nums">
                <TickNumber value={units} />
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-muted-foreground">Stock at cost</dt>
              <dd className="font-medium tabular-nums">
                <TickNumber value={value} format={formatPrice} />
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-muted-foreground">Low or sold out</dt>
              <dd className="font-medium tabular-nums">{products.filter((p) => p.status === "active" && levelOf(p) !== "ok").length}</dd>
            </div>
          </dl>
        }
      >
        <div className={cn("flex min-h-0 min-w-0", layout === "fill" ? "h-[calc(100cqh-3.5rem)]" : "h-[calc(100dvh-3.5rem)]")}>
          {page ? productPage : listing}
          {mode === "wide" && (page ? pv : current) && (
            <aside aria-label={page ? "Variant" : "Product details"} className="w-[300px] shrink-0 overflow-y-auto overscroll-contain border-l border-border">
              <div key={page ? pv?.id : current?.id} className="motion-safe:animate-[su-product-catalog-fade_var(--su-dur,180ms)_ease-out]">
                {page ? variantBody : quick}
              </div>
            </aside>
          )}
        </div>
      </AppShell>
      <Sheet open={sheet && mode === "narrow" && !page && !!current} onOpenChange={setSheet} title={current?.name || "Product"} description="Quick edit" bodyClassName="p-0">
        {mode === "narrow" && !page && quick}
      </Sheet>
      <Sheet open={variantSheet && mode === "narrow" && !!page && !!pv} onOpenChange={setVariantSheet} title={pv?.name ?? "Variant"} description={pageDraft?.name} bodyClassName="p-0">
        {mode === "narrow" && page && variantBody}
      </Sheet>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
