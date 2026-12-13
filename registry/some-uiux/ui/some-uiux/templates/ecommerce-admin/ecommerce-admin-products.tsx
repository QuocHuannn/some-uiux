"use client";

/**
 * Adapted from arhamkhnz/next-shadcn-admin-dashboard (MIT, © 2024 Mohammed Arham Khan)
 * src/app/(main)/dashboard/products/_components/{products.tsx,products-table.tsx,products-columns.tsx,product-form.tsx,add-product-drawer.tsx} @5758ace.
 *
 * The Products view and the product sheet. The table shows a generated thumbnail, SKU, category, price, stock
 * (Low and Out badges), units sold and status, with tabs per status, filters and a row menu. The sheet adds a
 * product or edits one with a validated form; archiving can be undone.
 */
import { useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { Input } from "@/components/ui/some-uiux/input";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { Select } from "@/components/ui/some-uiux/select";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { CATEGORIES, CATEGORY_KIND, CATEGORY_TINT, LOW_STOCK, type Category, type Product, type ProductStatus } from "./ecommerce-admin-data";
import { downloadCsv, glyph, ICON, PageHeader, ProductThumb, StatusBadge, StockCell, stockLevel, usd, usd0, useCompact } from "./ecommerce-admin-parts";

export type ProductTab = "all" | "active" | "draft" | "archived";

const TABS: { id: ProductTab; label: string; test: (p: Product) => boolean }[] = [
  { id: "all", label: "All", test: () => true },
  { id: "active", label: "Active", test: (p) => p.status === "Active" },
  { id: "draft", label: "Draft", test: (p) => p.status === "Draft" },
  { id: "archived", label: "Archived", test: (p) => p.status === "Archived" },
];

/* ── The Products view ── */

export interface ProductsViewProps {
  products: Product[];
  /** Units sold per product in the last 30 days. */
  sold: Map<string, number>;
  tab: ProductTab;
  onTabChange: (tab: ProductTab) => void;
  onAdd: () => void;
  onEdit: (id: string, focus?: "stock") => void;
  /** Archives the products (with an Undo toast). */
  onArchive: (ids: string[]) => void;
  /** Brings an archived product back as a draft (with an Undo toast). */
  onRestore: (id: string) => void;
  /** Ids added in this session, for a quiet highlight. */
  fresh: Set<string>;
}

export function ProductsView({ products, sold, tab, onTabChange, onAdd, onEdit, onArchive, onRestore, fresh }: ProductsViewProps) {
  const compact = useCompact();
  const [selected, setSelected] = useState<string[]>([]);
  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.id, products.filter(t.test).length])) as Record<ProductTab, number>, [products]);
  const rowFilter = useMemo(() => TABS.find((t) => t.id === tab)!.test, [tab]);
  const low = products.filter((p) => p.status === "Active" && stockLevel(p.stock) !== "ok").length;

  const archive = (ids: string[]) => {
    onArchive(ids);
    setSelected((s) => s.filter((id) => !ids.includes(id)));
  };

  const columns = useMemo<DataColumn<Product>[]>(
    () => [
      {
        id: "name",
        header: "Product",
        label: "Product",
        accessor: "name",
        sortable: true,
        hideable: false,
        cell: (p) => (
          <span className="flex items-center gap-3">
            <ProductThumb product={p} size={32} />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(p.id);
              }}
              className={cn("max-w-56 truncate rounded-[4px] text-left font-medium underline-offset-4 hover:underline", focusRing)}
            >
              {p.name}
              <span className="sr-only">, edit</span>
            </button>
          </span>
        ),
      },
      { id: "category", header: "Category", label: "Category", accessor: "category", sortable: true, variant: "select", options: CATEGORIES.map((value) => ({ value })), width: 112, cell: (p) => <span className="text-muted-foreground">{p.category}</span> },
      { id: "price", header: "Price", label: "Price", accessor: "price", align: "end", sortable: true, searchable: false, variant: "range", formatFilter: (n) => usd0(n), width: 96, cell: (p) => usd(p.price) },
      { id: "stock", header: "Stock", label: "Stock", accessor: "stock", align: "end", sortable: true, searchable: false, variant: "range", width: 112, cell: (p) => <StockCell stock={p.stock} /> },
      { id: "status", header: "Status", label: "Status", accessor: "status", sortable: true, searchable: false, variant: "select", options: [{ value: "Active" }, { value: "Draft" }, { value: "Archived" }], width: 104, cell: (p) => <StatusBadge value={p.status} /> },
      { id: "sold", header: "Sold, 30 days", label: "Sold, 30 days", accessor: (p) => sold.get(p.id) ?? 0, align: "end", sortable: true, searchable: false, width: 120 },
      { id: "sku", header: "SKU", label: "SKU", accessor: "sku", sortable: true, width: 104, cell: (p) => <span className="font-mono text-[12.5px] text-muted-foreground">{p.sku}</span> },
      {
        id: "actions",
        header: <span className="sr-only">Actions</span>,
        label: "Actions",
        hideable: false,
        searchable: false,
        align: "end",
        width: 56,
        cell: (p) => {
          const items: MenuItem[] = [
            { id: "edit", label: "Edit", icon: glyph(ICON.edit) },
            { id: "stock", label: "Adjust stock", icon: glyph(ICON.products) },
            p.status === "Archived" ? { id: "restore", label: "Restore as draft", icon: glyph(ICON.restore) } : { id: "archive", label: "Archive", icon: glyph(ICON.archive), danger: true },
          ];
          return (
            // The menu's clicks (and those of its panel, through React's tree) never reach the row.
            <span onClick={(e) => e.stopPropagation()} className="inline-flex">
              <Menu
                aria-label={`Actions for ${p.name}`}
                align="end"
                items={items}
                onSelect={(item) => {
                  if (item.id === "edit") onEdit(p.id);
                  else if (item.id === "stock") onEdit(p.id, "stock");
                  else if (item.id === "archive") {
                    onArchive([p.id]);
                    setSelected((s) => s.filter((id) => id !== p.id));
                  } else onRestore(p.id);
                }}
                trigger={<Button variant="ghost" size="sm" aria-label={`Actions for ${p.name}`} icon={glyph(ICON.more, "[stroke-width:2.4]")} />}
              />
            </span>
          );
        },
      },
    ],
    [sold, onEdit, onArchive, onRestore],
  );

  const exportCsv = (list: Product[], name: string) =>
    downloadCsv(name, [["SKU", "Name", "Category", "Price (USD)", "Stock", "Sold, 30 days", "Status"], ...list.map((p) => [p.sku, p.name, p.category, p.price.toFixed(2), p.stock, sold.get(p.id) ?? 0, p.status])]);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Products" description={`${counts.active} active ${counts.active === 1 ? "product" : "products"}, ${low} low on stock (${LOW_STOCK} units or fewer).`}>
        <Button variant="secondary" size="sm" icon={glyph(ICON.download)} onClick={() => exportCsv(products.filter(rowFilter), "halden-products.csv")}>
          Export
        </Button>
        <Button size="sm" icon={glyph(ICON.plus)} onClick={onAdd}>
          Add product
        </Button>
      </PageHeader>
      <div className="flex flex-col gap-4">
        <div className="shadow-[inset_0_-1px_0_var(--border)]">
          <Tabs
            value={tab}
            onValueChange={(v) => {
              setSelected([]);
              onTabChange(v as ProductTab);
            }}
            variant="underline"
          >
            <TabsList aria-label="Product views" flush>
              {TABS.map((t) => (
                <TabsTrigger key={t.id} value={t.id} badge={<Badge size="sm" shape="pill">{counts[t.id]}</Badge>}>
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
        <DataTable
          aria-label="Products"
          rows={products}
          rowFilter={rowFilter}
          columns={columns}
          getRowId={(p) => p.id}
          defaultSort={[{ id: "name", desc: false }]}
          selectable
          selected={selected}
          onSelectedChange={setSelected}
          filterBar
          controls={!compact}
          defaultDensity="comfortable"
          pageSize={25}
          bulkNoun={["product", "products"]}
          bulkActions={({ ids, rows, clear }) => (
            <>
              <Button size="sm" variant="secondary" icon={glyph(ICON.download)} onClick={() => exportCsv(rows, `halden-products-${rows.length}.csv`)}>
                Export CSV
              </Button>
              <Button
                size="sm"
                variant="destructive"
                icon={glyph(ICON.archive)}
                disabled={rows.every((p) => p.status === "Archived")}
                onClick={() => {
                  archive(ids);
                  clear();
                }}
              >
                Archive
              </Button>
            </>
          )}
          onRowClick={(p) => onEdit(p.id)}
          rowClassName={(p) => (fresh.has(p.id) ? "bg-[color-mix(in_srgb,var(--chart-1)_6%,transparent)]" : undefined)}
          empty={
            <span className="flex flex-col items-center gap-3">
              No products match.
              {tab !== "archived" && (
                <Button size="sm" variant="secondary" icon={glyph(ICON.plus)} onClick={onAdd}>
                  Add product
                </Button>
              )}
            </span>
          }
        />
      </div>
    </div>
  );
}

/* ── The product sheet ── */

export interface ProductDraft {
  name: string;
  category: Category;
  price: number;
  stock: number;
  status: ProductStatus;
}

interface Values {
  name: string;
  category: string;
  price: string;
  stock: string;
  status: string;
}
type Field = keyof Values;

const FIELDS: Field[] = ["name", "category", "price", "stock", "status"];

function validate(v: Values, taken: string[]): Partial<Record<Field, string>> {
  const e: Partial<Record<Field, string>> = {};
  const name = v.name.trim();
  if (!name) e.name = "Give the product a name.";
  else if (name.length > 60) e.name = `Keep the name to 60 characters (now ${name.length}).`;
  else if (taken.includes(name.toLowerCase())) e.name = "Another product already has this name.";
  if (!v.category) e.category = "Choose a category.";
  const price = v.price.trim().replace(/^\$/, "").replace(/,/g, "");
  if (!price) e.price = "Enter a price.";
  else if (!/^\d+(\.\d{1,2})?$/.test(price)) e.price = "Use a number with up to two decimals, like 24.50.";
  else if (Number(price) <= 0) e.price = "The price must be more than $0.";
  else if (Number(price) > 10_000) e.price = "The price can be at most $10,000.";
  const stock = v.stock.trim().replace(/,/g, "");
  if (!stock) e.stock = "Enter the units in stock (0 is fine).";
  else if (!/^\d+$/.test(stock)) e.stock = "Use a whole number, 0 or more.";
  else if (Number(stock) > 99_999) e.stock = "Stock can be at most 99,999.";
  return e;
}

export interface ProductSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The product to edit, or null to add one. */
  product: Product | null;
  /** Opens with the stock field focused and selected. */
  focus?: "stock";
  products: Product[];
  /** The SKU a new product in this category gets. */
  nextSku: (c: Category) => string;
  compact: boolean;
  onCreate: (draft: ProductDraft) => void;
  onSave: (id: string, draft: ProductDraft) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
}

/** The sheet. Its form remounts on every open (give it a fresh `key`), so it always starts from the product. */
export function ProductSheet({ open, onOpenChange, product, focus, products, nextSku, compact, onCreate, onSave, onArchive, onRestore }: ProductSheetProps) {
  const formId = useId();
  const ids = { name: useId(), category: useId(), price: useId(), stock: useId(), status: useId() };
  const [values, setValues] = useState<Values>(() =>
    product ? { name: product.name, category: product.category, price: product.price.toFixed(2), stock: String(product.stock), status: product.status } : { name: "", category: "", price: "", stock: "", status: "Active" },
  );
  const [touched, setTouched] = useState<Set<Field>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const taken = useMemo(() => products.filter((p) => p.id !== product?.id && p.status !== "Archived").map((p) => p.name.toLowerCase()), [products, product]);
  const errors = validate(values, taken);
  const shown = (f: Field) => (submitted || touched.has(f) ? errors[f] : undefined);
  const set = (f: Field) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [f]: e.target.value }));
  const blur = (f: Field) => () => setTouched((t) => (t.has(f) ? t : new Set(t).add(f)));

  const category = (values.category || product?.category || "Kitchen") as Category;
  const preview = product && product.category === category ? product : { kind: CATEGORY_KIND[category], tint: CATEGORY_TINT[category] };
  const sku = product?.sku ?? (values.category ? nextSku(values.category as Category) : null);
  const statusOptions = product?.status === "Archived" ? ["Active", "Draft", "Archived"] : ["Active", "Draft"];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const first = FIELDS.find((f) => errors[f]);
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`#${CSS.escape(ids[first])}`)?.focus();
      return;
    }
    const draft: ProductDraft = {
      name: values.name.trim(),
      category: values.category as Category,
      price: Number(values.price.trim().replace(/^\$/, "").replace(/,/g, "")),
      stock: Number(values.stock.trim().replace(/,/g, "")),
      status: values.status as ProductStatus,
    };
    if (product) onSave(product.id, draft);
    else onCreate(draft);
  };

  const err = (f: Field) => {
    const m = shown(f);
    return m ? (
      <p id={`${ids[f]}-error`} className="text-[12.5px] text-red-600 dark:text-red-400">
        {m}
      </p>
    ) : null;
  };
  /** The error when it shows, else the hint: the text under the field is always the one it is described by. */
  const describe = (f: Field, hint?: string) => (shown(f) ? `${ids[f]}-error` : hint);

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      side={compact ? "bottom" : "right"}
      size="lg"
      title={product ? `Edit ${product.name}` : "Add product"}
      description={product ? "Changes show in the store as soon as you save." : "Fill in the basics; you can change any of it later."}
      onOpen={(dialog) => {
        const el = dialog.querySelector<HTMLInputElement>(`#${CSS.escape(focus === "stock" ? ids.stock : ids.name)}`);
        el?.focus();
        if (focus === "stock") el?.select();
      }}
      footer={
        <div className="flex w-full flex-wrap items-center gap-2">
          {product &&
            (product.status === "Archived" ? (
              <Button variant="secondary" size="sm" icon={glyph(ICON.restore)} onClick={() => onRestore(product.id)}>
                Restore as draft
              </Button>
            ) : (
              <Button variant="destructive" size="sm" icon={glyph(ICON.archive)} onClick={() => onArchive(product.id)}>
                Archive
              </Button>
            ))}
          <span className="flex-1" />
          <Button variant="secondary" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="sm" type="submit" form={formId}>
            {product ? "Save changes" : "Add product"}
          </Button>
        </div>
      }
    >
      <form id={formId} ref={formRef} noValidate onSubmit={submit} className="flex flex-col gap-5 pt-1 pb-3">
        <div className="flex items-center gap-3 rounded-xl border bg-muted/30 p-3">
          <ProductThumb product={preview} size={52} />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-[13.5px] font-medium">{values.name.trim() || "New product"}</span>
            <span className="text-[12.5px] text-muted-foreground">
              {sku ? (
                <>
                  SKU <span className="font-mono text-foreground">{sku}</span>
                  {product ? "" : ", assigned on save"}
                </>
              ) : (
                "The SKU and the thumbnail follow the category."
              )}
            </span>
          </div>
        </div>

        <FieldRow label="Name" htmlFor={ids.name} error={err("name")}>
          <Input id={ids.name} value={values.name} onChange={set("name")} onBlur={blur("name")} invalid={!!shown("name")} aria-describedby={describe("name")} maxLength={80} autoComplete="off" placeholder="e.g. Stoneware bowl" />
        </FieldRow>

        <div className="grid gap-5 sm:grid-cols-2">
          <FieldRow label="Category" htmlFor={ids.category} error={err("category")}>
            <Select id={ids.category} value={values.category} onChange={set("category")} onBlur={blur("category")} invalid={!!shown("category")} aria-describedby={describe("category")} placeholder="Choose…" options={[...CATEGORIES]} />
          </FieldRow>
          <FieldRow label="Status" htmlFor={ids.status} error={err("status")} hint={<span id={`${ids.status}-hint`}>Drafts are hidden from the store.</span>}>
            <Select id={ids.status} value={values.status} onChange={set("status")} aria-describedby={`${ids.status}-hint`} options={statusOptions} />
          </FieldRow>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <FieldRow label="Price" htmlFor={ids.price} error={err("price")}>
            <Input id={ids.price} value={values.price} onChange={set("price")} onBlur={blur("price")} invalid={!!shown("price")} aria-describedby={describe("price")} inputMode="decimal" prefix="$" suffix="USD" placeholder="0.00" autoComplete="off" />
          </FieldRow>
          <FieldRow label="Stock" htmlFor={ids.stock} error={err("stock")} hint={<span id={`${ids.stock}-hint`}>Low at {LOW_STOCK} units or fewer.</span>}>
            <Input id={ids.stock} value={values.stock} onChange={set("stock")} onBlur={blur("stock")} invalid={!!shown("stock")} aria-describedby={describe("stock", `${ids.stock}-hint`)} inputMode="numeric" suffix="units" placeholder="0" autoComplete="off" />
          </FieldRow>
        </div>
      </form>
    </Sheet>
  );
}

function FieldRow({ label, htmlFor, error, hint, children }: { label: string; htmlFor: string; error: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-[13px] font-medium">
        {label}
      </label>
      {children}
      {error ?? (hint && <p className="text-[12.5px] text-muted-foreground">{hint}</p>)}
    </div>
  );
}
