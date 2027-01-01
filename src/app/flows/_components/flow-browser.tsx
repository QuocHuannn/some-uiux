"use client";

import { useState } from "react";
import { groundVars } from "@/components/site/thing";
import { ThingPic } from "@/components/site/thing-pic";
import { NextLink } from "@/components/docs/next-link";
import { Choices } from "@/components/site/take-head";
import type { FlowEntry } from "../_lib/data";
import { FLOW_DOMAIN_LABEL, FLOW_DOMAINS, type FlowDomain } from "../_lib/spec";
import "@/components/templates/shelf.css";
import "../flows.css";

/** A flow on the shelf: its first screen (whole: a screen cut at its side reads as broken), its name, what it does, and its steps by name. */
export function FlowTile({ flow: { slug, item, title, description, steps, ground }, heading: Heading = "h2", first = false }: { flow: FlowEntry; heading?: "h2" | "h3"; first?: boolean }) {
  return (
    <li className="site-g shelf-tile flow-tile" style={groundVars(ground)}>
      <NextLink href={`/flows/${slug}`}>
        <span className="site-pic">
          <ThingPic thing={{ slug: item, n: 0, ground }} sizes="(min-width: 1700px) 24vw, (min-width: 1020px) 32vw, (min-width: 720px) 48vw, 96vw" first={first} />
        </span>
        <span className="shelf-cap">
          <Heading>{title}</Heading>
          <span className="shelf-say">{description}</span>
          <span className="flow-names">
            <b>{steps.length} steps:</b> {steps.map((s) => s.label).join(" → ")}
          </span>
        </span>
      </NextLink>
    </li>
  );
}

/** Every flow on the shelf, and a choice of what it is about. */
export function FlowBrowser({ flows }: { flows: FlowEntry[] }) {
  const [domain, setDomain] = useState<FlowDomain | "all">("all");
  const shown = domain === "all" ? flows : flows.filter((f) => f.domain === domain);
  return (
    <>
      <div className="flow-filters">
        <span aria-hidden="true">Show</span>
        <Choices
          label="Show"
          items={(["all", ...FLOW_DOMAINS.filter((d) => flows.some((f) => f.domain === d))] as const).map((d) => ({ id: d, title: `${d === "all" ? "All" : FLOW_DOMAIN_LABEL[d]} ${d === "all" ? flows.length : flows.filter((f) => f.domain === d).length}` }))}
          value={domain}
          onChange={setDomain}
        />
      </div>
      <p role="status" className="sr-only">
        {shown.length} flows
      </p>
      <ul className="shelf" aria-label="Flows">
        {shown.map((f, i) => (
          <FlowTile key={f.slug} flow={f} first={i < 3} />
        ))}
      </ul>
    </>
  );
}
