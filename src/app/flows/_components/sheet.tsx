"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { FlowEntry } from "../_lib/data";
import { FLOW_DOMAIN_LABEL, FLOW_DOMAINS, FLOW_STATE_LABEL, FLOW_STATES, type FlowDomain, type FlowState } from "../_lib/spec";
import { FilmStripLinks } from "./film-strip";

const pad2 = (n: number) => String(n).padStart(2, "0");
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid";
const CHIP = cn("inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[13px] whitespace-nowrap transition-[background-color,color,border-color] duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-10", FOCUS);
const ON = "border-foreground bg-foreground text-background";
const OFF = "bg-card text-muted-foreground hover:bg-muted hover:text-foreground";
const LABEL = "font-mono text-[10.5px] tracking-[0.1em] text-muted-foreground uppercase";

type Platform = "any" | "desktop" | "phone";

/** One row of the sheet: what the flow is, then its frames as a strip of links. */
function Row({ flow }: { flow: FlowEntry }) {
  return (
    <li className="grid gap-4 border-t py-6 md:grid-cols-[240px_minmax(0,1fr)] md:gap-8">
      <div className="flex min-w-0 flex-col gap-2">
        <p className={LABEL}>
          <span className="text-foreground tabular-nums">{pad2(flow.index)}</span> {FLOW_DOMAIN_LABEL[flow.domain]}
        </p>
        <h3 className="text-[19px] leading-6 font-semibold tracking-[-0.01em]">
          <Link href={`/flows/${flow.slug}`} className={cn("rounded-sm hover:underline hover:decoration-foreground/30 hover:underline-offset-4", FOCUS)}>
            {flow.title}
          </Link>
        </h3>
        <p className="text-[13px] leading-5 text-muted-foreground">{flow.blocks.map((b) => b.title).join(", ")}</p>
        <p className={cn(LABEL, "mt-1")}>
          {flow.steps.length} frames · {flow.states.length} states{flow.phone ? " · phone" : ""}
        </p>
      </div>
      <FilmStripLinks slug={flow.slug} item={flow.item} steps={flow.steps} />
    </li>
  );
}

/**
 * The sheet: every flow as a row, filtered by domain, words, the states it covers and its platform. Filters only narrow the list; the counts on the domain tabs ignore the tab itself.
 */
export function Sheet({ flows }: { flows: FlowEntry[] }) {
  const [domain, setDomain] = useState<FlowDomain | "all">("all");
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim().toLowerCase());
  const [states, setStates] = useState<FlowState[]>([]);
  const [platform, setPlatform] = useState<Platform>("any");
  const domains = FLOW_DOMAINS.filter((d) => flows.some((f) => f.domain === d));
  const usedStates = FLOW_STATES.filter((s) => flows.some((f) => f.states.includes(s)));

  // Everything but the domain tab: the tab counts are counted from this.
  const narrowed = useMemo(
    () =>
      flows.filter((f) => {
        if (q && ![f.title, f.description, ...f.blocks.map((b) => `${b.title} ${b.name}`), ...f.steps.map((s) => s.label)].join(" ").toLowerCase().includes(q)) return false;
        if (states.some((s) => !f.states.includes(s))) return false;
        if (platform === "phone" && !f.phone) return false;
        return true;
      }),
    [flows, q, states, platform],
  );
  const shown = domain === "all" ? narrowed : narrowed.filter((f) => f.domain === domain);
  const filtered = domain !== "all" || q || states.length > 0 || platform !== "any";
  const clear = () => {
    setDomain("all");
    setQuery("");
    setStates([]);
    setPlatform("any");
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Domain" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
            {(["all", ...domains] as const).map((d) => {
              const count = d === "all" ? narrowed.length : narrowed.filter((f) => f.domain === d).length;
              return (
                <button key={d} type="button" aria-pressed={domain === d} onClick={() => setDomain(d)} className={cn(CHIP, domain === d ? ON : OFF)}>
                  {d === "all" ? "All" : FLOW_DOMAIN_LABEL[d]}
                  <span className={cn("text-[11px] tabular-nums", domain === d ? "text-background/70" : "text-muted-foreground")}>{count}</span>
                </button>
              );
            })}
          </div>
          <label className="relative block w-full sm:w-64">
            <span className="sr-only">Search flows</span>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground">
              <circle cx="7" cy="7" r="4.5" />
              <path d="m10.5 10.5 3 3" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search flows, blocks, steps"
              className={cn("h-9 w-full rounded-full border bg-card pr-3 pl-8 text-[13.5px] placeholder:text-muted-foreground pointer-coarse:h-11", FOCUS)}
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div role="group" aria-labelledby="sheet-states" className="flex flex-wrap items-center gap-1.5">
            <span id="sheet-states" className={cn(LABEL, "mr-1")}>
              States
            </span>
            {usedStates.map((s) => {
              const on = states.includes(s);
              return (
                <button key={s} type="button" aria-pressed={on} onClick={() => setStates((x) => (on ? x.filter((y) => y !== s) : [...x, s]))} className={cn(CHIP, "h-7 px-2.5 text-[12.5px]", on ? ON : OFF)}>
                  {FLOW_STATE_LABEL[s]}
                </button>
              );
            })}
          </div>
          <div role="group" aria-labelledby="sheet-platform" className="flex items-center gap-1.5">
            <span id="sheet-platform" className={cn(LABEL, "mr-1")}>
              Platform
            </span>
            {(["any", "phone"] as const).map((p) => (
              <button key={p} type="button" aria-pressed={platform === p} onClick={() => setPlatform(p)} className={cn(CHIP, "h-7 px-2.5 text-[12.5px]", platform === p ? ON : OFF)}>
                {p === "any" ? "Any" : "Has a phone layout"}
              </button>
            ))}
          </div>
        </div>
        <p aria-live="polite" className={LABEL}>
          {shown.length} {shown.length === 1 ? "flow" : "flows"}
          {filtered && (
            <>
              {" · "}
              <button type="button" onClick={clear} className={cn("cursor-pointer rounded-sm text-foreground underline underline-offset-2", FOCUS)}>
                Clear filters
              </button>
            </>
          )}
        </p>
      </div>
      {shown.length > 0 ? (
        <ol className="border-b">
          {shown.map((f) => (
            <Row key={f.slug} flow={f} />
          ))}
        </ol>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-[16px] border border-dashed px-6 py-14 text-center">
          <p className="text-[15px] font-medium">No flow matches</p>
          <p className="text-[13.5px] text-muted-foreground">Try fewer filters or other words.</p>
          <button type="button" onClick={clear} className={cn(CHIP, OFF)}>
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
