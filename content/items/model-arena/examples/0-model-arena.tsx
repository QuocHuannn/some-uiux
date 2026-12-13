"use client";

import { useMemo, useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { ModelArena, shuffle, type ArenaEntry, type ArenaRound, type ArenaVote } from "@/components/ui/some-uiux/model-arena/model-arena";

export const title = "Model Arena";

const MODELS = [
  { model: "Atlas 5", ttftMs: 417, tokensPerSec: 57.3, usdPerMTok: 15 },
  { model: "Nova 5", ttftMs: 619, tokensPerSec: 47.4, usdPerMTok: 10 },
  { model: "Lumen 2 Pro", ttftMs: 383, tokensPerSec: 71, usdPerMTok: 10 },
  { model: "Gale Large", ttftMs: 300, tokensPerSec: 64, usdPerMTok: 6 },
];

const PROMPTS: { prompt: string; answers: string[] }[] = [
  {
    prompt: "In three sentences: why does an offline-first notes app need conflict resolution?",
    answers: [
      "Two devices can edit the same note while they are offline, so when they reconnect there are two versions and no single truth. Without a rule for merging them, the app either overwrites someone's work or keeps duplicates that pile up. Conflict resolution decides line by line what to keep, so nothing is lost and people only step in when both sides changed the same line.",
      "Offline edits happen in parallel. When devices sync, those edits can collide on the same note. A conflict resolution strategy (last writer wins, operational transforms or CRDTs) makes sure the merge is predictable and no data silently disappears.",
      "Because each device keeps its own copy while offline, changes made in two places have to be combined later. Conflict resolution is the set of rules that combines them. It keeps the app trustworthy: the note you see after sync is the sum of what everyone wrote.",
      "Offline-first means writes are accepted locally first. Two such writes to the same note conflict on sync. Resolving them automatically where possible, and asking the user otherwise, prevents lost edits and duplicate files.",
    ],
  },
  {
    prompt: "Write a one-line commit message for: retry failed sync requests with exponential backoff instead of a fixed 30 s delay.",
    answers: [
      "sync: retry failed requests with exponential backoff instead of a fixed 30 s delay",
      "Use exponential backoff for failed sync retries (was fixed 30s)",
      "fix(sync): switch retry delay from fixed 30s to exponential backoff",
      "Retry sync with exponential backoff",
    ],
  },
  {
    prompt: "A customer writes: \u201CYour app deleted my notes.\u201D Draft the first two sentences of the reply.",
    answers: [
      "I'm sorry, losing notes is the worst thing an app like ours can do, and I want to get them back for you. Deleted notes stay in Trash for 30 days, so could you check Settings, then Trash, while I look at your account's sync history?",
      "I'm really sorry to hear that your notes are missing. Let's work together to recover them right away.",
      "That sounds stressful, and I'm sorry. The good news is that notes usually aren't gone for good: they move to Trash for 30 days, and I can check your sync history too.",
      "Sorry about that. Please check Trash, where deleted notes stay for 30 days.",
    ],
  },
];

const START: ArenaRound[] = [
  { models: ["Atlas 5", "Nova 5"], vote: { kind: "best", id: "Atlas 5" } },
  { models: ["Lumen 2 Pro", "Nova 5"], vote: { kind: "tie" } },
  { models: ["Lumen 2 Pro", "Atlas 5"], vote: { kind: "best", id: "Lumen 2 Pro" } },
];

function build(promptIndex: number, count: number, seed: number): ArenaEntry[] {
  const p = PROMPTS[promptIndex % PROMPTS.length];
  const all = MODELS.map((m, i) => ({ id: m.model, text: p.answers[i], ...m }));
  const pool = all.slice(0, count);
  return seed ? shuffle(pool, seed) : pool;
}

export default function Example() {
  const [count, setCount] = useState<"2" | "3" | "4">("2");
  const [promptIndex, setPromptIndex] = useState(0);
  const [seed, setSeed] = useState(0);
  const [rounds, setRounds] = useState<ArenaRound[]>(START);
  const [vote, setVote] = useState<ArenaVote | null>(null);

  const entries = useMemo(() => build(promptIndex, Number(count), seed), [promptIndex, count, seed]);
  const reset = () => setVote(null);

  return (
    <>
      <ModelArena
        prompt={PROMPTS[promptIndex % PROMPTS.length].prompt}
        entries={entries}
        vote={vote}
        onVote={(v) => {
          setVote(v);
          setRounds((r) => [...r, { models: entries.map((e) => e.model), vote: v }]);
        }}
        onRunAgain={() => {
          setPromptIndex((i) => i + 1);
          setSeed((s) => s + 7);
          reset();
        }}
        rounds={rounds}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Models">
            <SegmentedControl
              aria-label="Models"
              size="sm"
              value={count}
              onValueChange={(v) => {
                setCount(v as "2" | "3" | "4");
                reset();
              }}
              options={["2", "3", "4"].map((k) => ({ value: k, label: k }))}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
