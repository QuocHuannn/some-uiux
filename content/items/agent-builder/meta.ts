import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-builder",
  title: "Agent Builder",
  description: "One card to configure, test and publish an agent. Name and version, model, instructions, tools with permission notes, knowledge files, a simulated test chat, what changed since the live version and a check before Publish.",
  section: "Blocks",
  category: "Operations",
  usedFor: [],
  examples: [
    {
      title: "Agent Builder",
      controls: [],
      registry: [
        "agent-builder"
      ],
    },
    {
      title: "Publish fails, then retries",
      controls: [],
      registry: [
        "agent-builder"
      ],
    },
    {
      title: "A new agent",
      controls: [],
      registry: [
        "agent-builder"
      ],
    }
  ],
  registry: [
    "agent-builder"
  ],
  props: [
    {
      rows: [
        {
          name: "config / defaultConfig / onConfigChange",
          type: "AgentConfig / AgentConfig / (config) => void",
          default: "empty",
          description: "The agent as plain data: { name, model, instructions, tools: string[] (ids switched on), files: AgentFile[] }. Controlled or uncontrolled."
        },
        {
          name: "published / version",
          type: "AgentConfig / number",
          default: "first config / 1",
          description: "The version that is live. Changes since v12 and Reset are measured against it; after a Publish it becomes the new baseline and the number goes up."
        },
        {
          name: "modelsrequired",
          type: "ModelOption[]",
          default: "required",
          description: "The list the Model picker shows. Every fact about a model comes from your data."
        },
        {
          name: "toolsrequired",
          type: "BuilderTool[]",
          default: "required",
          description: "{ id, name, note, icon?, risky? }. The note says what switching it on allows. icon is your own mark (a neutral glyph without it). A risky tool asks for approval in Test."
        },
        {
          name: "limits",
          type: "{ instructions?: number }",
          description: "A soft limit: the counter turns red and Publish waits when instructions are over it."
        },
        {
          name: "onUpload / accept",
          type: "(file, signal, onProgress) => Promise<void> / string",
          description: "Stores one file. Call onProgress with 0 to 1, resolve when done, throw to show Retry. Stop and Cancel abort signal. Without onUpload there is no Add files button."
        },
        {
          name: "onTest / samplePrompts",
          type: "(message, config, signal) => Promise<TestStep[]> | AsyncIterable<TestStep>",
          description: "Your simulated run. A step is { kind: 'text', text } or { kind: 'tool', id, tool, input, risky? }. A risky step waits for Approve or Deny. Nothing is sent by the block; your callback decides what to simulate."
        },
        {
          name: "checks / onCheck / evalHref",
          type: "CheckCase[] / (case, config, signal) => Promise<{ pass, note? }> / string",
          description: "Sample prompts run one after another before Publish, each with pass or fail and a note. evalHref links to your full Eval suite."
        },
        {
          name: "onPublish",
          type: "(config, signal) => Promise<string | void>",
          description: "Publishes. The button shows pending; resolve with the text for the done line, or throw to show the message and Try again. Publish is off until something changed and nothing is missing."
        },
        {
          name: "Motion",
          type: "no animation",
          description: "State changes are instant text and marks, so reduced motion needs no special case. Upload bars use the shared Progress."
        },
        {
          name: "a11y",
          type: "section",
          description: "Every control has a name; tool switches are named with their permission note. Upload, test and check progress, pending approvals and the publish result are announced in polite live regions; errors use an alert. Status is never colour alone."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Letting a person set up one agent: model, instructions, abilities and knowledge, then test it in a simulation first.",
    "A review step ahead of Publish that shows what changed since the live version and runs a few sample prompts."
  ],
  whenNotToUse: [
    "Wiring many steps, triggers and conditions: use [Workflow Builder](/docs/workflow-builder).",
    "Pass and fail results for a whole test suite: use [Eval Suite](/docs/eval-suite).",
    "Managing only the files an agent searches: use [Knowledge Sources](/docs/knowledge-sources)."
  ]
};

export default meta;
