"use client";

import { useEffect, useRef, useState } from "react";
import { KnowledgeBase, sampleEmbeddingModels, type KnowledgeSource, type RetrievalHit } from "@/components/ui/some-uiux/knowledge-base/knowledge-base";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own retriever";

const SOURCES: KnowledgeSource[] = [
  { id: "menu", name: "Spring menu and allergens.pdf", kind: "pdf", pages: 6, chunks: 22, tokens: 8900, status: "indexed" },
  { id: "booking", name: "Group bookings", kind: "page", pages: 2, chunks: 7, tokens: 2300, status: "indexed" },
  { id: "suppliers", name: "Supplier price list", kind: "doc", pages: 11, chunks: 0, tokens: 0, status: "failed", failedStep: "embed", error: "The embedding service returned 429 Too Many Requests after 40 of 61 chunks." },
];

const CANDIDATES: RetrievalHit[] = [
  { id: "m4", sourceId: "menu", location: "p. 3", text: "The walnut tart contains tree nuts and gluten. Ask for the poached pear instead if you need a nut-free dessert.", similarity: 0.71, relevance: 0.93, before: "Desserts change with the season.", after: "Sorbets are made without dairy." },
  { id: "m2", sourceId: "menu", location: "p. 2", text: "Every dish marked with a leaf is vegetarian; dishes marked with two leaves are vegan.", similarity: 0.78, relevance: 0.41 },
  { id: "g1", sourceId: "booking", location: "Allergies", text: "For groups of eight or more, send allergies two days ahead so the kitchen can prepare separate plates.", similarity: 0.74, relevance: 0.82 },
  { id: "m7", sourceId: "menu", location: "p. 5", text: "Nut oils are not used in the fryer, but the kitchen handles nuts every day.", similarity: 0.62, relevance: 0.77 },
  { id: "m1", sourceId: "menu", location: "p. 1", text: "Spring menu, served from March to May.", similarity: 0.66, relevance: 0.12 },
];

export default function KnowledgeBaseOwnRetriever() {
  const [next, setNext] = useState("fail");
  const nextRef = useRef(next);
  useEffect(() => {
    nextRef.current = next;
  }, [next]);
  const [sources, setSources] = useState(SOURCES);
  const [log, setLog] = useState("Nothing yet.");
  return (
    <>
      <KnowledgeBase
        className="mx-auto"
        title="Bistro questions"
        sources={sources}
        embeddingModels={sampleEmbeddingModels}
        defaultView="retrieval"
        suggestions={["Is the dessert safe for a nut allergy?", "Can a group of ten book the terrace?"]}
        defaultSettings={{ topK: 3 }}
        onSearch={async (query, settings) => {
          const { promise, resolve } = Promise.withResolvers<void>();
          setTimeout(resolve, 700);
          await promise;
          if (nextRef.current === "fail") {
            setNext("ok");
            throw new Error("The retriever took longer than 5 seconds.");
          }
          setLog(`onSearch: "${query}", top ${settings.topK}, rerank ${settings.rerank ? "on" : "off"}`);
          return CANDIDATES;
        }}
        onRetrySource={(sid) => {
          setLog(`onRetrySource: ${sid}`);
          setSources((list) => list.map((s) => (s.id === sid ? { ...s, status: "embed", progress: 0.65, error: undefined, failedStep: undefined } : s)));
        }}
        onAddSource={({ kind, file }) => setLog(`onAddSource: ${kind}${file ? `, ${file.name}` : ""}`)}
        onSettingsChange={(s) => setLog(`onSettingsChange: chunk ${s.chunkSize}, overlap ${s.overlap}, top ${s.topK}`)}
        onReindex={() => setLog("onReindex")}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next search">
            <SegmentedControl
              aria-label="Next search"
              size="sm"
              value={next}
              onValueChange={setNext}
              options={[
                { value: "fail", label: "Fails once" },
                { value: "ok", label: "Answers" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Last callback">
            <span className="text-[12.5px] text-muted-foreground">{log}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
