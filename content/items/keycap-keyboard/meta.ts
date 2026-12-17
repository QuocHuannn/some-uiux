import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "keycap-keyboard",
  title: "Keycap Keyboard",
  description:
    "A board of keycaps you can type on, with the text above it. Physical keys and presses sink the matching cap with a fast drop and a springy return and light the board under it, so quick typing leaves a fading trail. Letters print in capitals, the number row shows both characters, and Shift or Caps Lock swap the legends live. Your own rows make a keypad or a macro pad.",
  section: "Components",
  category: "Text Animation",
  usedFor: ["A try-it moment on a page for a keyboard-first product", "Teaching which keys a shortcut uses", "A keypad with a read-out of your own"],
  examples: [
    { title: "Keycap Keyboard", controls: ["Layout", "Fit the width Full Letters", "Hears keys", "When focused Anywhere on the page"], registry: ["keycap-keyboard", "segmented-control"] },
    { title: "Door code pad", controls: [], registry: ["keycap-keyboard"] },
  ],
  registry: ["keycap-keyboard"],
  props: [
    {
      rows: [
        { name: "value / defaultValue", type: "string", default: '""', description: "The text, controlled or starting." },
        { name: "onValueChange", type: "(value: string) => void", description: "Every change, with the whole text." },
        { name: "layout", type: '"auto" | "full" | "letters"', default: '"auto"', description: "full: number row, punctuation and modifier keys, fifteen units a row; letters: the three alphabet rows over a space row. auto shows full when the board is at least 560px wide, by container query." },
        { name: "keys", type: "string[][]", description: 'Your own rows instead of a layout: characters, or "enter", "backspace", "space", "caps", "tab", "shift", "ctrl", "alt", "meta", "gap", with an optional width after a colon ("space:4").' },
        { name: "maxLength", type: "number", default: "500", description: "Longest text kept; the oldest characters are trimmed first." },
        { name: "capture", type: '"board" | "page"', default: '"board"', description: "board types while focus is inside it. page also hears keys typed anywhere, except in other fields and with Ctrl, Alt or Cmd." },
        { name: "placeholder", type: "string", default: '"Press any key"', description: "Text in the empty display." },
        { name: "showText", type: "boolean", default: "true", description: "The typed text above the board. Turn it off to show the value yourself." },
        { name: "label", type: "string", default: '"Keycaps"', description: "Accessible name of the board." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root." },
      ],
    },
  ],
  handles: [
    "Matches physical keys to caps by their position (KeyboardEvent.code), so whatever the person's layout, the cap in that position lights, and types the character the key really produced",
    "Writes a press as one data attribute on the cap: React renders only for the text and for Shift or Caps Lock",
    "Sizes every cap, gap, radius and legend from one unit set by a container query, from a 320px phone to 54px caps",
    "Repeats Backspace while a cap is held, and latches Shift from a press for the next character",
    "Passes shortcuts with Ctrl, Alt or Cmd through untouched and never takes keys typed in other fields",
    "Keeps the newest line in view by laying the text out from the bottom",
  ],
  states: [
    { state: "Key down", moves: "The cap drops into its housing and the board lights under it", timing: "35ms" },
    { state: "Key up", moves: "The cap springs back past rest; the light fades", timing: "200ms, light 700ms" },
    { state: "Typing", moves: "New characters rise in; the caret holds still", timing: "140ms" },
    { state: "Idle", moves: "The caret blinks again", timing: "after 600ms" },
    { state: "Reduced motion", moves: "No travel, no character rise, no blink; the light and legends still change", timing: "instant" },
  ],
  worksWith: [
    { slug: "kbd", title: "Kbd", note: "A key in running text." },
    { slug: "shortcut-recorder", title: "Shortcut Recorder", note: "Records a key combination into a setting." },
    { slug: "prompt-keyboard", title: "Prompt Keyboard", note: "An illustration of a keyboard typing prompts on its own." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Caps are buttons. A character cap is named by its character, the others by what they do (Backspace, Enter, Shift, Caps Lock); Shift and Caps Lock report a pressed state. The board is a group with one Tab stop: arrow keys move between caps, Home and End go to the first and last, and Enter or Space presses the focused cap.",
        "What you type sits in a textbox called Typed text, multi-line and not editable directly; focus it and type. It is a demo surface, not a form field: use a real input to collect text.",
      ],
    },
  ],
  whenToUse: ["A playful hero or try-it moment where typing should feel physical.", "A keypad or macro pad with a few large keys and your own read-out."],
  whenNotToUse: ["Collecting text in a form: use [Input](/docs/input) or [Textarea](/docs/textarea).", "An on-screen keyboard for accessibility needs: people already have the platform's."],
};

export default meta;
