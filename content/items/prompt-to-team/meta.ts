import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "prompt-to-team",
  title: "Prompt to Team",
  description: "A prompt types itself, is sent, and branches into a small team: each agent with its model logo, role and tool logos.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: [
    "Agent builder hero",
    "Prompt to team story",
    "Multi-agent onboarding",
    "Team assembly demo"
  ],
  examples: [
    {
      title: "Prompt to Team",
      controls: [],
      registry: [
        "prompt-to-team"
      ],
    }
  ],
  registry: [
    "prompt-to-team"
  ],
  props: [
    {
      rows: [
        {
          name: "prompt",
          type: "string",
          default: "a churn question",
          description: "Types itself, then is sent."
        },
        {
          name: "team",
          type: "{ role, model?, tools?, icon? }[]",
          default: "Researcher, Analyst, Writer",
          description: "2–4 agents the prompt branches into: model logo, role, up to 3 tool logos."
        },
        {
          name: "typeSpeed",
          type: "number",
          default: "34",
          description: "Milliseconds per character."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Hold the scene where it is."
        },
        {
          name: "Motion",
          type: "-",
          description: "A short timer chain (no frame loop) that stops offscreen and in hidden tabs; the branches draw and the cards rise with CSS transitions. Reduced motion shows the finished team."
        }
      ]
    }
  ],
  handles: [
    "Types `prompt` into a field one character at a time, with `typeSpeed` setting the milliseconds per character (default 34), and shows a blinking caret while it types.",
    "Sends the prompt with a short press on the send button, which stays dim until the whole prompt is typed.",
    "Draws one branch per agent from the prompt down to a card, in the agent's own colour.",
    "Shows two to four agents from `team`, each card with a model logo from `model`, its `role` and up to three tool logos from `tools`.",
    "Loops through typing, send, branch and team, holds the finished team for a few seconds, then fades out and starts typing again.",
    "Shows the full prompt and the finished team at once when the visitor prefers reduced motion, and the loop only runs while the scene is on screen and not paused."
  ],
  states: [
    {
      state: "First render",
      moves: "The field is empty with a caret and the cards are hidden",
      timing: "none"
    },
    {
      state: "Typing",
      moves: "Characters appear one by one at `typeSpeed`",
      timing: "none"
    },
    {
      state: "Send",
      moves: "The send button gives a small press",
      timing: "280ms, ease out"
    },
    {
      state: "Branch",
      moves: "Each branch line draws in with a short stagger",
      timing: "none"
    },
    {
      state: "Team in",
      moves: "The cards fade up one after another",
      timing: "280ms, ease out"
    },
    {
      state: "Reset",
      moves: "The whole scene fades out before typing restarts",
      timing: "280ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The full prompt and the team show at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "chat-composer",
      title: "Chat composer",
      note: "Pairs with it: the typed field is a picture of the composer a visitor will really use."
    },
    {
      slug: "model-picker",
      title: "Model picker",
      note: "Pairs with it: the model named on each card is what the picker chooses in the product."
    },
    {
      slug: "agent-graph",
      title: "Agent graph",
      note: "Pairs with it: after the team forms here, the graph shows it working."
    }
  ],
  notes: [],
  whenToUse: [
    "Explaining how one prompt becomes a team of agents with roles, models and tools.",
    "Onboarding or landing sections that tell that story in a few seconds."
  ],
  whenNotToUse: [
    "Showing the real agents of a run: use [Agent Fleet](/docs/agent-fleet)."
  ]
};

export default meta;
