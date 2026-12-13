import type { ItemMeta, PropRow } from "@/content/types";

const STATE_ROWS: PropRow[] = [
  { name: "states", type: "{ id, label, props, parts?, measureHold? }[]", default: "the subject's three", description: "The switch under the stage. Each state drives the real component through `props` and names the parts to measure. [] hides the switch." },
  { name: "value / defaultValue", type: "string", default: "the first state", description: "The state shown, controlled or not." },
  { name: "onValueChange", type: "(id: string) => void", description: "Called when the visitor or autoplay picks a state." },
  { name: "autoplay", type: "boolean", default: "false", description: "Moves to the next state every 3s while on screen. Stops for good on hover, focus or a pick; off under reduced motion." },
  { name: "parts", type: "MeasurePart[]", default: "the subject's parts", description: "Replace the parts the cursor visits in every state." },
  { name: "mirror, delay, still, narrowBelow, link", type: "see InspectMeasure", description: "Passed to the overlay." },
  { name: "label", type: "string", default: "set", description: "Names the figure for screen readers." },
  { name: "className", type: "string", description: "On the wrapper." },
];


const meta: ItemMeta = {
  slug: "inspect",
  title: "Inspect",
  description: "Real components seen like a selection in a design tool: tilted on a studio stage, a cursor measuring one part at a time live from the DOM, padding, gap, size and a guide. Three subjects on one stage.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: [
    "The hero or a feature section of a developer product",
    "A pair beside a headline, one mirrored, taking turns",
    "A still frame for launch posts and social images",
    "Design reviews"
  ],
  examples: [
    {
      title: "Inspect",
      controls: [
        "Still frame Autoplay states",
        "Replay"
      ],
      registry: [
        "inspect"
      ],
    },
    {
      title: "Approval",
      controls: [],
      registry: [
        "inspect"
      ],
    },
    {
      title: "Composer",
      controls: [],
      registry: [
        "inspect"
      ],
    },
    {
      title: "Agent card",
      controls: [],
      registry: [
        "inspect"
      ],
    },
    {
      title: "Beside a headline",
      controls: [],
      registry: [
        "inspect"
      ],
    },
    {
      title: "Measure your own UI",
      controls: [],
      registry: [
        "inspect"
      ],
    }
  ],
  registry: [
    "inspect"
  ],
  props: [
    {
      title: "Inspect",
      rows: [
        { name: "subject / defaultSubject", type: "\"approval\" | \"composer\" | \"agent-card\"", default: "\"approval\"", description: "The subject on the stage, controlled or not. A new subject crossfades in and starts on its first part." },
        { name: "onSubjectChange", type: "(subject) => void", description: "Called when the visitor picks a subject." },
        { name: "subjects", type: "InspectSubject[]", default: "all three", description: "The subjects on the switch above the stage. One hides the switch." },
        { name: "autoplay", type: "boolean", default: "false", description: "Each subject moves through its own states every 3s while on screen, until the visitor interacts." },
        { name: "links", type: "Partial<Record<InspectSubject, { href, label }>>", description: "A link under the stage per subject." },
        { name: "mirror, delay, still, narrowBelow", type: "see InspectMeasure", description: "Passed to every subject's overlay." },
        { name: "className", type: "string", description: "On the wrapper." },
      ],
    },
    {
      title: "Approval",
      rows: [
        { name: "...ApprovalPromptProps", type: "ApprovalPromptProps", default: "a demo request", description: "Passed to the real Approval Prompt: approvals, actors, onDecision and the rest. A state's props win over these." },
        ...STATE_ROWS,
      ],
    },
    {
      title: "Composer",
      rows: [
        { name: "...ChatComposerProps", type: "Partial<ChatComposerProps>", description: "Passed to the real Chat Composer: models, mode, onModeChange, onSubmit and the rest. The text comes from the state, so its own value props are not taken." },
        ...STATE_ROWS,
      ],
    },
    {
      title: "Agent card",
      rows: [
        { name: "actor", type: "Actor", default: "a researcher agent", description: "The agent or tool the card is about." },
        { name: "state", type: "ActorState", default: "\"busy\"", description: "Its state; the summary word takes the state colour." },
        { name: "recent", type: "Span[]", default: "three calls", description: "Newest first: who it called or was called by, with the time per call." },
        { name: "peers", type: "Actor[]", default: "three", description: "The other end of each call." },
        { name: "spansPerMinute", type: "number", default: "6", description: "Calls in the last minute." },
        { name: "onClose", type: "() => void", description: "The card's close button." },
        ...STATE_ROWS,
      ],
    },
    {
      title: "InspectMeasure",
      rows: [
        { name: "parts", type: "{ target, name }[]", description: "What to measure, in the order the cursor visits. `target` is a selector, a ref or `(root) => Element`; `name` is the layer tag. Elements inside marked data-inspect=\"Name\" are added after them." },
        { name: "children", type: "ReactNode", description: "The real component." },
        { name: "before, after", type: "ReactNode", description: "The neighbouring items, shown faded around it (inert, hidden from screen readers)." },
        { name: "hold", type: "number", default: "0", description: "The part measured at rest, in a still frame and under reduced motion." },
        { name: "autoplay", type: "boolean", default: "true", description: "The cursor tours the parts while on screen, until the visitor points, taps or uses the keys." },
        { name: "tilt", type: "boolean", default: "true", description: "The 3D tilt. Always off under `narrowBelow`." },
        { name: "stack", type: "boolean", default: "true", description: "Show `before` and `after`." },
        { name: "mirror", type: "boolean", default: "false", description: "Tilt the other way, for the left one of a pair." },
        { name: "delay", type: "number", default: "0", description: "Wait this long (ms) after first view before the cursor moves, so a pair takes turns." },
        { name: "still", type: "boolean", default: "false", description: "A still frame for posts and social images: the held part measured, no tour." },
        { name: "narrowBelow", type: "number", default: "640", description: "Under this container width: no tilt, no neighbours, a tap measures." },
        { name: "label", type: "string", description: "Names the figure; the measured part is read out as text too." },
        { name: "controls, link", type: "ReactNode, { href, label }", description: "Under the stage: a switch on the left, a link on the right." },
      ],
    },
  ],
  handles: [
    "Renders the real component, live: every button and field inside still works.",
    "Tilts it on a studio stage (pale in light, dark in dark) between whole neighbouring items, the row in focus sharp and the rest fading, so it reads as a list seen in a design tool.",
    "Measures one part at a time live from the DOM: a selection with corner handles, padding as hatched bands with px badges, the gap to the next part (red at 0), a layer tag, the size (W Fill or Hug, in px) and a dashed guide down the rows.",
    "Places every badge where it covers neither the part's text, its neighbours nor another badge, and keeps them inside the stage on a narrow screen.",
    "Tours the parts with a cursor while on screen, whole rows first; pointing, tapping or the arrow keys take over.",
    "Measures your own UI too: mark parts with data-inspect=\"Name\".",
  ],
  states: [
    { state: "First render", moves: "The held part is measured, still", timing: "none" },
    { state: "Cursor moves", moves: "The cursor, the focus and the frame glide to the next part together; padding, gap and guides crossfade", timing: "240 to 600ms by distance, ease in and out; details 120ms" },
    { state: "The visitor points, taps or uses the keys", moves: "The tour stops; the frame glides to that part, and a badge that changes side fades across", timing: "280ms, ease in and out; badges 120ms out, 120ms in" },
    { state: "Subject switch", moves: "The stage crossfades to the other subject, which starts on its first part", timing: "120ms" },
    { state: "State switch", moves: "The component takes the new state's props; the overlay crossfades to that state's held part", timing: "120ms" },
    { state: "Autoplay states (on)", moves: "The next state every 3s while on screen, until the visitor points, focuses or picks", timing: "3s per state" },
    { state: "Under 640px", moves: "No tilt and no neighbours; a tap measures a part; badges stay inside the stage", timing: "none" },
    { state: "Still", moves: "The held part measured, no tour", timing: "none" },
    { state: "Reduced motion", moves: "One part measured, no cursor tour; every change snaps", timing: "0ms" },
  ],
  worksWith: [
    { slug: "approval-prompt", title: "Approval Prompt", note: "The approval subject, unchanged inside." },
    { slug: "chat-composer", title: "Chat Composer", note: "The composer subject, unchanged inside." },
    { slug: "agent-graph", title: "Agent Graph", note: "Its detail card, in the popover surface it opens in." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The stage is a figure named by `label` and takes focus: the arrow keys move between parts, and the measured part is read out as text (its size, padding and gap), politely when the visitor moves.",
        "The component inside keeps its own roles, names and keyboard. Nothing in the overlay takes a pointer, so every control under it still works.",
        "The neighbouring items are inert and hidden from screen readers.",
        "The cursor tour stops on the first interaction, and reduced motion shows one part measured, still.",
      ],
    },
  ],
  whenToUse: [
    "A hero or feature section that shows the craft in real components: padding, gaps and sizes measured live, like a design tool.",
    "A launch post or social image: a still frame with one part measured.",
    "Measuring your own UI with the same overlay and data-inspect, in a design review.",
  ],
  whenNotToUse: [
    "Just the approval prompt in your app: use [Approval Prompt](/docs/approval-prompt).",
    "A scripted prompt typing animation: use [Prompt Keyboard](/docs/prompt-keyboard).",
    "A moving story of a task being split: use [Task Flow](/docs/task-flow).",
  ],
};

export default meta;
