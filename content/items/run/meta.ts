import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "run",
  title: "Run store",
  description: "A tiny store that turns agent events into the snapshot every component reads. Create one per run and emit events into it from anywhere: a stream reader, a websocket handler, a trace exporter.",
  section: "Docs",
  category: "",
  usedFor: [],
  examples: [],
  registry: [],
  props: [
    {
      rows: [
        {
          name: "actor",
          type: "{ actor }",
          description: "Add an actor, or merge fields into the one with the same id."
        },
        {
          name: "actor.remove",
          type: "{ id }",
          description: "Remove an actor with its spans, links and approvals."
        },
        {
          name: "span.start",
          type: "{ id, from, to, summary?, input?, at? }",
          description: "A call begins. Shows as a streak, a running bar and a running card."
        },
        {
          name: "span.end",
          type: "{ id, outcome?, output?, error?, at? }",
          description: "The call returns. outcome defaults to \"success\"."
        },
        {
          name: "link",
          type: "{ from, to }",
          description: "Draw a permanent link before any call uses it."
        },
        {
          name: "approval.request",
          type: "{ id, actor, title, detail?, at? }",
          description: "An actor needs a human decision."
        },
        {
          name: "approval.resolve",
          type: "{ id, decision }",
          description: "\"approved\" or \"denied\". ApprovalPrompt emits this for you."
        },
        {
          name: "reset",
          type: "{}",
          description: "Start over."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "Create a run",
      paragraphs: [
        "TSX Copy",
        "import { useAgentRun, useAgentSnapshot } from \"@/lib/some-uiux/run\";",
        "const run = useAgentRun({ maxSpans: 500 });     // or createAgentRun() outside React",
        "const snapshot = useAgentSnapshot(run);         // { actors, spans, links, approvals }"
      ]
    },
    {
      title: "Events",
      paragraphs: [
        "actor",
        "`{ actor }`",
        "Add an actor, or merge fields into the one with the same id.",
        "actor.remove",
        "`{ id }`",
        "Remove an actor with its spans, links and approvals.",
        "span.start",
        "`{ id, from, to, summary?, input?, at? }`",
        "A call begins. Shows as a streak, a running bar and a running card.",
        "span.end",
        "`{ id, outcome?, output?, error?, at? }`",
        "The call returns. outcome defaults to \"success\".",
        "link",
        "`{ from, to }`",
        "Draw a permanent link before any call uses it.",
        "approval.request",
        "`{ id, actor, title, detail?, at? }`",
        "An actor needs a human decision.",
        "approval.resolve",
        "`{ id, decision }`",
        "\"approved\" or \"denied\". ApprovalPrompt emits this for you.",
        "reset",
        "`{}`",
        "Start over.",
        "Pass an array to `emit` to apply several events with a single re-render. Events without `at` use the current time."
      ]
    },
    {
      title: "Feeding it from a stream",
      paragraphs: [
        "TypeScript Copy",
        "// Map whatever your agent framework sends to some-uiux events.",
        "for await (const chunk of agentStream) {",
        "if (chunk.kind === \"tool-call\") {",
        "run.emit({ type: \"span.start\", id: chunk.callId, from: chunk.agent, to: chunk.tool, input: chunk.args });",
        "}",
        "if (chunk.kind === \"tool-result\") {",
        "run.emit({ type: \"span.end\", id: chunk.callId, outcome: chunk.error ? \"failure\" : \"success\",",
        "output: chunk.result, error: chunk.error });",
        "}",
        "}"
      ]
    },
    {
      title: "Without a store",
      paragraphs: [
        "Every component also takes plain data props (`actors`, `spans`, `links`, `approvals`) if you already keep that state somewhere else."
      ]
    }
  ],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
