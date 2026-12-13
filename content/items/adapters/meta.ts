import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "adapters",
  title: "Adapters",
  description: "Turn what your agent SDK streams into run events, so every some-uiux view shows the live run: the event model, a stream to the browser, and decisions back to the server.",
  section: "Docs",
  category: "",
  usedFor: [],
  examples: [],
  registry: [],
  props: [],
  handles: [],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "The event model",
      paragraphs: [
        "Every view reads one [run store](/docs/run). An adapter's only job is to turn what your agent SDK streams into run events: `actor` for each agent and tool, `span.start` / `span.end` for each call, `task.start` / `task.end` for larger steps, and `approval.request` when the agent asks before it acts. Decisions made in the browser come back as `approval.resolve`."
      ]
    },
    {
      title: "What ships",
      paragraphs: [
        "Wiring for each SDK: [Claude Agent SDK](/docs/adapter-claude-agent-sdk), [Vercel AI SDK](/docs/adapter-ai-sdk), [OpenAI Agents](/docs/adapter-openai-agents)."
      ]
    },
    {
      title: "Stream to the browser",
      paragraphs: [
        "Every adapter turns SDK messages into run events on the server. `adapter-stream` carries them to the browser: the server writes one event per line, the client reads them into a run, and decisions made in the browser go back with `forwardDecisions`.",
        "TSX Copy",
        "// Browser: read a stream of run events into a run, and send Allow / Deny back.",
        "import { useEffect } from \"react\";",
        "import { useAgentRun } from \"@/lib/some-uiux/run\";",
        "import { connectEventStream, forwardDecisions } from \"@/lib/some-uiux/adapters/stream\";",
        "import { AgentGraph } from \"@/components/ui/some-uiux/agent-graph/agent-graph\";",
        "export function LiveRun({ runId }: { runId: string }) {",
        "const run = useAgentRun();",
        "useEffect(() => {",
        "const ctrl = new AbortController();",
        "void connectEventStream(run, `/api/runs/${runId}/events`, { signal: ctrl.signal });",
        "const stop = forwardDecisions(run, `/api/runs/${runId}/decisions`);",
        "return () => {",
        "ctrl.abort();",
        "stop();",
        "};",
        "}, [run, runId]);",
        "return <AgentGraph run={run} />;",
        "}",
      ]
    }
  ],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
