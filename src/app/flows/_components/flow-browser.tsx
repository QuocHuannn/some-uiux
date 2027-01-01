"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import { Choices } from "@/components/kits/choices";
import { Icon } from "@/components/site/icons";
import type { FlowEntry } from "../_lib/data";
import { FLOW_DOMAIN_LABEL, FLOW_DOMAINS, FLOW_STATE_LABEL, FLOW_STATES, type FlowDomain, type FlowState } from "../_lib/spec";
import { FlowRow } from "./flow-row";

/** Every flow with its screens, narrowed by what it is about, by words, by the states it covers and by having a phone layout. */
export function FlowBrowser({ flows }: { flows: FlowEntry[] }) {
  const [domain, setDomain] = useState<FlowDomain | "all">("all");
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim().toLowerCase());
  const [states, setStates] = useState<FlowState[]>([]);
  const [phone, setPhone] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const domains = FLOW_DOMAINS.filter((d) => flows.some((f) => f.domain === d));
  const usedStates = FLOW_STATES.filter((s) => flows.some((f) => f.states.includes(s)));

  // Everything but the domain: the domains' counts are counted from this.
  const narrowed = useMemo(
    () =>
      flows.filter((f) => {
        if (q && ![f.title, f.description, ...f.blocks.map((b) => `${b.title} ${b.name}`), ...f.steps.map((s) => s.label)].join(" ").toLowerCase().includes(q)) return false;
        return states.every((s) => f.states.includes(s)) && (!phone || f.phone);
      }),
    [flows, q, states, phone],
  );
  const shown = domain === "all" ? narrowed : narrowed.filter((f) => f.domain === domain);
  const filtered = domain !== "all" || q !== "" || states.length > 0 || phone;
  const clear = () => {
    setDomain("all");
    setQuery("");
    setStates([]);
    setPhone(false);
    search.current?.focus({ preventScroll: true });
  };

  return (
    <>
      <div className="flow-filters">
        <div className="flow-slide">
          <Choices
            label="What the flow is about"
            choices={(["all", ...domains] as const).map((d) => ({ value: d, label: d === "all" ? "All flows" : FLOW_DOMAIN_LABEL[d], count: d === "all" ? narrowed.length : narrowed.filter((f) => f.domain === d).length }))}
            value={domain}
            onChange={setDomain}
          />
        </div>
        <label className="flow-find">
          <Icon name="search" />
          <span className="sr-only">Search flows</span>
          <input
            ref={search}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Escape" || !query) return;
              e.preventDefault();
              setQuery("");
            }}
            placeholder="Invite, receipt, approval…"
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <div role="group" aria-label="Screens it has" className="flow-slide flow-has">
          <span aria-hidden="true">With a screen for</span>
          {usedStates.map((s) => {
            const on = states.includes(s);
            return (
              <button key={s} type="button" aria-pressed={on} onClick={() => setStates((x) => (on ? x.filter((y) => y !== s) : [...x, s]))}>
                {FLOW_STATE_LABEL[s]}
              </button>
            );
          })}
          <button type="button" aria-pressed={phone} onClick={() => setPhone(!phone)}>
            A phone
          </button>
        </div>
      </div>
      <p role="status" className={filtered ? "flow-status" : "sr-only"}>
        {shown.length === 0 ? "No flow matches" : `${shown.length} ${shown.length === 1 ? "flow" : "flows"}`}
        {filtered && shown.length > 0 && (
          <button type="button" className="site-link" onClick={clear}>
            Clear filters
          </button>
        )}
      </p>
      {shown.length > 0 ? (
        <ol className="flow-list" aria-label="Flows">
          {shown.map((f, i) => (
            <li key={f.slug}>
              <FlowRow flow={f} first={i === 0} />
            </li>
          ))}
        </ol>
      ) : (
        <div className="flex flex-col items-start gap-4 pb-10">
          <p className="site-lead">Try fewer filters or other words.</p>
          <button type="button" className="site-btn" data-fill="" onClick={clear}>
            Clear filters
          </button>
        </div>
      )}
    </>
  );
}
