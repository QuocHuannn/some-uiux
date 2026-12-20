import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "sdk-quickstart",
  title: "SDK Quickstart",
  description:
    "The developer section of a landing page. Three numbered steps: install with a package-manager switch, a short snippet in language tabs, and Run it, which prints the sample output line by line. Beside it, a card that hands the whole setup to a coding agent as a prompt to copy. Built from Code Block, Tabs and Open in AI.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Developer section on a landing page", "API product homepage", "Docs landing quickstart", "Copy-the-setup-prompt CTA"],
  examples: [
    { title: "SDK quickstart", controls: [], registry: ["sdk-quickstart"] },
    { title: "With an API key", controls: ["Key", "Generate Service fails Signed in"], registry: ["sdk-quickstart", "segmented-control"] },
  ],
  registry: ["sdk-quickstart"],
  props: [
    {
      rows: [
        { name: "install", type: "{ label, command }[]", description: "One per package manager; one entry shows no tabs." },
        { name: "snippets", type: "{ label, language, code, filename?, output? }[]", description: "One per language, with line numbers and copy." },
        { name: "output", type: "string", description: "Sample output for snippets without their own. Without any, the Run step is dropped." },
        { name: "agentPrompt", type: "string", description: "The setup prompt in the side card (Open in AI). Leave out to drop the card." },
        { name: "agentProviders", type: "OpenInProvider[]", default: "[]", description: "Apps the prompt can open in. Default none: Copy prompt only." },
        { name: "agentTitle / agentLead / stepTitles", type: "ReactNode", description: "The copy." },
        { name: "action / secondaryAction", type: "MarketingAction", description: "A button and an arrow link under the agent card." },
        { name: "lineDelay", type: "number", default: "90", description: "Milliseconds between output lines." },
        { name: "apiKey", type: "{ filename, code, placeholder?, value?, generate?, onGenerate?, title? }", description: "Adds a \"Set the API key\" step after the install. code holds {{key}} where the key goes, and so can any snippet. The placeholder (default YOUR_API_KEY) stands in, highlighted, until there is a key. generate(signal) creates a real key: a rejection shows its message and the button turns into Try again, and the signal aborts when the section unmounts or another key is requested; without it a sample key is made in the page and the step says so. value shows a key the reader already has and hides the button." },
      ],
    },
  ],
  handles: [
    "Prints the output a line at a time into a code block that follows the end, and announces when it is done.",
    "Resets the output when you switch language, so the terminal always matches the snippet above it.",
    "Prints everything at once with reduced motion.",
    "With apiKey, writes a new key into the key file and every snippet that says {{key}}, so what readers copy already works; the Create key button stays in place as Try again or Create another, so focus never drops.",
    "Keeps the agent card beside the steps from 896px of container width and under them below.",
  ],
  states: [
    { state: "Run, printing", moves: "One line every 90ms; the button shows a spinner", timing: "lines × 90ms" },
    { state: "Run, done", moves: "Copy appears on the output; the button reads Run again", timing: "instant" },
    { state: "New key", moves: "A sweep reveals the new key left to right, then its highlight fades", timing: "340ms wipe, 700ms fade" },
    { state: "Key fails", moves: "The reason shows in red beside the button, which reads Try again", timing: "instant" },
    { state: "Reduced motion", moves: "All lines at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "code-block", title: "Code Block", note: "The snippet, install and output blocks." },
    { slug: "open-in-ai", title: "Open in AI", note: "The setup prompt card." },
    { slug: "integrations-section", title: "Integrations Section", note: "What the SDK connects to." },
  ],
  notes: [
    {
      title: "The agent prompt",
      paragraphs: [
        "Write the prompt as steps a coding agent can check: detect the package manager, install, add the key to an ignored env file without a value, write one script, run it, stop on a 401. Never put a live key in it.",
      ],
    },
  ],
  whenToUse: ["Developers are the buyer and time to first call is the pitch.", "A docs landing page that should get someone running before they read."],
  whenNotToUse: ["A full install guide with manual steps: use the docs install block.", "A single command: use a Code Block."],
};

export default meta;
