import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "skills-library",
  title: "Skills Library",
  description: "The skills an agent can load, as a library: search, source, state and category filters, a card per skill with how it is called and an on/off switch, a sheet with its details, files and SKILL.md, and an Add skill dialog that reads a pasted SKILL.md and says what is missing before it adds it.",
  section: "Blocks",
  category: "Agents",
  usedFor: ["The skills settings page of an agent product", "Sharing team skills next to built-in ones", "Checking what a skill will do before turning it on", "Adding a skill from a SKILL.md file"],
  examples: [{ title: "Skills Library", controls: ["Add skill", "Works, Fails", "Data", "Six skills Empty"], registry: ["skills-library"] }],
  registry: ["skills-library"],
  props: [
    {
      rows: [
        { name: "skillsrequired", type: "Skill[]", default: "required", description: "{ id, name, description, source, enabled, invocation?, category?, author?, version?, updatedAt?, files?, content? }. source is \"built-in\" | \"team\" | \"personal\"; invocation \"auto\" (the agent picks it) or \"manual\" (only as /name)." },
        { name: "onEnabledChange", type: "(id, enabled) => void", description: "The switch on the card and in the details." },
        { name: "onUse", type: "(skill) => void", description: "Shows Use in chat in the details, for skills that are on." },
        { name: "onAdd", type: "(parsed, content) => void | Promise<unknown>", description: "Shows Add skill. parsed is { name, description, invocation, body }. A rejection keeps the dialog open with its message." },
        { name: "onDelete", type: "(id) => void", description: "Delete in the details for team and personal skills, after a confirm. Built-in skills can only be turned off." },
        { name: "title / description", type: "ReactNode", default: "\"Skills\"", description: "The header." },
        { name: "helpers", type: "parseSkillMd, skillMatches, SOURCE_LABEL", description: "The SKILL.md reader and the search rule, for checking uploads on the server too." },
      ],
    },
  ],
  handles: [
    "Reads a pasted SKILL.md as you type: what it found (name, how it is called, description) or each problem in words, including a name that is taken.",
    "Filters by source with counts, by on or off and by category, and searches names, descriptions, categories and authors.",
    "Makes the whole card open the details while the switch stays its own control, one Tab stop each.",
    "Shows how a skill is called: used when relevant, or only as /name.",
    "Keeps built-in skills from being deleted, and asks before deleting any other.",
  ],
  states: [
    { state: "Open a skill", moves: "The sheet slides in from the right", timing: "180ms" },
    { state: "Add skill", moves: "The check under the field updates as you type", timing: "Instant" },
    { state: "Adding", moves: "Add skill shows a spinner", timing: "Until the promise settles" },
    { state: "No match", moves: "A message with Clear filters", timing: "Instant" },
  ],
  worksWith: [
    { slug: "agent-builder", title: "Agent Builder", note: "Pick which skills one agent gets." },
    { slug: "mcp-servers", title: "MCP Servers", note: "The tools the skills call." },
    { slug: "prompt-templates", title: "Prompt Templates", note: "Saved prompts people run by hand." },
  ],
  notes: [{ title: "Accessibility", paragraphs: ["Each card's name is a button that opens the sheet; its click area covers the card, while the switch stays a separate control named for the skill. Filters are a radio group and native selects with labels.", "The sheet and the Add dialog trap focus and close on Escape. The SKILL.md check under the field is a polite live region; an empty result after filtering is announced."] }, { title: "SKILL.md", paragraphs: ["SKILL.md is the open agent-skills shape: YAML frontmatter with name and description, then markdown instructions. Descriptions may wrap over indented lines or use a | or > block; both are read in full."] }],
  whenToUse: ["An agent product where people browse, turn on and add skills for their agents."],
  whenNotToUse: ["Picking tools with per-call permissions: use [MCP Servers](/docs/mcp-servers)."],
};

export default meta;
