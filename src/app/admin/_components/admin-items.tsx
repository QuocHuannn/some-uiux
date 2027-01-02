"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { DataTable, type DataColumn } from "@/components/ui/some-uiux/data-table/data-table";
import { Progress } from "@/components/ui/some-uiux/progress";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SparkChart } from "@/components/ui/some-uiux/spark-chart/spark-chart";
import { loadSearchIndex } from "@/components/site/search-index";
import { CARD, LoadError, LoadingBlocks, RangeControl, Stat } from "./shared";
import { formatDate, KIND_LABEL, numberFmt, type ItemsReport, type ItemStat, type Range } from "./types";
import { useAdminData } from "./use-admin-data";

type Show = "all" | "copied" | "never";

interface Row {
  slug: string;
  title: string;
  category: string;
  stat: ItemStat | null;
}

/** The registry items (pages that install something), from the search index the site already publishes: what coverage is measured against. */
type Catalog = { pages: { slug: string; title: string; category: string }[] } | { error: string } | null;

/** Copies per item in the range, against the whole catalog: what people copy, and what nobody has. */
export function AdminItems({ range, onRangeChange }: { range: Range; onRangeChange: (range: Range) => void }) {
  const { data, error, reload } = useAdminData<ItemsReport>(`/items?days=${range}`);
  const [catalog, setCatalog] = useState<Catalog>(null);
  const [show, setShow] = useState<Show>("all");

  useEffect(() => {
    let live = true;
    loadSearchIndex().then(
      (index) => live && setCatalog({ pages: index.entries.filter((e) => e.install).map((e) => ({ slug: e.slug, title: e.title, category: e.category })) }),
      (e: Error) => live && setCatalog({ error: e.message }),
    );
    return () => {
      live = false;
    };
  }, []);

  const pages = catalog && "pages" in catalog ? catalog.pages : null;

  const rows = useMemo<Row[] | null>(() => {
    if (!data) return null;
    const stats = new Map(data.items.map((i) => [i.item, i]));
    const known = new Set<string>();
    const out: Row[] = (pages ?? []).map((p) => {
      known.add(p.slug);
      return { slug: p.slug, title: p.title, category: p.category, stat: stats.get(p.slug) ?? null };
    });
    // Copies of something the catalog no longer lists (a renamed page) still show.
    for (const i of data.items) if (!known.has(i.item)) out.push({ slug: i.item, title: i.item, category: "", stat: i });
    return out;
  }, [data, pages]);

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-[15px] font-medium">Items, last {range} days</h2>
      <RangeControl value={range} onChange={onRangeChange} />
    </div>
  );

  if (error)
    return (
      <div className="flex flex-col gap-3">
        {header}
        <LoadError what="items" error={error} retry={reload} />
      </div>
    );
  if (!data || !rows)
    return (
      <div className="flex flex-col gap-3">
        {header}
        <LoadingBlocks label="Loading items" cards={3} panels={0} />
      </div>
    );

  const copiedSlugs = new Set(data.items.map((i) => i.item));
  const copied = pages ? pages.filter((p) => copiedSlugs.has(p.slug)).length : null;
  const visible = rows.filter((r) => (show === "all" ? true : show === "copied" ? r.stat !== null : r.stat === null));
  const days = data.days;

  const columns: DataColumn<Row>[] = [
    {
      id: "item",
      header: "Item",
      accessor: (r) => `${r.title} ${r.slug}`,
      sortable: true,
      compare: (a, b) => a.title.localeCompare(b.title),
      hideable: false,
      cell: (r) => (
        <span className="flex min-w-0 flex-col">
          <a href={`/docs/${r.slug}`} className="truncate font-medium hover:underline">
            {r.title}
          </a>
          <span className="truncate text-[12px] text-muted-foreground">{r.category || r.slug}</span>
        </span>
      ),
    },
    { id: "copies", header: "Copies", accessor: (r) => r.stat?.copies ?? 0, sortable: true, align: "end", searchable: false },
    { id: "users", header: "People", label: "People with an account", accessor: (r) => r.stat?.users ?? 0, sortable: true, align: "end", searchable: false },
    {
      id: "lastCopied",
      header: "Last copied",
      accessor: (r) => r.stat?.lastCopied ?? "",
      sortable: true,
      searchable: false,
      cell: (r) => (r.stat ? <time dateTime={r.stat.lastCopied}>{formatDate(r.stat.lastCopied)}</time> : <span className="text-muted-foreground">Never</span>),
    },
    {
      id: "kinds",
      header: "Kinds",
      accessor: (r) => Object.keys(r.stat?.kinds ?? {}).join(" "),
      searchable: false,
      cell: (r) =>
        r.stat ? (
          <span className="flex flex-wrap gap-1">
            {Object.entries(r.stat.kinds).map(([k, n]) => (
              <Badge key={k} size="sm">
                {KIND_LABEL[k] ?? k} {n}
              </Badge>
            ))}
          </span>
        ) : null,
    },
    {
      id: "trend",
      header: "Per day",
      label: "Per day",
      searchable: false,
      width: 140,
      cell: (r) =>
        r.stat ? (
          <SparkChart
            type="bar"
            data={r.stat.perDay.map((count, i) => ({ day: String(i), count }))}
            x="day"
            series={[{ key: "count", label: "Copies" }]}
            label={`Copies of ${r.title} per day, last ${days} days`}
            formatX={(x) => (Number(x) === days - 1 ? "Today" : `${days - 1 - Number(x)} days ago`)}
            height={28}
            className="w-[120px]"
          />
        ) : null,
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      {header}
      <div className="grid gap-3 sm:grid-cols-3">
        <section className={`${CARD} min-w-0 sm:col-span-1`} aria-label="Catalog coverage">
          <p className="text-[12.5px] text-muted-foreground">Catalog coverage</p>
          {catalog && "error" in catalog ? (
            <p className="mt-1.5 text-[13px] text-muted-foreground">The catalog could not be read ({catalog.error}).</p>
          ) : copied === null || !pages ? (
            <p className="mt-1.5 text-[13px] text-muted-foreground">Reading the catalog…</p>
          ) : (
            <>
              <p className="mt-1.5 text-[15px] font-medium">
                {numberFmt.format(copied)} of {numberFmt.format(pages.length)} items copied at least once
              </p>
              <Progress aria-label="Items copied at least once" value={copied} max={Math.max(1, pages.length)} valueLabel="right" size="sm" className="mt-3" />
            </>
          )}
        </section>
        <Stat label="Copies" value={numberFmt.format(data.totalCopies)} note={`in the last ${days} days, prompts without an account included`} />
        <Stat label="Items copied" value={numberFmt.format(data.items.length)} note={`distinct, in the last ${days} days`} />
      </div>
      <DataTable
        rows={visible}
        columns={columns}
        getRowId={(r) => r.slug}
        title="Items"
        titleAs="h2"
        noun={["item", "items"]}
        defaultSort={[{ id: "copies", desc: true }]}
        pageSize={25}
        toolbar={
          <SegmentedControl
            size="sm"
            aria-label="Show items"
            value={show}
            onValueChange={(v) => setShow(v as Show)}
            options={[
              { value: "all", label: "All" },
              { value: "copied", label: "Copied" },
              { value: "never", label: "Never copied" },
            ]}
          />
        }
        empty={<p className="py-10 text-center text-muted-foreground">{show === "never" ? "Every item has been copied." : "No items match."}</p>}
      />
    </div>
  );
}
