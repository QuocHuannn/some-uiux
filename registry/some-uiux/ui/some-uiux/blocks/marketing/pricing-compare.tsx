"use client";

import { Fragment, useState, type ReactNode } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/some-uiux/accordion";
import { cn } from "@/lib/some-uiux/utils";
import { Check, HAIRLINE, InfoTip, PlanButton, accentStyle } from "./pricing-parts";
import { DEFAULT_ACCENT, faqId, rowIsSame, type CompareGroup, type CompareRow, type CompareValue, type ComparePlan, type FaqItem } from "./pricing-plans-utils";

export * from "./pricing-plans-utils";

const LABEL = "text-[11.5px] font-medium tracking-[0.06em] text-muted-foreground uppercase";

function Cell({ value }: { value: CompareValue }) {
  if (value === true) {
    return (
      <>
        <Check className="mx-auto size-4 text-[var(--su-pricing-accent)]" />
        <span className="sr-only">Included</span>
      </>
    );
  }
  if (value === false || value == null) {
    return (
      <>
        <span aria-hidden="true" className="mx-auto block h-px w-3 bg-[color-mix(in_srgb,var(--foreground)_25%,transparent)]" />
        <span className="sr-only">Not included</span>
      </>
    );
  }
  return <span className="font-medium tabular-nums">{value}</span>;
}

function RowLabel({ row, previewLabel, stacked }: { row: CompareRow; previewLabel: string; stacked?: boolean }) {
  return (
    <span className={cn(row.href && (stacked ? "flex flex-col items-start gap-x-3 gap-y-0.5" : "flex flex-col items-start gap-x-3 gap-y-0.5 @[720px]:flex-row @[720px]:flex-wrap @[720px]:items-center"))}>
      <span className="inline-flex items-center gap-1">
        {row.label}
        {row.tooltip != null && <InfoTip content={row.tooltip} />}
      </span>
      {row.href && (
        <a
          href={row.href}
          className="text-[12.5px] text-muted-foreground underline decoration-[color-mix(in_srgb,var(--foreground)_25%,transparent)] underline-offset-[3px] hover:text-foreground hover:decoration-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"
        >
          {previewLabel}
          <span className="sr-only">: {row.label}</span>
          <span aria-hidden="true"> →</span>
        </a>
      )}
    </span>
  );
}

export interface PricingCompareProps {
  plans: ComparePlan[];
  groups: CompareGroup[];
  accent?: string;
  /** Header offset under your top bar, px. */
  stickyTop?: number;
  /** A switch that hides rows that are the same everywhere. */
  differencesToggle?: boolean;
  /** Table caption, for screen readers. */
  caption?: string;
  /** Label of a row's `href` link. */
  previewLabel?: string;
  /** Below ~720px: one accordion item per plan, or a compact table (header buttons hide there). */
  narrow?: "accordion" | "table";
  className?: string;
}

/** A comparison table with a sticky plan header and a tinted featured column; an accordion per plan when narrow. */
export function PricingCompare({
  plans,
  groups,
  accent = DEFAULT_ACCENT,
  stickyTop = 0,
  differencesToggle = false,
  caption = "Compare plans",
  previewLabel = "Preview",
  narrow = "accordion",
  className,
}: PricingCompareProps) {
  const [onlyDiff, setOnlyDiff] = useState(false);
  // Until somebody opens or closes one, the featured plan is open.
  const [openPlan, setOpenPlan] = useState<string>();
  const shown = groups
    .map((g) => ({ ...g, rows: onlyDiff ? g.rows.filter((r) => !rowIsSame(r, plans)) : g.rows }))
    .filter((g) => g.rows.length > 0);
  const cols = plans.length + 1;
  const featuredId = plans.find((p) => p.featured)?.id;
  const tint = "bg-[color-mix(in_srgb,var(--su-pricing-accent)_5%,transparent)]";
  const stuck = "sticky z-[1] border-b bg-background";

  return (
    <div className={cn("@container w-full", className)} style={accentStyle(accent)}>
      {differencesToggle && (
        <label className="mb-4 inline-flex cursor-pointer items-center gap-2 text-[13px] text-muted-foreground select-none">
          <input type="checkbox" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} className="size-3.5 accent-[var(--su-pricing-accent)] dark:[color-scheme:dark]" />
          Show only differences
        </label>
      )}
      <div className={narrow === "table" ? "block" : "hidden @[720px]:block"}>
        <table className="w-full table-fixed border-separate border-spacing-0 text-[13.5px]">
          <caption className="sr-only">{caption}</caption>
          <colgroup>
            <col className="@[720px]:w-[34%]" />
            {plans.map((p) => (
              <col key={p.id} className="w-[4.75rem] @[400px]:w-[6.5rem] @[720px]:w-auto" />
            ))}
          </colgroup>
          <thead>
            <tr>
              <td className={cn(stuck, "align-bottom", HAIRLINE)} style={{ top: stickyTop }} />
              {plans.map((p) => (
                <th
                  key={p.id}
                  scope="col"
                  style={{ top: stickyTop }}
                  className={cn(stuck, "px-1.5 pt-4 pb-4 text-center align-bottom font-normal @[720px]:px-4 @[720px]:text-left", HAIRLINE, p.featured && "rounded-t-xl")}
                >
                  <div className={cn("flex flex-col gap-2.5 rounded-t-xl", p.featured && "relative")}>
                    {p.featured && <span aria-hidden="true" className="absolute inset-x-0 -top-4 h-px bg-linear-to-r from-transparent via-[var(--su-pricing-accent)] to-transparent" />}
                    <div>
                      <div className="text-[15px] font-semibold tracking-tight">{p.name}</div>
                      {p.price != null && <div className="mt-0.5 text-[12.5px] text-muted-foreground tabular-nums">{p.price}</div>}
                    </div>
                    {p.cta && (
                      <div className="hidden @[720px]:block">
                        <PlanButton cta={p.cta} featured={p.featured} size="sm" />
                      </div>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          {shown.map((g, gi) => (
            <tbody key={gi}>
              <tr>
                <th scope="colgroup" colSpan={cols} className={cn("pb-2 text-left", LABEL, gi === 0 ? "pt-5" : "pt-7")}>
                  {g.title}
                </th>
              </tr>
              {g.rows.map((r, ri) => (
                <tr key={ri} className="group/row">
                  <th scope="row" className={cn("border-b py-3 pr-2 text-left font-normal text-foreground/90 @[720px]:pr-4", HAIRLINE)}>
                    <RowLabel row={r} previewLabel={previewLabel} />
                  </th>
                  {plans.map((p) => (
                    <td key={p.id} className={cn("border-b px-1.5 py-3 text-center @[720px]:px-4", HAIRLINE, p.featured && tint)}>
                      <span className="sr-only">{p.name}: </span>
                      <Cell value={r.values[p.id]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      {narrow === "accordion" && (
        <div className="@[720px]:hidden">
          <Accordion value={openPlan ?? featuredId ?? ""} onValueChange={(v) => setOpenPlan(String(v))} className={cn("rounded-2xl border px-4", HAIRLINE)}>
            {plans.map((p) => (
              <AccordionItem key={p.id} value={p.id} className={cn("last:border-b-0", HAIRLINE)}>
                <AccordionTrigger>
                  <span className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
                    <span className="flex items-center gap-2">
                      {p.featured && <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--su-pricing-accent)]" />}
                      {p.name}
                    </span>
                    {p.price != null && <span className="text-[12.5px] font-normal text-muted-foreground tabular-nums">{p.price}</span>}
                  </span>
                </AccordionTrigger>
                <AccordionContent className="text-foreground">
                  <div className="flex flex-col gap-5">
                    {shown.map((g, gi) => (
                      <Fragment key={gi}>
                        <div>
                          <p id={`${p.id}-${gi}`} className={cn("mb-2", LABEL)}>
                            {g.title}
                          </p>
                          <dl aria-labelledby={`${p.id}-${gi}`} className="flex flex-col">
                            {g.rows.map((r, ri) => {
                              const v = r.values[p.id];
                              return (
                                <div key={ri} className={cn("flex items-center justify-between gap-3 border-b py-2 text-[13.5px] last:border-b-0", HAIRLINE, (v === false || v == null) && "text-muted-foreground")}>
                                  <dt>
                                    <RowLabel row={r} previewLabel={previewLabel} stacked />
                                  </dt>
                                  <dd className="w-16 flex-none text-right">
                                    <Cell value={v} />
                                  </dd>
                                </div>
                              );
                            })}
                          </dl>
                        </div>
                      </Fragment>
                    ))}
                    {p.cta && <PlanButton cta={p.cta} featured={p.featured} />}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      )}
    </div>
  );
}

export interface PricingFaqProps {
  items: FaqItem[];
  title?: ReactNode;
  description?: ReactNode;
  /** Ids of the questions that start open. */
  defaultOpen?: string[];
  className?: string;
}

/** Frequently asked questions on the Accordion (Up and Down move between questions). */
export function PricingFaq({ items, title, description, defaultOpen, className }: PricingFaqProps) {
  const multiple = (defaultOpen?.length ?? 0) > 1;
  const list = (
    <Accordion type={multiple ? "multiple" : "single"} defaultValue={multiple ? defaultOpen : defaultOpen?.[0]} className={cn("border-t", HAIRLINE)}>
      {items.map((it, i) => {
        const id = faqId(it, i);
        return (
          <AccordionItem key={id} value={id} className={HAIRLINE}>
            <AccordionTrigger>{it.question}</AccordionTrigger>
            <AccordionContent>{it.answer}</AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
  return (
    <section className={cn("@container w-full", className)}>
      {title != null || description != null ? (
        <div className="grid gap-6 @[720px]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @[720px]:gap-12">
          <div className="flex flex-col gap-2">
            {title != null && <h2 className="font-heading text-[22px] font-semibold tracking-[-0.02em]">{title}</h2>}
            {description != null && <p className="text-[14px] leading-relaxed text-muted-foreground">{description}</p>}
          </div>
          {list}
        </div>
      ) : (
        list
      )}
    </section>
  );
}

/** Short facts with a check, under a pricing headline. Facts only. */
export function PricingTrust({ items, accent, className }: { items: ReactNode[]; accent?: string; className?: string }) {
  return (
    <ul className={cn("flex flex-col gap-2 text-[13.5px] sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-6", className)} style={accent ? accentStyle(accent) : undefined}>
      {items.map((t, i) => (
        <li key={i} className="flex items-center gap-2">
          <Check className="size-3.5 text-foreground/80" />
          {t}
        </li>
      ))}
    </ul>
  );
}
