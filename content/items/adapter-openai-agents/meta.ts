import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "adapter-openai-agents",
  title: "OpenAI Agents",
  description: "Map an OpenAI Agents SDK run to run events: agents, tool calls, handoffs and approvals.",
  section: "Docs",
  category: "",
  usedFor: [],
  examples: [],
  registry: [
    "adapter-openai-agents"
  ],
  props: [
    {
      rows: [
        {
          name: "createOpenAIAgentsAdapter(opts)",
          type: "{ run?, you?, youLabel?, prompt?, agents?, agentTools?, pricing?, now? }",
          default: "new run, \"you\"",
          description: "Returns { run, push, end, fail, emit, onEvent, resolve, waitForApproval, pendingApprovals, applyDecisions }."
        },
        {
          name: "push(event)",
          type: "RunStreamEvent",
          description: "agent_updated_stream_event, run_item_stream_event (tool_called, tool_output, handoff_requested, handoff_occurred, message_output_created, reasoning_item_created, tool_approval_requested), raw_model_stream_event (output_text_delta, response_done usage). Unknown events are ignored."
        },
        {
          name: "end(reason?)",
          type: "string",
          description: "The stream ended. With an approval pending, the run stays paused (agent blocked, calls open); a reason fails it."
        },
        {
          name: "fail(error)",
          type: "unknown",
          description: "Guardrail tripwires (Input/Output/Tool…GuardrailTripwireTriggered) show as a tripped guardrail and a denied record; other errors fail the run."
        },
        {
          name: "agents",
          type: "Record<agentName, { label?, model?, description? }>",
          description: "Labels, and the model for the logo and pricing when the agent's model is not a plain string."
        },
        {
          name: "agentTools",
          type: "Record<toolName, { label?, model? }>",
          description: "Tools made with agent.asTool(): their calls go to an agent actor."
        },
        {
          name: "pricing",
          type: "Record<modelId, { input, output, cacheRead? }>",
          description: "USD per million tokens. Each response_done usage adds to its agent's spend (cached input at cacheRead). Without it: \"Done · 1.8k tokens\"."
        },
        {
          name: "resolve / waitForApproval",
          type: "(callId, approved, message?) / (callId, signal?)",
          description: "Decide on the server, or wait for a decision made anywhere. Abort denies."
        },
        {
          name: "applyDecisions(state, interruptions)",
          type: "RunState-like, interruption items",
          description: "Calls state.approve(item) or state.reject(item, { message }) for each decided interruption. Returns how many were applied."
        },
        {
          name: "adaptStream(run, result, opts?)",
          type: "AsyncIterable of events",
          description: "In-process: pushes the whole stream, then end(). Guardrail tripwires are mapped, other errors rethrown."
        },
        {
          name: "toEventStream / toReadableStream(result, { adapter?, format? })",
          type: "AsyncIterable → lines / bytes",
          default: "format \"ndjson\"",
          description: "Server: some-uiux event lines (NDJSON or SSE). Same bridge as the other adapters."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "OpenAI Agents SDK",
      paragraphs: [
        "The adapter turns the events of `run(agent, input, { stream: true })` into run events. The first `agent_updated_stream_event` brings in You and the agent. A `handoff_occurred` item ends the current agent's task handed off to the next one (the same handoffs AgentHandoff draws), and that agent starts its own task. `tool_called` and `tool_output` become a call to a tool actor (brand tools such as `paylane_create_refund` share one actor with the brand's logo). The SDK's \"An error occurred while running the tool\" text fails the call. Tools made with `agent.asTool()` can be drawn as agents.",
        "`tool_approval_requested` becomes an approval and the agent shows as blocked. The run pauses there: `applyDecisions(state, interruptions)` calls `state.approve` / `state.reject` for what was decided in the UI, and the resumed stream continues the same run. Usage from each `response_done` becomes spend when you pass a price, otherwise a token count. A guardrail tripwire passed to `fail(err)` shows as a tripped guardrail and a denied record.",
        "It has no runtime import of `@openai/agents`: it declares the event fields it reads, so the registry item depends on some-uiux core only.",
        "### Replay a recorded run",
        "Hand-written SDK events: Triage reads the Helpdesk ticket and hands off to Billing, which lists Paylane charges (an invoice lookup fails) and asks before refunding. They're played through the adapter into AgentGraph, AgentMonitor and AgentHandoff. Nothing leaves the page.",
        "Preview",
        "![OpenAI Agents preview]",
        "Restart replay",
        "### Stream it from a Next.js route",
        "app/api/support/route.ts Copy",
        "// app/api/support/route.ts: runs the agents on the server, streams some-uiux events (NDJSON)",
        "import { Agent, run, tool, type RunState } from \"@openai/agents\";",
        "import { z } from \"zod\";",
        "import { createOpenAIAgentsAdapter, toReadableStream, type OpenAIAgentsAdapter } from \"@/lib/some-uiux/adapters/openai-agents\";",
        "const createRefund = tool({",
        "name: \"paylane_create_refund\",",
        "description: \"Refund a charge.\",",
        "parameters: z.object({ charge: z.string(), amount: z.number() }),",
        "needsApproval: true, // the run pauses; Allow / Decline happens in the UI",
        "execute: async ({ charge, amount }) => paylane.refunds.create({ charge, amount }),",
        "});",
        "const billing = new Agent({ name: \"Billing\", model: \"nova-5-mini\", instructions: \"…\", tools: [listCharges, createRefund] });",
        "const triage = Agent.create({ name: \"Triage\", instructions: \"Route billing questions to Billing.\", handoffs: [billing] });",
        "// Kept per conversation so a decision can resume the paused run.",
        "const sessions = new Map<string, { adapter: OpenAIAgentsAdapter; state?: RunState<any, any> }>();",
        "export async function POST(req: Request) {",
        "const { id, input } = await req.json();",
        "const adapter = createOpenAIAgentsAdapter({",
        "prompt: input,",
        "pricing: { \"nova-5\": { input: 1.25, output: 10, cacheRead: 0.125 }, \"nova-5-mini\": { input: 0.25, output: 2, cacheRead: 0.025 } },",
        "});",
        "const result = await run(triage, input, { stream: true });",
        "sessions.set(id, { adapter, state: result.state });",
        "// A StreamedRunResult is an AsyncIterable of RunStreamEvents.",
        "return new Response(toReadableStream(result, { adapter }), { headers: { \"content-type\": \"application/x-ndjson\" } });",
        "}",
        "// app/api/support/[id]/resume/route.ts: called after Allow / Deny (sent with forwardDecisions)",
        "export async function POST_resume(req: Request, { params }: { params: Promise<{ id: string }> }) {",
        "const s = sessions.get((await params).id)!;",
        "const event = await req.json(); // { type: \"approval.resolve\", id, decision }",
        "s.adapter.emit(event);",
        "// Apply what the UI decided to the paused RunState, then resume streaming into the same run.",
        "s.adapter.applyDecisions(s.state!, s.state!.getInterruptions());",
        "if (s.adapter.pendingApprovals().length) return new Response(null, { status: 204 });",
        "const result = await run(triage, s.state!, { stream: true });",
        "s.state = result.state;",
        "return new Response(toReadableStream(result, { adapter: s.adapter }), { headers: { \"content-type\": \"application/x-ndjson\" } });",
        "}",
        "components/support-run.tsx Copy",
        "// components/support-run.tsx: any some-uiux component, fed by the stream",
        "\"use client\";",
        "import { useEffect } from \"react\";",
        "import { useAgentRun } from \"@/lib/some-uiux/run\";",
        "import { connectEventStream, forwardDecisions } from \"@/lib/some-uiux/adapters/openai-agents\";",
        "import { AgentGraph } from \"@/components/ui/some-uiux/agent-graph/agent-graph\";",
        "import { AgentHandoff } from \"@/components/ui/some-uiux/agent-handoff/agent-handoff\";",
        "export function SupportRun({ id, input }: { id: string; input: string }) {",
        "const run = useAgentRun();",
        "useEffect(() => {",
        "const ctl = new AbortController();",
        "connectEventStream(run, \"/api/support\", { signal: ctl.signal, init: { method: \"POST\", body: JSON.stringify({ id, input }) } });",
        "// Each Allow / Deny resumes the paused run; its events stream into the same run.",
        "const stop = forwardDecisions(run, async (event) => {",
        "const res = await fetch(`/api/support/${id}/resume`, { method: \"POST\", body: JSON.stringify(event) });",
        "if (res.status === 200) connectEventStream(run, res, { signal: ctl.signal });",
        "});",
        "return () => { ctl.abort(); stop(); };",
        "}, [run, id, input]);",
        "return (",
        "<>",
        "<AgentGraph run={run} layout=\"center\" />",
        "<AgentHandoff run={run} />",
        "</>",
        ");",
        "}",
        "TypeScript Copy",
        "// Same process (a script, a test): skip the stream",
        "import { adaptStream } from \"@/lib/some-uiux/adapters/openai-agents\";",
        "const result = await run(triage, \"I was charged twice\", { stream: true });",
        "const adapter = await adaptStream(someUiuxRun, result, { prompt: \"I was charged twice\" });",
        "// Guardrail tripwires thrown by the run show as a tripped guardrail instead of rethrowing.",
        "$ npx shadcn@latest add adapter-openai-agents",
        "Checking registry.",
        "Installing dependencies.",
        "Created 4 files:",
        "components/ui/some-uiux/...",
        "createOpenAIAgentsAdapter(opts)",
        "`{ run?, you?, youLabel?, prompt?, agents?, agentTools?, pricing?, now? }`",
        "Default`new run, \"you\"`",
        "Returns { run, push, end, fail, emit, onEvent, resolve, waitForApproval, pendingApprovals, applyDecisions }.",
        "push(event)",
        "`RunStreamEvent`",
        "agent_updated_stream_event, run_item_stream_event (tool_called, tool_output, handoff_requested, handoff_occurred, message_output_created, reasoning_item_created, tool_approval_requested), raw_model_stream_event (output_text_delta, response_done usage). Unknown events are ignored.",
        "end(reason?)",
        "`string`",
        "The stream ended. With an approval pending, the run stays paused (agent blocked, calls open); a reason fails it.",
        "fail(error)",
        "`unknown`",
        "Guardrail tripwires (Input/Output/Tool…GuardrailTripwireTriggered) show as a tripped guardrail and a denied record; other errors fail the run.",
        "agents",
        "`Record<agentName, { label?, model?, description? }>`",
        "Labels, and the model for the logo and pricing when the agent's model is not a plain string.",
        "agentTools",
        "`Record<toolName, { label?, model? }>`",
        "Tools made with agent.asTool(): their calls go to an agent actor.",
        "pricing",
        "`Record<modelId, { input, output, cacheRead? }>`",
        "USD per million tokens. Each response_done usage adds to its agent's spend (cached input at cacheRead). Without it: \"Done · 1.8k tokens\".",
        "resolve / waitForApproval",
        "`(callId, approved, message?) / (callId, signal?)`",
        "Decide on the server, or wait for a decision made anywhere. Abort denies.",
        "applyDecisions(state, interruptions)",
        "`RunState-like, interruption items`",
        "Calls state.approve(item) or state.reject(item, { message }) for each decided interruption. Returns how many were applied.",
        "adaptStream(run, result, opts?)",
        "`AsyncIterable of events`",
        "In-process: pushes the whole stream, then end(). Guardrail tripwires are mapped, other errors rethrown.",
        "toEventStream / toReadableStream(result, { adapter?, format? })",
        "`AsyncIterable → lines / bytes`",
        "Default`format \"ndjson\"`",
        "Server: some-uiux event lines (NDJSON or SSE). Same bridge as the other adapters."
      ]
    }
  ],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
