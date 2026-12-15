import type { ModelCardBenchmark, ModelCardModel } from "@/components/ui/some-uiux/model-card/model-card";

/** Neutral geometric marks for the invented providers. They follow the text colour. */
function Mark({ shape }: { shape: "ring" | "kite" | "bars" | "dot" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {shape === "ring" && <path fillRule="evenodd" d="M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zm0 4.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z" />}
      {shape === "kite" && <path d="M12 2.5l7 9.5-7 9.5-7-9.5z" />}
      {shape === "bars" && <path d="M4 15h3.5v5H4zM10.25 9h3.5v11h-3.5zM16.5 4H20v16h-3.5z" />}
      {shape === "dot" && <path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z" />}
    </svg>
  );
}

export const BENCHMARKS: ModelCardBenchmark[] = [
  { id: "code-fix", name: "PatchBench Verified", shortName: "PatchBench", description: "real repository bugs fixed end to end" },
  { id: "sci-qa", name: "Lab Questions Hard", shortName: "LabQ", description: "graduate level science questions" },
  { id: "shell", name: "Shell Tasks 2", shortName: "Shell", description: "multi-step terminal tasks" },
];

export const MODELS: ModelCardModel[] = [
  {
    id: "lumen-4-pro",
    name: "Lumen 4 Pro",
    provider: "Northwind Labs",
    mark: <span className="text-primary"><Mark shape="dot" /></span>,
    summary: "The deepest Lumen model, for long agent runs, large refactors and careful research.",
    contextWindow: 1_200_000,
    maxOutput: 128_000,
    modalities: ["text", "image", "pdf", "tools", "reasoning"],
    knowledgeCutoff: "2026-04",
    pricing: { input: 6, output: 30, cachedInput: 0.6 },
    scores: { "code-fix": 81.4, "sci-qa": 86.2, shell: 61.8 },
  },
  {
    id: "atlas-prime-3",
    name: "Atlas Prime 3",
    provider: "Atlas Systems",
    mark: <span className="text-foreground"><Mark shape="ring" /></span>,
    summary: "A fast generalist with native audio and video input, tuned for assistants at scale.",
    modalities: ["text", "image", "pdf", "audio", "video", "tools"],
    contextWindow: 2_000_000,
    maxOutput: 64_000,
    knowledgeCutoff: "2026-01",
    pricing: { input: 2.5, output: 12, cachedInput: 0.25 },
    scores: { "code-fix": 74.9, "sci-qa": 83.7, shell: 52.3 },
  },
  {
    id: "kestrel-k2-max",
    name: "Kestrel K2 Max",
    provider: "Kestrel",
    mark: <span className="text-muted-foreground"><Mark shape="kite" /></span>,
    summary: "Strong reasoning at a low price, with a smaller window and text only input.",
    modalities: ["text", "tools", "reasoning"],
    contextWindow: 256_000,
    maxOutput: 32_000,
    knowledgeCutoff: "2025-11",
    pricing: { input: 0.9, output: 3.6 },
    scores: { "code-fix": 69.2, "sci-qa": 84.9, shell: 47.5 },
  },
  {
    id: "corvid-r1",
    name: "Corvid R1",
    provider: "Corvid Research",
    mark: <span className="text-foreground"><Mark shape="bars" /></span>,
    summary: "An open-weight model you can host yourself, good at code and structured output.",
    modalities: ["text", "image", "tools"],
    contextWindow: 400_000,
    maxOutput: 48_000,
    knowledgeCutoff: "2026-02",
    pricing: { input: 1.2, output: 4.8, cachedInput: 0.12 },
    scores: { "code-fix": 77.6, "sci-qa": 79.1, shell: 55.0 },
  },
];

/** A model with gaps in its listing and a very long name, for the edge cases. */
export const SPARSE: ModelCardModel = {
  id: "northwind-internal-experimental-long-context-preview-2026-06",
  name: "Northwind Experimental Long Context Preview",
  provider: "Northwind Labs, research preview",
  summary: "An early preview with unusually long context. Pricing and most benchmarks are not published yet, so the card shows what is missing instead of hiding rows, and the summary runs long on purpose to show the clamp.",
  modalities: ["text"],
  contextWindow: 4_000_000,
  knowledgeCutoff: "Rolling",
  scores: { "sci-qa": 71.0 },
};
