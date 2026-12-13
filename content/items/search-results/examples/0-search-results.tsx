"use client";

import { useMemo, useState } from "react";
import { SearchResults, type SearchResult } from "@/components/ui/some-uiux/blocks/content/search-results";
import { queryTerms } from "@/components/ui/some-uiux/blocks/content/content-utils";

export const title = "Search Results";
export const flush = true;

const DATA: SearchResult[] = [
  { id: "approvals", type: "blog", title: "Approvals that people actually read", excerpt: "Three rules for approval prompts: show the change, say what happens next, and make No as easy as Yes.", crumbs: ["Blog", "Design"], href: "#approvals" },
  { id: "approval-prompt", type: "docs", title: "Approval Prompt", excerpt: "Ask a human before an agent acts. Approve or deny, with a preview of the change and a reason.", crumbs: ["Docs", "Agents"], href: "#approval-prompt" },
  { id: "run-store", type: "docs", title: "Run store", excerpt: "One store fed with events. Every view reads the same run, so approvals, plans and traces stay in sync.", crumbs: ["Docs", "Getting started"], href: "#run-store" },
  { id: "agent-plan", type: "docs", title: "Agent Plan", excerpt: "The steps an agent intends to take, with an approval step before it runs.", crumbs: ["Docs", "Agents"], href: "#agent-plan" },
  { id: "agent-work", type: "blog", title: "Showing agent work while it happens", excerpt: "What we show instead of a spinner: plans, approvals and the cost so far.", crumbs: ["Blog", "Agents"], href: "#agent-work" },
  { id: "plans-changelog", type: "changelog", title: "Plans you can approve before a run", excerpt: "Agents show their plan first, then wait for your approval.", crumbs: ["Changelog", "v2.1.0"], href: "#plans" },
  { id: "trace", type: "docs", title: "Trace view", excerpt: "A waterfall of spans, with the slowest step in view first.", crumbs: ["Docs", "Agents"], href: "#trace" },
  { id: "tool-calls", type: "blog", title: "Streaming tool calls into a trace", excerpt: "Turning a stream of SDK events into spans you can read.", crumbs: ["Blog", "Engineering"], href: "#tool-calls" },
];

export default function SearchResultsExample() {
  const [query, setQuery] = useState("approval");
  const results = useMemo(() => {
    const terms = queryTerms(query);
    if (!terms.length) return [];
    return DATA.filter((r) => terms.every((t) => `${r.title} ${r.excerpt}`.toLowerCase().includes(t)));
  }, [query]);

  return (
    <div className="px-8 pt-10 pb-10">
      <SearchResults
        query={query}
        onQueryChange={setQuery}
        results={results}
        timeMs={11}
        pageSize={5}
        placeholder="Search docs and blog"
        suggestions={["approval", "agent plan", "trace"]}
        onSelect={() => {}}
      />
    </div>
  );
}
