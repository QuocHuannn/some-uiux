import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "text-clamp",
  title: "Text Clamp",
  description: "Cut long text to a few lines and offer Show more only when it really overflows; it glides open and closed through a soft last line. MiddleTruncate keeps the start and the end of a file name or an ID and drops the middle.",
  section: "Components",
  category: "Data display",
  usedFor: ["Run summaries and model output in a list", "System prompts and instructions in a settings card", "Long titles in a table row", "File names, IDs and URLs that differ only at the end"],
  examples: [
    { title: "Text clamp", controls: ["Summary lines", "2 3 4", "Width", "Full 70% 45%"], registry: ["text-clamp"] },
    { title: "Middle truncation", controls: ["Width", "Full 70% 45%"], registry: ["text-clamp"] },
    { title: "Glide open in a list", controls: ["Lines", "2 3 5"], registry: ["text-clamp"] }
  ],
  registry: ["text-clamp"],
  props: [
    {
      title: "TextClamp",
      rows: [
        { name: "children", type: "ReactNode", description: "The text. It stays whole in the DOM while collapsed." },
        { name: "lines", type: "number", default: "3", description: "Lines shown while collapsed. 1 cuts one line with an ellipsis and never breaks words." },
        { name: "expandable", type: "boolean", default: "true", description: "A Show more / Show less button under the text, only while the text overflows. Off: the text stays cut, and a plain string gets a native tooltip." },
        { name: "expanded / defaultExpanded / onExpandedChange", type: "boolean", default: "false", description: "Open state, controlled or not." },
        { name: "onTruncatedChange", type: "(truncated: boolean) => void", description: "The text started or stopped overflowing (resize, new text, new lines)." },
        { name: "fade", type: "boolean", default: "false", description: "Fade the last line out instead of ending on \"…\"." },
        { name: "moreLabel / lessLabel", type: "ReactNode", default: "\"Show more\" / \"Show less\"", description: "Button labels, e.g. \"Read the whole prompt\"." },
        { name: "textClassName", type: "string", description: "Classes on the clamped text block (size, colour, font). className goes on the wrapper." },
        { name: "animate", type: "boolean", default: "true", description: "Glide open and closed (multi-line clamps). Opening takes 500 to 600ms and closing 400 to 450ms, a little longer for longer text, on a soft ease out; off, or with reduced motion, it jumps." }
      ]
    },
    {
      title: "MiddleTruncate",
      rows: [
        { name: "children", type: "string", description: "The full string: a file name, a path, an ID, a URL." },
        { name: "keepEnd", type: "number", default: "half of what fits", description: "Characters always kept at the end while there is room: an extension, a date, a version." },
        { name: "snap", type: "boolean", default: "true", description: "Start the kept end on a whole token: the cut moves to a nearby - _ / . or space, so a year is never cut to \"026\"." },
        { name: "onTruncatedChange", type: "(truncated: boolean) => void", description: "The cut started or stopped." },
        { name: "className / title", type: "string", description: "A block that fills its row (give it flex-1 in a flex row). The title defaults to the full string while cut." }
      ]
    }
  ],
  handles: [
    "Measures whether the text overflows its lines with a ResizeObserver, again when the fonts load, the text changes or lines changes, and shows Show more only then.",
    "Opens and closes from a real button with aria-expanded and aria-controls; collapsing a long text keeps the button in view.",
    "Glides open and closed: the height moves on a soft ease out, newly revealed lines rise through a soft last-line edge instead of a hard cut, and a click mid-way turns around from the drawn height.",
    "Closing from far down a long text scrolls its start back into view together with the collapse.",
    "A link inside the cut part that receives keyboard focus opens the text, so focus is never hidden.",
    "Cuts one line with an ellipsis (lines=1) without breaking words, and adds the full string as a tooltip when it cannot be opened.",
    "Re-measures when its text changes (a MutationObserver), not on every parent render.",
    "MiddleTruncate finds the longest start…end cut that fits by measuring the rendered font, on every resize, keeps a chosen number of characters at the end and starts the end on a whole token.",
    "Before it measures (server render, no JavaScript), MiddleTruncate ends the line in a plain \"…\" instead of overflowing."
  ],
  states: [
    { state: "Fits", moves: "Plain text, no button", timing: "none" },
    { state: "Overflows", moves: "Cut after the last line with \"…\" (or a fade), Show more under it", timing: "none" },
    { state: "Show more", moves: "The height glides to the full text; lines rise through a soft edge that clears at the end", timing: "500 to 600ms, cubic-bezier(0.32, 0.5, 0.2, 1)" },
    { state: "Show less", moves: "The height glides back to the clamp, then the \"…\" or the fade returns", timing: "400 to 450ms, same curve" },
    { state: "Resize", moves: "The cut and the button follow the new width", timing: "next frame" },
    { state: "Reduced motion (or animate off)", moves: "The text opens and closes at once", timing: "none" }
  ],
  worksWith: [
    { slug: "button", title: "Button", note: "Installed with it: Show more is a quiet Button." },
    { slug: "accordion", title: "Accordion", note: "Alternative: when each part has a heading and is hidden by default." },
    { slug: "code-block", title: "Code Block", note: "For code and long JSON, which should scroll rather than clamp." },
    { slug: "expandable-card", title: "Expandable Card", note: "When the hidden part is structured details under a summary, not running text." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- Collapsed text is cut visually only: screen readers, find in page and copy get all of it.",
        "- Show more is a button with aria-expanded and aria-controls pointing at the text, so its state is announced.",
        "- MiddleTruncate hides the cut string from screen readers and reads the full one instead; the cut version only exists for the eye.",
        "- A native tooltip is not reachable by keyboard and never shows on touch. When a single cut line is the only place a value appears, make the row open a detail view, or keep expandable on."
      ]
    }
  ],
  whenToUse: ["Text of unknown length in a list or card where the first lines are enough to decide whether to read on.", "Names and IDs that share a long prefix: cut the middle so the parts that differ stay visible."],
  whenNotToUse: [
    "Text people must read in full to act (a warning, terms they accept): show it whole.",
    "A one-line cut with expandable off as the only place a value appears: the tooltip does not show on touch. Link the row to a detail view, or leave expandable on.",
    "Code or logs: use a [Code Block](/docs/code-block) that scrolls."
  ]
};

export default meta;
