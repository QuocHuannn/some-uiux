import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "code-magic-move",
  title: "Code Magic Move",
  description:
    "Code animating from one version of a snippet to the next. Any word present in both slides to its new spot, deleted words rise and fade, and added code is typed out with a caret as the block resizes. Changed lines get a tint, the header shows how many lines came and went, and step bars, arrow keys or a horizontal drag move through the versions, automatically or by hand.",
  section: "Components",
  category: "Data display",
  usedFor: ["A tutorial that grows a snippet in small stages", "An upgrade guide or changelog showing how a config changed", "An API intro on a product page"],
  examples: [
    { title: "Code Magic Move", controls: [], registry: ["code-magic-move"] },
    { title: "Synced with prose", controls: [], registry: ["code-magic-move"] },
  ],
  registry: ["code-magic-move"],
  props: [
    {
      rows: [
        { name: "steps", type: "{ code, title, note?, filename? }[]", description: "Snapshots of the snippet, first to last. title and note appear below the code while that snapshot shows; filename replaces the header name for it." },
        { name: "language", type: "string", default: '"ts"', description: "Colours words with Code Block's tokenizer and colours (ts, tsx, py, bash, css, json, yaml…)." },
        { name: "filename", type: "string", description: "Header name used by steps without their own filename." },
        { name: "value / defaultValue", type: "number", default: "0", description: "The step shown, controlled or starting. A new value moves there; a move in flight reverses or finishes first." },
        { name: "onValueChange", type: "(index: number) => void", description: "A move toward another step started, or a drag committed to one." },
        { name: "autoPlay", type: "boolean", default: "true", description: "Advance by itself and wrap round. The active bar fills during each pause; pointer or focus inside holds it (not after you press Play), and any step, drag or Pause ends it for good. Under reduced motion it waits for Play." },
        { name: "hold", type: "number", default: "2.8", description: "Seconds each step rests during autoplay." },
        { name: "speed", type: "number", default: "1", description: "Multiplier on move pace. 1 is roughly one second per move, longer when much is typed." },
        { name: "label", type: "string", default: '"Code steps"', description: "Accessible name of the walkthrough." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Matches words across two versions by their longest shared sequence first, then matches what is left by text and closeness, so a relocated line slides rather than retypes",
    "Draws every frame from the move's progress alone: a drag scrubs it, stepping back reverses it, and asking for a third step while moving speeds the current move to its end first",
    "Places words in ch and em, and fits the font (13.5px at most, 10.5px at least), so the widest line of any step never wraps",
    "Rubber-bands at the first and last step",
    "Runs its frame loop only during a move; autoplay holds off screen and in a hidden tab",
    "Keeps the real code of the current step in a hidden pre for screen readers, under an animated layer they never hear",
  ],
  states: [
    { state: "Move", moves: "Removed words lift and fade, kept words glide a beat apart by line, new code types behind a caret", timing: "about 1s" },
    { state: "Land", moves: "Changed lines tint in", timing: "180ms" },
    { state: "Autoplay", moves: "The active bar fills, then the next step plays", timing: "hold, default 2.8s" },
    { state: "Drag", moves: "The move follows the finger; let go past a third or with a flick to commit, otherwise it rewinds", timing: "direct" },
    { state: "Reduced motion", moves: "Autoplay waits for Play; a step swaps instantly, tints and counts included", timing: "instant" },
  ],
  worksWith: [
    { slug: "code-block", title: "Code Block", note: "A single snippet with a copy button." },
    { slug: "diff", title: "Diff", note: "Large changes and reviews, line by line." },
    { slug: "typewriter-terminal", title: "Typewriter Terminal", note: "The commands that go with the code." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Screen readers meet a labelled section; inside, the code area takes focus and its name says which step of how many is showing. Inside it, a visually hidden pre holds the real code of that step, line breaks kept, while the moving words stay hidden; the code is read once, in reading order, not repeated as a description. Arrow keys step back and forth; Home or End lands on the first or last step.",
        "Each step bar is a button named after its step, previous, next and the play toggle are named buttons too, and the current bar has aria-current=\"step\". Previous and next stay focusable at the ends (aria-disabled). When you pick a step, a polite live region reads its title and its line counts; steps reached by autoplay stay quiet. Changes never rest on colour: the header writes the counts and touched lines are marked by a hairline next to the tint.",
      ],
    },
  ],
  whenToUse: ["Teaching code by building it up in small, titled steps.", "Showing how a short config or call evolved across releases."],
  whenNotToUse: ["One snippet to read and copy: use [Code Block](/docs/code-block).", "Large files or reviews: use [Diff](/docs/diff)."],
};

export default meta;
