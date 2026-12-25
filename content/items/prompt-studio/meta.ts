import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "prompt-studio",
  title: "Prompt Studio",
  description:
    "A single card for the person who owns the prompt behind one AI feature. The system and user text are edited with each {{variable}} as a colored chip; a row of matching fields fills them per saved test case, and Run streams a reply into the panel underneath with the time, token counts and cost. The version chip opens the history with authors and dates, compares the draft with what production serves, and promotes a version with an undo; the model chip picks the model and how hard it thinks.",
  section: "Blocks",
  category: "Evals & data",
  usedFor: ["The prompt behind one feature, tuned on real cases", "A support lead checking a change before it ships", "Template prompts filled from records: replies, summaries, classifiers", "A small version history with a visible production pointer"],
  examples: [
    { title: "Prompt Studio", controls: ["Last callback", "Demo", "Reset the card"], registry: ["prompt-studio", "button"] },
    { title: "Your prompt", controls: [], registry: ["prompt-studio"] },
  ],
  registry: ["prompt-studio"],
  props: [
    {
      rows: [
        { name: "name", type: "string", default: '"Class change reply"', description: "The prompt's name in the header; long names truncate." },
        { name: "versions", type: "StudioVersion[]", default: "three sample versions", description: "Newest first: { id, label, message, author: { name, avatar? }, createdAt (ISO), system, user }." },
        { name: "versionId", type: "string", default: "the newest", description: "The version opened first. Opening another version from the chip replaces the draft with its text." },
        { name: "productionId", type: "string | null", default: "the opened version for the sample, else null", description: "What production serves; null when nothing is live. The card moves its own pointer on promote and calls onPromote." },
        { name: "template", type: "{ system, user }", default: "the opened version's text", description: "A draft to start from instead, such as an autosaved one." },
        { name: "variables", type: "string[]", default: "order of first appearance", description: "Fixes the color order (four chart colors, then they repeat) and the field order. Any other name used in the text joins the end of the list." },
        { name: "testCases", type: "{ id, label, values }[]", default: "three sample cases", description: "values maps variable names to text. The card opens on the first case; typing into a field changes that case only." },
        { name: "models / defaultModel / defaultThinking", type: "{ id, name, input, output, defaultThinking?, mark? }[]", default: "three invented models", description: "Prices are dollars per million tokens and drive the cost estimate. Picking a model resets thinking to its default." },
        { name: "now", type: "string | number | Date", default: "fixed for the sample", description: "Reference time for \"4 days ago\" in the history. Without it, custom versions show plain dates." },
        { name: "onRun", type: "(request, signal) => Promise<string | AsyncIterable<string>> | AsyncIterable<string>", default: "a local simulation", description: "Gets { template, rendered, values, model, thinking, caseId, versionId }. Stop aborts the signal; throwing shows Run failed with Retry. The simulation fails the first Same day run on purpose." },
        { name: "onPromote", type: "(versionId, previousId) => void", description: "Called on promote, and again with the ids swapped on undo." },
        { name: "onTemplateChange", type: "({ system, user }) => void", description: "Gets the current { system, user } on each change, so you can save drafts." },
        { name: "className", type: "string", description: "On the root; at most 760px wide, laid out by container width." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of name, versions, testCases, models or template is given. Pass one, and what is missing is left out. Cost estimates need models, and testing needs onRun." },
      ],
    },
  ],
  handles: [
    "Chips take their variable's color from a single generated style rule, brighten while that variable's field has focus, flash once on every keystroke in it, and switch to a dashed outline while the value is empty",
    "System and User share one slot sized to the taller editor, so the card keeps its height when you switch; the panel not shown is inert",
    "The editor is the kit Prompt Editor: {{ lists the known variables, chips delete whole, and undo works per tab",
    "Cmd or Ctrl+Enter runs from anywhere in the card, including inside the editors and fields",
    "Replies stream in whole-word chunks every 40ms with a 150ms fade; the panel holds its height during a rerun so it never collapses and grows back",
    "Compare swaps the editor for a word diff against production with + and − signs, a strike on removals and spoken Added and Removed prefixes; Escape returns to editing",
    "The Production marker glides from one history row to the next on promote, and an Undo line stays under the card until you use it",
  ],
  states: [
    { state: "Edit a field", moves: "Its chips flash; empty values draw a dashed outline", timing: "520ms" },
    { state: "Run", moves: "Status swaps to Thinking, then Writing; chunks fade in", timing: "40ms ticks, 150ms fade" },
    { state: "Done / stopped", moves: "Status, time, tokens and cost settle; Copy appears", timing: "160ms" },
    { state: "Run failed", moves: "Alert with Retry in the panel", timing: "instant" },
    { state: "Promote / undo", moves: "Production marker glides; undo line fades in", timing: "glide; 160ms" },
    { state: "Compare", moves: "Editor slot crossfades to the diff", timing: "160ms" },
    { state: "Reduced motion", moves: "Replies appear whole, no glide, flash or fades; every state and announcement stays", timing: "0ms" },
  ],
  worksWith: [
    { slug: "prompt-registry", title: "Prompt Registry", note: "Labels, metrics and a confirm step across many versions of a prompt." },
    { slug: "prompt-editor", title: "Prompt Editor", note: "The chip editor on its own." },
    { slug: "model-switcher", title: "Model Switcher", note: "A fuller model and thinking picker for the same header." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The two messages are a tab list with matching tab panels. Each editor is a multiline textbox named after its tab; each input is labelled on screen by its variable name in that variable's color with a dot, and empty ones are announced as empty. Versions and models are radio groups with names and arrow-key movement, and the Production marker is repeated as text on its row.",
        "One polite status announces runs (including when they are simulated), replies, stops, failures, promotions, undos and compare mode. Run status always pairs an icon with a word.",
      ],
    },
    {
      title: "Wiring it up",
      paragraphs: ["Write placeholders as {{name}}. Your onPromote handler owns the real pointer: the card updates its badge right away, reports the move, and on undo reports the reverse move. The cost line estimates tokens at four characters each from the prices you pass."],
    },
  ],
  whenToUse: ["Editing a prompt template, trying it on saved cases and promoting a version, inside a product or admin screen."],
  whenNotToUse: [
    "Managing labels and comparing metrics across many versions: use [Prompt Registry](/docs/prompt-registry).",
    "Scoring a prompt across a dataset with graders: use [Eval Suite](/docs/eval-suite).",
    "Choosing only a model and its thinking level: use [Model Switcher](/docs/model-switcher).",
  ],
};

export default meta;
