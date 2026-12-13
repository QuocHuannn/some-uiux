import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "model-arena",
  title: "Model Arena",
  description: "Two to four models answer one prompt side by side, streaming with latency, tokens and cost. Vote blind, see who wrote what, and keep score across rounds.",
  section: "Blocks",
  category: "Chat",
  usedFor: [],
  examples: [
    {
      title: "Model Arena",
      controls: [
        "Models",
        "2 3 4"
      ],
      registry: [
        "model-arena"
      ],
    }
  ],
  registry: [
    "model-arena"
  ],
  props: [
    {
      rows: [
        {
          name: "prompt",
          type: "ReactNode",
          description: "The prompt every model answers."
        },
        {
          name: "entries",
          type: "ArenaEntry[]",
          description: "2 to 4: { id, model, text, ttftMs?, tokensPerSec?, usdPerMTok? } when simulating; with simulate=false also status, latencyMs, tokens, costUsd."
        },
        {
          name: "simulate",
          type: "boolean",
          default: "true",
          description: "Play each answer out on its own clock. false: you stream the text and stats."
        },
        {
          name: "blind / defaultBlind / onBlindChange",
          type: "boolean",
          default: "true",
          description: "Hide model names until a vote."
        },
        {
          name: "vote / onVote",
          type: "ArenaVote | null",
          default: "null",
          description: "{ kind: \"best\", id } | { kind: \"tie\" } | { kind: \"bad\" }. Voting is open once every answer is in."
        },
        {
          name: "onRunAgain",
          type: "() => void",
          description: "Shows Run again. Shuffle the entries (shuffle(items, seed) is exported) and pass the new round."
        },
        {
          name: "rounds",
          type: "ArenaRound[]",
          default: "[]",
          description: "{ models, vote } per round for the leaderboard: a best vote is a win for one and a loss for the others; tie and bad count as ties."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Stop the simulated clock."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Letting people compare two to four models on the same prompt, blind, and vote for the better answer.",
    "Picking a default model for a feature from real prompts, with latency and cost next to quality.",
    "Collecting preference data across rounds and showing a running leaderboard."
  ],
  whenNotToUse: [
    "Scoring many cases automatically against expected answers: use [Eval Suite](/docs/eval-suite).",
    "Choosing which model to use for the next message: use [Model Picker](/docs/model-picker).",
    "Showing a single answer with its sources: use [AI Answer](/docs/ai-answer)."
  ]
};

export default meta;
