"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { WebSearchProgress, type SearchPhase, type SearchQuery, type SearchSource } from "@/components/ui/some-uiux/web-search-progress/web-search-progress";
import { ChatMessage } from "@/components/ui/some-uiux/chat-thread/chat-thread";
import { MarkdownStream } from "@/components/ui/some-uiux/markdown-stream/markdown-stream";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Web Search Progress";
export const flush = true;

const QUERIES: SearchQuery[] = [
  { id: "q1", text: "heat pump efficiency below freezing", results: 9 },
  { id: "q2", text: "cold climate heat pump COP field study", results: 7 },
  { id: "q3", text: "heat pump vs gas furnace running cost 2026", results: 8 },
];

const SOURCES: (Omit<SearchSource, "status"> & { skip?: string })[] = [
  { id: "s1", title: "Field results from 40 homes through a cold winter", url: "https://energy-lab.example.org/reports/cold-climate-field-study" },
  { id: "s2", title: "How heat pumps keep working at −20 °C", url: "https://www.buildingscience.example.com/articles/low-temp-heat-pumps" },
  { id: "s3", title: "Running-cost calculator: heat pump or gas", url: "https://homecosts.example.net/calculators/heating" },
  { id: "s4", title: "Seasonal performance factors, explained", url: "https://docs.hvac-guide.example.com/spf" },
  { id: "s5", title: "Utility rebate programs by region", url: "https://rebates.example.org/heat-pumps", skip: "duplicate" },
  { id: "s6", title: "Defrost cycles and what they cost you", url: "https://www.coldclimate.example.com/defrost" },
  { id: "s7", title: "Ten-year survey of owner satisfaction", url: "https://survey.example.org/heat-pump-owners-2026", skip: "paywall" },
  { id: "s8", title: "Sizing a heat pump for an old house", url: "https://retrofit.example.com/guides/sizing" },
];

const ANSWER = `Yes, for most homes. Modern cold-climate heat pumps still deliver **2 to 3 units of heat per unit of electricity at −15 °C**, and keep running down to about −25 °C [1][2]. Below that a backup heater takes over.

Running costs depend on your electricity and gas prices: at typical 2026 rates a heat pump is **20–35% cheaper** to run than a gas furnace [3].`;

const TOKENS = ANSWER.match(/\s+|[^\s]{1,5}/g) ?? [];

export default function WebSearchProgressExample() {
  const [phase, setPhase] = useState<SearchPhase>("searching");
  const [queries, setQueries] = useState<SearchQuery[]>([]);
  const [sources, setSources] = useState<SearchSource[]>([]);
  const [n, setN] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const run = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current.length = 0;
    setN(0);
    const done = SOURCES.map((s) => ({ id: s.id, title: s.title, url: s.url, note: s.skip, status: (s.skip ? "skipped" : "read") as SearchSource["status"] }));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setQueries(QUERIES);
      setSources(done);
      setPhase("done");
      setN(TOKENS.length);
      return;
    }
    let t = 0;
    const at = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, (t += ms)));
    setPhase("searching");
    setQueries([]);
    setSources([]);
    QUERIES.forEach((q) => at(500, () => setQueries((qs) => [...qs, { ...q, results: undefined }])));
    QUERIES.forEach((q) => at(400, () => setQueries((qs) => qs.map((x) => (x.id === q.id ? q : x)))));
    SOURCES.forEach((s) => at(220, () => setSources((ss) => [...ss, { id: s.id, title: s.title, url: s.url, status: "found" }])));
    at(300, () => setPhase("reading"));
    SOURCES.forEach((s) => {
      at(200, () => setSources((ss) => ss.map((x) => (x.id === s.id ? { ...x, status: s.skip ? "skipped" : "reading", note: s.skip } : x))));
      if (!s.skip) at(550, () => setSources((ss) => ss.map((x) => (x.id === s.id ? { ...x, status: "read" } : x))));
    });
    at(400, () => setPhase("done"));
    TOKENS.forEach((_, i) => at(35, () => setN(i + 1)));
  }, []);

  useEffect(() => {
    // The search starts on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    run();
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, [run]);

  return (
    <div className="flex justify-center px-4 py-10">
      <div className="flex w-full max-w-[600px] flex-col gap-4 rounded-2xl border bg-card p-4">
        <ChatMessage role="user">Do heat pumps still make sense in a cold climate?</ChatMessage>
        <div className="flex flex-col gap-2">
          <WebSearchProgress phase={phase} queries={queries} sources={sources} elapsedMs={9400} />
          {n > 0 && <MarkdownStream text={TOKENS.slice(0, n).join("")} streaming={n < TOKENS.length} caret={n < TOKENS.length} />}
        </div>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={run}>
            Search again
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
