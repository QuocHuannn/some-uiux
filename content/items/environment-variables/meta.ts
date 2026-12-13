import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "environment-variables",
  title: "Environment Variables",
  description: "The variables an app or sandbox runs with: secrets masked to their last 4 characters, reveal one or all for a while, copy a value or the whole list as .env, missing required ones flagged, and a search field once the list is long.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Show what a sandbox or deploy runs with", "Spot a missing required variable", "Copy a value or a .env file", "Check a secret without showing it"],
  examples: [
    { title: "Environment Variables", controls: [], registry: ["environment-variables"] },
    { title: "Many variables, search", controls: [], registry: ["environment-variables"] },
    { title: "Empty", controls: [], registry: ["environment-variables"] },
  ],
  registry: ["environment-variables"],
  props: [
    {
      rows: [
        { name: "variables", type: "EnvVariable[]", description: "{ name, value?, secret?, required?, description?, source? }. No value (or \"\") reads Not set." },
        { name: "secret", type: "boolean", default: "from the name", description: "Masked until revealed. Without it, names with KEY, SECRET, TOKEN, PASSWORD, PRIVATE, DSN, CREDENTIAL, SALT, SIGNING or AUTH count as secrets. `isSecret(variable)` is exported." },
        { name: "required", type: "boolean", description: "A required variable with no value is flagged Missing and counted in the header." },
        { name: "title / environment", type: "string", default: "\"Environment variables\"", description: "Heading, and a chip with the environment name (Preview, Production …)." },
        { name: "revealed / defaultRevealed / onRevealedChange", type: "boolean", default: "false", description: "The Show values switch, for every secret at once. Each secret also has its own eye button." },
        { name: "revealTimeout", type: "number", default: "30000", description: "Revealed values mask themselves again after this many ms, and as soon as the tab is hidden. 0 keeps them shown." },
        { name: "onCopy", type: "(format, text, variable?) => void", description: "format is \"value\" for one variable or \"dotenv\" for Copy .env. The values never leave memory otherwise." },
        { name: "copyAll", type: "boolean", default: "true", description: "Shows Copy .env, which copies NAME=value lines with values quoted where .env needs it (`toDotenv` is exported)." },
        { name: "searchFrom", type: "number", default: "8", description: "Shows a search field (names and descriptions) from this many variables. 0 never." },
        { name: "empty", type: "ReactNode", default: "\"No environment variables.\"", description: "Shown when variables is empty." },
      ],
    },
  ],
  handles: [
    "Masks secrets as dots plus their last 4 characters (only for values of 16 or more characters), and reads them out as \"Hidden, ends in 4 f 2 a\".",
    "Reveals one secret with its eye button or all of them with Show values, and masks them again after revealTimeout or when the tab is hidden.",
    "Copies a value, or the whole list as .env lines with the right quoting, and announces what was copied.",
    "Flags required variables with no value as Missing, with a dashed red value box, and counts them in the header.",
    "Stacks name and value on narrow cards and sets them side by side from 34rem, with descriptions and sources under the name.",
    "Adds a search field once the list reaches searchFrom, with a message when nothing matches.",
  ],
  states: [
    { state: "Revealed", moves: "Dots swap for the value", timing: "instant" },
    { state: "Mask returns", moves: "Value swaps back to dots", timing: "after revealTimeout or tab hide" },
    { state: "Copied", moves: "Copy icon turns into a check", timing: "1.6 s" },
  ],
  worksWith: [
    { slug: "secret-field", title: "Secret Field", note: "One key with press-and-hold reveal." },
    { slug: "agent-terminal", title: "Agent Terminal", note: "The commands that run with these variables." },
  ],
  notes: [
    {
      title: "Security",
      paragraphs: [
        "The block only masks what it is given: anything in `variables` is in the page's memory and in the DOM once revealed. Send secrets to the browser only when the reader may see them, and prefer passing the last 4 characters padded with a placeholder when they may not.",
      ],
    },
  ],
  whenToUse: ["The environment a sandbox, preview deploy or agent run uses, where the reader checks a value or finds what is missing.", "Handing a reader a .env to copy."],
  whenNotToUse: ["One API key on a settings page: use [Secret Field](/docs/secret-field).", "Editing variables with validation: build a form with [Input](/docs/input)."],
};

export default meta;
