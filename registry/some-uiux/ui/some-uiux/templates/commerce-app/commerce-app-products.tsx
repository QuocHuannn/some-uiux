"use client";

/**
 * Products: collection tabs, filter chips, a table or a grid with stock, price and 30-day sales; bulk status changes
 * with Undo; the catalogue agent writes descriptions for the drafts and you keep or skip each on a Swipe Deck.
 * Product: edit the title, description, prices, photos, status and tags; the shop writer rewrites the copy as a diff
 * you accept, the agent proposes missing facts with a source and a confidence each, the variants with their stock,
 * and how the page reads in search.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { EnrichmentPanel } from "@/components/ui/some-uiux/blocks/crm/enrichment-panel/enrichment-panel";
import type { EnrichmentField } from "@/components/ui/some-uiux/blocks/crm/enrichment-panel/enrichment-panel-utils";
import { SeoPanel } from "@/components/ui/some-uiux/blocks/content/seo-panel";
import { Button } from "@/components/ui/some-uiux/button";
import { Sparkline } from "@/components/ui/some-uiux/chart/sparkline";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { Field, Input, Textarea } from "@/components/ui/some-uiux/input";
import { PillPicker } from "@/components/ui/some-uiux/pill-picker";
import { SaveState } from "@/components/ui/some-uiux/save-state/save-state";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SwipeDeck, type SwipeDecision, type SwipeItem } from "@/components/ui/some-uiux/swipe-deck/swipe-deck";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { Uploader } from "@/components/ui/some-uiux/uploader/uploader";
import { WritingAssistant } from "@/components/ui/some-uiux/writing-assistant/writing-assistant";
import { countWords, standIn } from "@/components/ui/some-uiux/writing-assistant/writing-assistant-utils";
import { cn } from "@/lib/some-uiux/utils";
import type { Ctx } from "./commerce-app-context";
import { DAY, NOW, placedAt, priceRange, SHOP, stockOf, variantsOf, type Collection, type Product, type ProductStatus, type Variant } from "./commerce-app-data";
import { glyph, ICON, money, money0, PageHead, Panel, plural, reducedMotion, RouteLink, StatusBadge, statusLabel, Thinking, Thumb, wait } from "./commerce-app-parts";

const COLLECTIONS: Collection[] = ["Table", "Pendant", "Wall", "Floor", "Parts"];
type Tab = "all" | Collection;

function priceText(p: Product) {
  const [lo, hi] = priceRange(p);
  return lo === hi ? money0(lo) : `${money0(lo)} to ${money0(hi)}`;
}

function stockText(p: Product) {
  const s = stockOf(p);
  if (p.status === "draft") return { text: "Not on sale", tone: "muted" };
  if (s.total === 0) return { text: `Prints to order, ${p.printDays} days`, tone: "muted" };
  return { text: `${s.total} on the shelf`, extra: s.low ? `${s.low} low` : undefined, tone: s.low ? "warn" : "ok" };
}

/* ── Products ── */

interface DeckCard extends SwipeItem {
  product: string;
  text: string;
}

export function ProductsScreen({ ctx }: { ctx: Ctx }) {
  const { products, orders, images } = ctx;
  const [tab, setTab] = useState<Tab>("all");
  const [view, setView] = useState<"table" | "grid">("table");
  const [selected, setSelected] = useState<string[]>([]);
  const [deck, setDeck] = useState<DeckCard[] | null>(null);
  const [writing, setWriting] = useState(false);
  const [kept, setKept] = useState(0);
  const ctrl = useRef<AbortController | null>(null);
  useEffect(() => () => ctrl.current?.abort(), []);

  /** Units sold per product: the last 30 days, and per week for 8 weeks. */
  const sales = useMemo(() => {
    const m = new Map<string, { units30: number; weeks: number[] }>();
    for (const p of products) m.set(p.id, { units30: 0, weeks: Array(8).fill(0) });
    for (const o of orders) {
      const age = NOW - placedAt(o);
      const week = 7 - Math.floor(age / (7 * DAY));
      for (const l of o.lines) {
        const s = m.get(l.product);
        if (!s) continue;
        if (age < 30 * DAY) s.units30 += l.qty;
        if (week >= 0) s.weeks[week] += l.qty;
      }
    }
    return m;
  }, [products, orders]);

  const shown = products.filter((p) => p.status !== "archived" || tab === "all");
  const rows = tab === "all" ? shown : shown.filter((p) => p.collection === tab);
  const drafts = products.filter((p) => p.status === "draft" && !p.description);

  const writeDescriptions = async () => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setWriting(true);
    setKept(0);
    try {
      const texts = await Promise.all(drafts.map((p) => ctx.draftCopy(p, c.signal)));
      if (c.signal.aborted) return;
      setDeck(drafts.map((p, i) => ({ id: `deck-${p.id}`, product: p.id, text: texts[i], title: p.name, kind: "Description · Catalogue agent" })));
    } catch {
      if (!c.signal.aborted) ctx.toast({ title: "The descriptions did not come back", description: "Try again.", tone: "danger" });
    } finally {
      setWriting(false);
    }
  };

  const decide = (card: DeckCard, d: SwipeDecision) => {
    setDeck((all) => all?.filter((x) => x.id !== card.id) ?? null);
    if (d !== "approve") return;
    setKept((n) => n + 1);
    ctx.updateProducts((all) => all.map((p) => (p.id === card.product ? { ...p, description: card.text } : p)));
  };
  const undo = (card: DeckCard, d: SwipeDecision) => {
    setDeck((all) => [card, ...(all ?? [])]);
    if (d !== "approve") return;
    setKept((n) => n - 1);
    ctx.updateProducts((all) => all.map((p) => (p.id === card.product ? { ...p, description: "" } : p)));
  };

  const setStatus = (ids: string[], status: ProductStatus, clear: () => void) => {
    const was = new Map(products.filter((p) => ids.includes(p.id)).map((p) => [p.id, p.status]));
    ctx.updateProducts((all) => all.map((p) => (was.has(p.id) ? { ...p, status } : p)));
    clear();
    ctx.toast({ title: `${plural(was.size, "product")} set to ${statusLabel(status).toLowerCase()}`, action: { label: "Undo", onClick: () => ctx.updateProducts((all) => all.map((p) => (was.has(p.id) ? { ...p, status: was.get(p.id)! } : p))) } });
  };

  const columns: DataColumn<Product>[] = [
    {
      id: "name",
      header: "Product",
      accessor: "name",
      sortable: true,
      hideable: false,
      cell: (p) => (
        <span className="flex min-w-[12rem] items-center gap-2.5">
          <Thumb product={p} images={images} size={34} />
          <span className="flex min-w-0 flex-col">
            <RouteLink href={`#/products/${p.id}`} className="truncate">
              {p.name}
            </RouteLink>
            <span className="text-[12.5px] text-muted-foreground">
              {plural(stockOf(p).variants, "variant")} · {p.material}
            </span>
          </span>
        </span>
      ),
    },
    { id: "collection", header: "Collection", accessor: "collection", sortable: true },
    { id: "status", header: "Status", accessor: (p) => statusLabel(p.status), cell: (p) => <StatusBadge status={p.status} />, sortable: true, variant: "select" },
    {
      id: "stock",
      header: "Stock",
      label: "Stock",
      accessor: (p) => (p.status === "draft" ? "Not on sale" : stockOf(p).total === 0 ? "Prints to order" : stockOf(p).low ? "Low" : "In stock"),
      cell: (p) => {
        const s = stockText(p);
        const st = stockOf(p);
        return (
          <span className="flex min-w-[9rem] flex-col gap-1">
            <span className={cn("text-[13px] whitespace-nowrap", s.tone === "muted" && "text-muted-foreground")}>
              {s.text}
              {s.extra && <span className="text-amber-700 dark:text-amber-400"> · {s.extra}</span>}
            </span>
            {st.total > 0 && (
              <span aria-hidden="true" className="h-1 w-24 overflow-hidden rounded-full bg-muted">
                <span className={cn("block h-full rounded-full", s.tone === "warn" ? "bg-amber-500" : "bg-emerald-500")} style={{ width: `${Math.min(100, (st.total / 120) * 100)}%` }} />
              </span>
            )}
          </span>
        );
      },
      sortable: true,
      variant: "select",
    },
    { id: "material", header: "Material", accessor: "material", variant: "select", defaultHidden: true },
    { id: "colour", header: "Colour", label: "Colour", accessor: (p) => p.colours.map((c) => c.name), cell: (p) => p.colours.map((c) => c.name).join(", "), variant: "select", defaultHidden: true },
    { id: "price", header: "Price", accessor: (p) => priceRange(p)[0], cell: (p) => <span className="whitespace-nowrap tabular-nums">{priceText(p)}</span>, align: "end", sortable: true },
    {
      id: "sales",
      header: "30 days",
      accessor: (p) => sales.get(p.id)?.units30 ?? 0,
      cell: (p) => (
        <span className="flex items-center justify-end gap-2">
          <Sparkline values={sales.get(p.id)?.weeks ?? []} label={`${p.name}, units per week, last 8 weeks`} width={64} height={22} endDot={false} />
          <span className="w-7 text-right tabular-nums">{sales.get(p.id)?.units30 ?? 0}</span>
        </span>
      ),
      align: "end",
      sortable: true,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Products"
        description={`${products.filter((p) => p.status === "active").length} active lamps and parts, printed to order on the ${SHOP.farm} farm.`}
        actions={
          <>
            {drafts.length > 0 && !deck && (
              <Button variant="secondary" size="sm" icon={glyph(ICON.spark)} loading={writing} onClick={writeDescriptions}>
                Write {plural(drafts.length, "description")}
              </Button>
            )}
            <Button variant="primary" size="sm" icon={glyph(ICON.plus)} onClick={() => ctx.toast({ title: "Start from a draft", description: "New products begin as drafts; duplicate one from its page." })}>
              Add product
            </Button>
          </>
        }
      />

      {(writing || deck) && (
        <Panel
          title="Descriptions for drafts"
          id="ca-deck"
          action={
            deck && (
              <Button variant="ghost" size="xs" onClick={() => setDeck(null)}>
                Close
              </Button>
            )
          }
        >
          {writing && <Thinking>The catalogue agent is writing from each product&apos;s facts…</Thinking>}
          {deck && (
            <div className="flex flex-col items-center gap-3">
              <p className="text-center text-[13.5px] text-muted-foreground">Swipe right or press Keep to use a description on its draft; left or Skip leaves the draft empty.</p>
              <SwipeDeck<DeckCard>
                items={deck}
                label="Drafted descriptions"
                labels={{ approve: "Keep", skip: "Skip" }}
                onDecide={decide}
                onUndo={undo}
                height={330}
                renderCard={(card) => {
                  const p = products.find((x) => x.id === card.product);
                  return (
                    <div className="flex h-full flex-col gap-3 p-4">
                      <div className="flex items-center gap-3">
                        <Thumb product={p} images={images} size={44} />
                        <div className="flex min-w-0 flex-col">
                          <span className="text-[12px] text-muted-foreground">{card.kind}</span>
                          <span className="truncate text-[14px] font-medium">{card.title}</span>
                        </div>
                      </div>
                      <p className="line-clamp-6 text-[13.5px] leading-[21px]">{card.text}</p>
                      <p className="mt-auto text-[12px] text-muted-foreground">{countWords(card.text)} words · from the facts and the photo</p>
                    </div>
                  );
                }}
                empty={
                  <div className="flex flex-col items-center gap-2 py-10 text-center">
                    <p className="text-[14px] font-medium">All decided</p>
                    <p className="text-[13.5px] text-muted-foreground">{kept ? `${plural(kept, "description")} kept on the drafts.` : "No description kept."}</p>
                  </div>
                }
              />
            </div>
          )}
        </Panel>
      )}

      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList aria-label="Collections" flush className="max-w-full overflow-x-auto">
          {(["all", ...COLLECTIONS] as Tab[]).map((t) => (
            <TabsTrigger key={t} value={t} badge={<Badge size="sm" shape="pill">{t === "all" ? shown.length : shown.filter((p) => p.collection === t).length}</Badge>}>
              {t === "all" ? "All" : t}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {view === "table" ? (
        <DataTable
          title="Catalogue"
          titleAs="h2"
          rows={rows}
          columns={columns}
          getRowId={(p) => p.id}
          noun={["product", "products"]}
          selectable
          selected={selected}
          onSelectedChange={setSelected}
          filterBar
          pageSize={false}
          maxHeight={720}
          getRowLabel={(p) => p.name}
          onRowClick={(p) => ctx.go({ screen: "product", id: p.id })}
          toolbar={<ViewSwitch view={view} onChange={setView} />}
          bulkActions={({ ids, clear }) => (
            <>
              <Button variant="secondary" size="sm" onClick={() => setStatus(ids, "active", clear)}>
                Set active
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setStatus(ids, "draft", clear)}>
                Set draft
              </Button>
              <Button variant="secondary" size="sm" icon={glyph(ICON.archive)} onClick={() => setStatus(ids, "archived", clear)}>
                Archive
              </Button>
            </>
          )}
        />
      ) : (
        <section aria-labelledby="ca-grid" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 id="ca-grid" className="text-[14px] font-medium">
              Catalogue <span className="font-normal text-muted-foreground">{plural(rows.length, "product")}</span>
            </h2>
            <ViewSwitch view={view} onChange={setView} />
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {rows.map((p) => {
              const s = stockText(p);
              return (
                <li key={p.id} className="flex flex-col gap-2 rounded-2xl border bg-card p-2.5 pb-3 shadow-xs">
                  <Thumb product={p} images={images} fill />
                  <div className="flex flex-col gap-1 px-1">
                    <RouteLink href={`#/products/${p.id}`} className="truncate text-[13.5px]">
                      {p.name}
                    </RouteLink>
                    <span className="text-[12.5px] text-muted-foreground tabular-nums">{priceText(p)}</span>
                    <span className="flex flex-wrap items-center gap-1.5 text-[12.5px]">
                      <StatusBadge status={p.status} />
                      <span className="text-muted-foreground">{s.text}</span>
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function ViewSwitch({ view, onChange }: { view: "table" | "grid"; onChange: (v: "table" | "grid") => void }) {
  return (
    <SegmentedControl
      aria-label="View"
      size="sm"
      value={view}
      onValueChange={(v) => onChange(v as "table" | "grid")}
      options={[
        { value: "table", label: "Table", icon: glyph(ICON.rows) },
        { value: "grid", label: "Grid", icon: glyph(ICON.grid) },
      ]}
    />
  );
}

/* ── One product ── */

const WEIGHT: Record<Collection, string> = { Table: "1.1 kg", Pendant: "0.6 kg", Wall: "0.8 kg", Floor: "4.2 kg", Parts: "0.2 kg" };

/** What the agent finds for the facts a product page is missing, each with a source and a confidence. */
function proposedFacts(p: Product): EnrichmentField[] {
  const all: EnrichmentField[] = [
    { key: "Weight", label: "Weight", proposed: WEIGHT[p.collection], source: { label: "Farm scale log" }, confidence: 0.93 },
    { key: "Print time", label: "Print time", proposed: `${Math.max(1, p.printDays) * 14} hours on one printer`, source: { label: "Farm queue" }, confidence: 0.88 },
    { key: "Care", label: "Care", proposed: `Dust with a dry cloth. ${p.material} softens above 60 °C, so keep it off radiators.`, source: { label: `${p.material} material sheet` }, confidence: 0.79 },
    { key: "Recycled content", label: "Recycled content", proposed: `About 40% recycled ${p.material}`, source: { label: "Filament supplier sheet" }, confidence: 0.42, note: "The supplier states it per spool, not per print." },
    ...(p.fittings.includes("E27") ? [{ key: "Bulb", label: "Bulb", proposed: "E27 LED up to 8 W, not included", source: { label: "Fitting spec" }, confidence: 0.74 }] : []),
  ];
  return all.filter((f) => !(f.key in p.facts)).map((f) => ({ ...f, current: p.facts[f.key] }));
}

const same = (a: Product, b: Product) => JSON.stringify(a) === JSON.stringify(b);

export function ProductScreen({ ctx, product }: { ctx: Ctx; product: Product }) {
  const { images } = ctx;
  const [draft, setDraft] = useState<Product>(product);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [savedAt, setSavedAt] = useState<number | undefined>();
  const [tab, setTab] = useState("details");
  const dirty = !same(draft, product);
  const variants = useMemo(() => variantsOf(draft), [draft]);
  const edit = (patch: Partial<Product>) => setDraft((d) => ({ ...d, ...patch }));

  const save = async () => {
    setSaving("saving");
    try {
      await ctx.saveProduct(draft);
      setSaving("saved");
      setSavedAt(Date.now());
      ctx.toast({ title: `${draft.name} saved`, tone: "success" });
    } catch {
      setSaving("failed");
    }
  };

  const variantColumns: DataColumn<Variant>[] = [
    { id: "sku", header: "SKU", accessor: "sku", cell: (v) => <span className="font-mono text-[12.5px]">{v.sku}</span>, sortable: true },
    {
      id: "colour",
      header: "Colour",
      accessor: "colour",
      cell: (v) => (
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="size-3 rounded-full border border-border" style={{ background: draft.colours.find((c) => c.name === v.colour)?.hex }} />
          {v.colour}
        </span>
      ),
      sortable: true,
      variant: "select",
    },
    { id: "size", header: "Size", accessor: "size", sortable: true, variant: "select" },
    { id: "fitting", header: "Fitting", accessor: "fitting", sortable: true, variant: "select" },
    { id: "price", header: "Price", accessor: (v) => v.price, cell: (v) => money(v.price), align: "end", sortable: true },
    {
      id: "stock",
      header: "Stock",
      accessor: (v) => v.stock,
      cell: (v) =>
        v.stock === 0 ? (
          <span className="text-muted-foreground">Prints to order, {draft.printDays} days</span>
        ) : v.stock <= draft.lowAt ? (
          <span className="text-amber-700 dark:text-amber-400">{v.stock} · low</span>
        ) : (
          <span className="tabular-nums">{v.stock}</span>
        ),
      align: "end",
      sortable: true,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title={
          <span className="flex items-center gap-3">
            <Thumb product={draft} images={images} size={36} />
            {draft.name || "Untitled product"}
          </span>
        }
        badge={<StatusBadge status={draft.status} />}
        meta={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px]">
            {dirty ? (
              <Badge size="sm" tone="warning" dot>
                Unsaved changes
              </Badge>
            ) : (
              <SaveState state={saving === "failed" ? "failed" : saving} lastSavedAt={savedAt} size="sm" onRetry={save} />
            )}
            <span>
              <span className="text-muted-foreground">Collection</span> {draft.collection}
            </span>
            <span>
              <span className="text-muted-foreground">On the farm</span> {draft.printDays ? `${plural(draft.printDays, "day")} per print` : "bought in"}
            </span>
          </div>
        }
        actions={
          <>
            <Button variant="secondary" size="sm" icon={glyph(ICON.eye)} onClick={() => setTab("search")}>
              Preview
            </Button>
            <Button variant="primary" size="sm" disabled={!dirty} loading={saving === "saving"} onClick={save}>
              Save
            </Button>
          </>
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList aria-label="Product sections" flush className="max-w-full overflow-x-auto">
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="variants" badge={<Badge size="sm" shape="pill">{variants.length}</Badge>}>
            Variants and stock
          </TabsTrigger>
          <TabsTrigger value="search">Search</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="pt-5">
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
            <div className="flex min-w-0 flex-col gap-5">
              <Panel title="Product" id="ca-product-fields" bodyClassName="flex flex-col gap-4">
                <Field label="Title" id="ca-title">
                  <Input id="ca-title" value={draft.name} onChange={(e) => edit({ name: e.target.value })} />
                </Field>
                <Field label="Description" id="ca-desc" hint={`${countWords(draft.description)} words. The shop writer can rewrite it in the shop voice.`}>
                  <Textarea id="ca-desc" autoGrow rows={3} value={draft.description} placeholder="What it looks like lit, what it is made of, where it goes." onChange={(e) => edit({ description: e.target.value })} />
                </Field>
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 text-[13.5px] font-medium">Price by size</legend>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {draft.sizes.map((s, i) => (
                      <Field key={s.name} label={s.name} id={`ca-price-${i}`}>
                        <Input
                          id={`ca-price-${i}`}
                          inputMode="decimal"
                          prefix="$"
                          value={(s.price / 100).toString()}
                          onChange={(e) => {
                            const n = Math.round(Number(e.target.value.replace(/[^\d.]/g, "")) * 100);
                            if (Number.isFinite(n)) edit({ sizes: draft.sizes.map((x, k) => (k === i ? { ...x, price: n } : x)) });
                          }}
                        />
                      </Field>
                    ))}
                  </div>
                </fieldset>
              </Panel>

              <Panel title="Photos" id="ca-photos" bodyClassName="grid gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
                <Thumb product={draft} images={images} fill className="sm:w-[160px]" />
                <Uploader accept="image/*" maxSize={8 * 1024 * 1024} maxFiles={6} hint="JPG, PNG or WebP, up to 8 MB. Square works best." label="Drop more photos or browse" />
              </Panel>

              <Panel title="Facts on the page" id="ca-facts">
                <dl className="grid gap-x-6 gap-y-3 text-[13.5px] sm:grid-cols-2">
                  {Object.entries(draft.facts).map(([k, v]) => (
                    <div key={k} className="flex flex-col gap-0.5">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-muted-foreground">Material</dt>
                    <dd>{draft.material}</dd>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-muted-foreground">Fittings</dt>
                    <dd>{draft.fittings.join(", ")}</dd>
                  </div>
                </dl>
              </Panel>

              <EnrichmentPanel
                title="Fill in the facts"
                subject={draft.name}
                onEnrich={async (signal) => {
                  await wait(reducedMotion() ? 0 : 900, signal);
                  return proposedFacts(draft);
                }}
                onApply={(changes) => edit({ facts: { ...draft.facts, ...Object.fromEntries(changes.map((c) => [c.key, c.value])) } })}
                onUndo={() => edit({ facts: product.facts })}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-5">
              <Panel title="Organise" id="ca-organise" bodyClassName="flex flex-wrap gap-2">
                <PillPicker
                  label="Status"
                  options={(["active", "draft", "archived"] as ProductStatus[]).map((s) => ({ value: s, label: statusLabel(s) }))}
                  value={[draft.status]}
                  onChange={(v) => v[0] && edit({ status: v[0] as ProductStatus })}
                />
                <PillPicker label="Collection" options={COLLECTIONS.map((c) => ({ value: c, label: c }))} value={[draft.collection]} onChange={(v) => v[0] && edit({ collection: v[0] as Collection })} />
                <PillPicker
                  label="Tags"
                  multiple
                  options={[...new Set(["Bestseller", "Gift wrap", "New", "Bedroom", "Living room", "Desk", "Dining", "Parts", ...draft.tags])].map((t) => ({ value: t, label: t }))}
                  value={draft.tags}
                  onChange={(v) => edit({ tags: v })}
                  onCreate={(t) => edit({ tags: [...draft.tags, t] })}
                />
              </Panel>

              <WritingAssistant
                name="Shop writer"
                tagline={`Copy in the ${SHOP.name} voice`}
                greeting="I can rewrite the description in the shop voice, or shorten it."
                placeholder="Ask for a draft or a change"
                selection={draft.description}
                suggestions={[
                  { id: "voice", label: "Rewrite in the shop voice", action: "Shop voice" },
                  { id: "shorten", label: "Shorten", action: "shorten" },
                ]}
                respond={async (message, { action, selection, signal }) => {
                  if (action === "Shop voice") return ctx.draftCopy({ ...draft, description: selection }, signal);
                  if (action) return standIn(action, selection);
                  await wait(reducedMotion() ? 0 : 600, signal);
                  return `${draft.name}: ${selection || "printed on our farm"}. ${message.trim().endsWith("?") ? "Tell me what to change and I will rewrite it." : ""}`.trim();
                }}
                onAccept={(text) => edit({ description: text })}
                onUndo={(original) => edit({ description: original })}
              />


            </div>
          </div>
        </TabsContent>

        <TabsContent value="variants" className="pt-5">
          <DataTable
            title="Variants"
            titleAs="h2"
            rows={variants}
            columns={variantColumns}
            getRowId={(v) => v.sku}
            noun={["variant", "variants"]}
            filterBar
            pageSize={12}
            toolbar={<span className="text-[12.5px] text-muted-foreground">Colour x size x fitting</span>}
          />
        </TabsContent>

        <TabsContent value="search" className="pt-5">
          <div className="max-w-3xl">
            <SeoPanel
              input={{
                title: `${draft.name} · 3D-printed lamp · ${SHOP.name}`,
                description: draft.description,
                slug: draft.id,
                body: `# ${draft.name}\n\n${draft.description}\n\n## Facts\n\n${Object.entries(draft.facts)
                  .map(([k, v]) => `- ${k}: ${v}`)
                  .join("\n")}`,
                hasCover: !!(draft.image && images?.[draft.image]),
                coverAlt: `${draft.name} in ${draft.colours[0]?.name ?? "its first colour"}, lit`,
              }}
              siteUrl={`https://${SHOP.domain}/products`}
              siteName={SHOP.name}
              image={draft.image && images?.[draft.image] ? { url: images[draft.image], alt: draft.name } : undefined}
              onSuggest={async (check, input, signal) => {
                await wait(reducedMotion() ? 0 : 700, signal);
                if (check.field === "description") return (input.description || `${draft.name}, printed to order in ${draft.material}.`).slice(0, 150);
                if (check.field === "title") return `${draft.name}, printed in ${draft.material} | ${SHOP.name}`;
                if (check.field === "slug") return draft.id;
                return "Name the colour and the light it gives in the first sentence; that is what people search for.";
              }}
              onApply={(field, value) => {
                if (field === "description") edit({ description: value });
                if (field === "title") edit({ name: value.split(/[|·,]/)[0].trim() });
              }}
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
