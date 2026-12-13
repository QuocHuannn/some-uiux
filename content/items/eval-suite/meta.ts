import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "eval-suite",
  title: "Eval Suite",
  description: "Eval cases for an agent or a prompt, run against several models or prompt versions: pass rate and how it moved, a case by target grid, regressions marked, and the detail behind every failure.",
  section: "Blocks",
  category: "Operations",
  usedFor: [],
  examples: [
    {
      title: "Eval Suite",
      controls: [
        "Replay a run"
      ],
      registry: [
        "eval-suite"
      ],
    }
  ],
  registry: [
    "eval-suite"
  ],
  props: [
    {
      rows: [
        {
          name: "name",
          type: "string",
          description: "Suite name in the header."
        },
        {
          name: "cases",
          type: "EvalCase[]",
          description: "{ id, title, input, expected, assertion: \"exact\" | \"contains\" | \"regex\" | \"json-schema\" | \"judge\", tags? }."
        },
        {
          name: "targets",
          type: "EvalTarget[]",
          description: "Columns: { id, label, model?, note? }. The model name picks the logo; note is e.g. the prompt version."
        },
        {
          name: "results",
          type: "EvalResult[]",
          description: "{ caseId, targetId, status: \"queued\" | \"running\" | \"pass\" | \"fail\" | \"flaky\" | \"error\", score?, latencyMs?, output?, reason?, failedRange?, tokens?, costUsd?, history? }."
        },
        {
          name: "previous",
          type: "EvalResult[]",
          description: "The last run: gives the pass-rate delta and marks regressions (pass then, fail or error now)."
        },
        {
          name: "lastRun",
          type: "ReactNode",
          description: "e.g. \"12 min ago\"."
        },
        {
          name: "running / onRun",
          type: "boolean / () => void",
          default: "false",
          description: "Shows Run suite; while running it shows progress and missing cells read as queued."
        },
        {
          name: "shown / defaultShown / onShownChange",
          type: "string[]",
          default: "all",
          description: "Which targets show as columns (the model selector)."
        },
        {
          name: "filter / defaultFilter / onFilterChange",
          type: "\"all\" | \"failing\" | \"regressions\"",
          default: "\"all\"",
          description: "The filter."
        },
        {
          name: "selected / onSelectedChange",
          type: "string | null",
          default: "null",
          description: "The open cell, keyOf(caseId, targetId)."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Checking a prompt or model change against a fixed set of cases before it ships, and seeing what broke.",
    "Comparing models or prompt versions case by case, with score, latency and cost per answer.",
    "A CI or nightly eval report where regressions (passed last time, fail now) have to stand out."
  ],
  whenNotToUse: [
    "Comparing a few answers to one prompt by eye, with a vote: use [Model Arena](/docs/model-arena).",
    "Following one run step by step as it happens: use [Trace Waterfall](/docs/trace-waterfall).",
    "Spend against a budget or plan limit: use [Usage Meter](/docs/usage-meter)."
  ]
};

export default meta;
