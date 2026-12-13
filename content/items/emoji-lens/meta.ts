import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "emoji-lens",
  title: "Emoji Lens",
  description: "A headline whose letters turn into native emoji under the pointer and back into letters when it leaves. Nothing shifts, nothing downloads.",
  section: "Components",
  category: "Text Animation",
  usedFor: [],
  examples: [
    {
      title: "Emoji Lens",
      controls: [
        "Mode",
        "Lens Pop Burst",
        "Radius",
        "120px",
        "Cursor",
        "Hide Auto"
      ],
      registry: [
        "emoji-lens"
      ],
    }
  ],
  registry: [
    "emoji-lens"
  ],
  props: [
    {
      rows: [
        {
          name: "text",
          type: "string",
          description: "The headline. It stays real text, so it is selectable and read as written."
        },
        {
          name: "mode",
          type: "\"lens\" | \"pop\" | \"burst\"",
          default: "\"lens\"",
          description: "lens: emoji grow with closeness to the pointer, biggest under it. pop: a letter flips as the pointer passes and flips back after hold, one at a time. burst: a click or tap spreads emoji out from the point, then they settle."
        },
        {
          name: "emoji",
          type: "string[]",
          default: "AI and dev set",
          description: "Emoji to draw from. Each letter gets one by its position, so it never flickers. The default set is round and compact. Punctuation and spaces stay as they are."
        },
        {
          name: "radius",
          type: "number (px)",
          default: "120",
          description: "How far the pointer reaches."
        },
        {
          name: "hold",
          type: "number (ms)",
          default: "600",
          description: "Pop only: how long a flipped letter stays an emoji."
        },
        {
          name: "seed",
          type: "number",
          default: "0",
          description: "Changes which emoji lands on which letter."
        },
        {
          name: "cursor",
          type: "\"auto\" | \"hide\"",
          default: "\"hide\"",
          description: "lens and pop: hide hides the system cursor over the headline, so the grown emoji is the only thing under the pointer; auto keeps it. burst always shows a pointer. Touch and reduced motion are left alone."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Turns the effect off."
        },
        {
          name: "Emoji look",
          type: "-",
          description: "The emoji look depends on the OS: Apple Color Emoji on macOS and iOS, Segoe UI Emoji on Windows, Noto Color Emoji on Linux and Android. Test on the platforms you ship to."
        },
        {
          name: "Emoji font",
          type: "-",
          description: "Native: Apple Color Emoji, Segoe UI Emoji or Noto Color Emoji, so nothing is downloaded. Each platform draws its own, and that is expected."
        },
        {
          name: "Layout",
          type: "-",
          description: "Every letter keeps its own box and the emoji is drawn over it, so the line never shifts or re-wraps."
        },
        {
          name: "Touch",
          type: "-",
          description: "A finger dragging across the headline drives it; a vertical swipe still scrolls the page."
        },
        {
          name: "Accessibility",
          type: "-",
          description: "Screen readers get the text once; the emoji layer is aria-hidden. prefers-reduced-motion renders plain text with no effect. Pauses offscreen and in hidden tabs."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A big marketing headline that invites the pointer, on a landing page or a launch page."
  ],
  whenNotToUse: [
    "Body copy or anything the user must read to act: the letters swap out under the pointer.",
    "One changing word in a headline: use [Word Rotate](/docs/word-rotate)."
  ]
};

export default meta;
