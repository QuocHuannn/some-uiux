import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "clarify-choice",
  title: "Clarify Choice",
  description: "When a request could mean more than one thing (two customers with the same name, several open contracts) the agent asks a single short question and you tap the one you meant. Cards with a detail line, number-key shortcuts and a free-text Something else; after the pick the cards lock and a line confirms it.",
  section: "Blocks",
  category: "Chat",
  usedFor: [
    "The agent asks which one",
    "Tell apart two records with one name",
    "Pick a contract or a file",
    "A quick choice inside a chat turn"
  ],
  examples: [
    { title: "Clarify Choice", controls: [], registry: ["clarify-choice"] },
    { title: "One column", controls: [], registry: ["clarify-choice"] }
  ],
  registry: ["clarify-choice"],
  props: [
    {
      rows: [
        { name: "question", type: "ReactNode", description: "One sentence from the agent. It is also the radio group's name." },
        { name: "options", type: "ClarifyOption[]", description: "{ id, label, detail?, meta?, icon?, disabled? }. Two to six work best; the first nine get a number key." },
        { name: "value / defaultValue", type: "string | null", default: "null", description: "The chosen id, controlled or not. Once there is one, the cards lock." },
        { name: "onChoose", type: "(id, option) => void", description: "Called once with the choice; resume the agent's run from here." },
        { name: "onChange", type: "() => void", description: "Adds a Change button after the pick. Set value back to null to ask again." },
        { name: "other", type: "{ label?, placeholder?, onSubmit }", description: "Adds a Something else field for an answer the list does not cover." },
        { name: "pickedLabel", type: "(option) => ReactNode", default: "\"You picked {label}.\"", description: "The line under the cards once something is chosen, announced politely." },
        { name: "shortcuts", type: "boolean", default: "true", description: "Keys 1 to 9 pick a card; the hints show only with a fine pointer." },
        { name: "columns", type: "1 | 2", default: "2", description: "Two cards a row once the container is 480px wide." },
        { name: "disabled / className", type: "boolean / string", description: "Locks every card / classes on the root." },
        { name: "Keyboard", type: "-", description: "One tab stop for the group; arrows move (by row in two columns), Enter or Space picks, and number keys pick while focus is inside." }
      ]
    }
  ],
  handles: [
    "Puts one question over two to six cards, each with an optional icon, a label, a muted detail and a value on the right.",
    "Lays the cards out in two columns from 480px of container width and in one below that.",
    "Behaves as a single radio group: arrows move, Enter, Space or 1 to 9 choose.",
    "Locks on the choice with a ring and a check, fades the rest and names the pick, with Change if you allow it.",
    "Offers a Something else field for an answer outside the list.",
    "Hands the choice to onChoose and never runs the agent itself."
  ],
  states: [
    { state: "First render", moves: "Cards at rest", timing: "none" },
    { state: "Hover", moves: "The card's background tints", timing: "120ms ease out" },
    { state: "Pick", moves: "The others fade and the chosen card gets its ring", timing: "120ms ease out" },
    { state: "Reduced motion", moves: "The change is immediate", timing: "0ms" }
  ],
  worksWith: [
    { slug: "kbd", title: "Kbd", note: "Draws the number-key hints." },
    { slug: "approval-prompt", title: "Approval Prompt", note: "For approving an action rather than picking a target." }
  ],
  notes: [],
  whenToUse: [
    "An agent that must know which of several matching records, files or contracts you meant before it goes on.",
    "A quick pick inside a chat turn, with number keys and room for an answer outside the list."
  ],
  whenNotToUse: [
    "Approving a tool call the agent wants to run: use [Approval Prompt](/docs/approval-prompt).",
    "A long or searchable list of options: use [Combobox](/docs/combobox)."
  ]
};

export default meta;
