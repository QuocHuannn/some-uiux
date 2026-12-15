import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "copy-button",
  title: "Copy Button",
  description: "Copy a value with confirmation in place: the copy glyph gives way to a drawn check and the label to Copied, without the button changing width. A blocked clipboard or a value that fails to load reads Failed; both are announced, and pressing again retries.",
  section: "Components",
  category: "Actions",
  usedFor: ["Share links and invite codes", "API keys and tokens fetched only when copied", "Install commands and IDs in dense rows", "Icon-only copy buttons next to a value"],
  examples: [
    { title: "Copy Button", controls: ["Clipboard", "Allowed Blocked", "Variant", "Secondary Ghost", "Size", "XS SM MD"], registry: ["copy-button"] },
    { title: "Fetched on demand", controls: ["Next fetch", "Succeeds Fails"], registry: ["copy-button"] },
  ],
  registry: ["copy-button"],
  props: [
    {
      rows: [
        { name: "value", type: "string | () => string | Promise<string>", description: "What to copy, or a function that returns it. An async function shows a spinner while it loads; a throw or rejection reads Failed. Required." },
        { name: "label / copiedLabel / failedLabel", type: "string", default: '"Copy" / "Copied" / "Failed"', description: "The three words. The button keeps the widest, so it never resizes. label is the accessible name." },
        { name: "iconOnly", type: "boolean", default: "false", description: "Only the glyph; label names the button and shows in a tooltip that follows the state." },
        { name: "variant", type: '"secondary" | "ghost"', default: '"secondary"', description: "A card chip, or no chip until hovered for dense rows." },
        { name: "size", type: '"xs" | "sm" | "md"', default: '"sm"', description: "Button's sizes: 24, 28 and 32px (taller on touch screens)." },
        { name: "resetAfter", type: "number", default: "1800", description: "How long Copied or Failed stays, ms." },
        { name: "onCopy / onError", type: "(text) => void / (error) => void", description: "After a copy, or after it failed." },
        { name: "disabled / className", type: "-", description: "No copying; classes on the button." },
      ],
    },
  ],
  handles: [
    "The async Clipboard API, falling back to a hidden textarea and execCommand where it is missing or refused; Failed only when both fail",
    "A value fetched on demand: a spinner in place of the glyph, presses ignored while it loads (aria-busy); the write starts inside the press with a ClipboardItem holding the pending text, so Safari and iOS accept it",
    "Copying again while Copied redraws the check, re-announces and restarts the timer",
    "Rapid presses: only the last copy updates the button",
    "Long labels truncate inside the button instead of pushing the row",
  ],
  states: [
    { state: "Copied", moves: "The check draws itself in green; the word settles with a 4px rise", timing: "180ms draw, 1.8s hold" },
    { state: "Failed", moves: "A red alert shakes; the word reads Failed", timing: "280ms shake, 1.8s hold" },
    { state: "Loading", moves: "A spinner in place of the glyph", timing: "until the value arrives" },
    { state: "Reduced motion", moves: "No draw, shake or rise", timing: "0ms" },
  ],
  worksWith: [
    { slug: "code-block", title: "Code Block", note: "Full code samples bring their own copy control." },
    { slug: "api-keys", title: "API keys", note: "A whole key management page; use Copy Button for one value on its own." },
    { slug: "icon-morph", title: "Icon Morph", note: "When you only need the copy-to-check glyph inside your own control." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A native button named by label in every state, so its name does not flip under the cursor. A polite status region reads \"<label>: Copied\" or \"<label>: Could not copy\", again on a repeat. Icon-only buttons show the label in a tooltip on hover and focus.",
      ],
    },
  ],
  whenToUse: ["Next to any value people paste somewhere else: links, codes, keys, commands."],
  whenNotToUse: [
    "Copying has alternatives (Copy link, Copy as Markdown): use [Split Button](/docs/split-button).",
    "A full code sample: use [Code Block](/docs/code-block).",
  ],
};

export default meta;
