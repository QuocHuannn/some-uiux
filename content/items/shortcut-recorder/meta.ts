import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "shortcut-recorder",
  title: "Shortcut Recorder",
  description: "A settings field that records a keyboard shortcut. Held modifiers light up as keys while you build the chord, a combination that is already taken asks before it is used, Escape cancels, Backspace clears and reset restores the default. It records in the format Keyboard Shortcuts reads.",
  section: "Components",
  category: "Forms",
  usedFor: ["Custom shortcuts in an app's settings", "A global hotkey for a desktop assistant", "Rebinding the send or stop key of a chat", "Shortcut fields in a command or macro editor"],
  examples: [
    { title: "Shortcut Recorder", controls: ["Platform", "Auto Mac PC", "State", "Default Disabled"], registry: ["shortcut-recorder"] },
    { title: "Bound to an action", controls: [], registry: ["shortcut-recorder", "keyboard-shortcuts"] },
  ],
  registry: ["shortcut-recorder"],
  props: [
    {
      rows: [
        { name: "label / hideLabel", type: "string / boolean", description: "What the shortcut does; hideLabel keeps it for screen readers only. Required." },
        { name: "value / defaultValue", type: "string | null", default: "null", description: "The shortcut in the format of Keyboard Shortcuts: \"mod+shift+k\" (⌘ on a Mac, Ctrl elsewhere). null is none." },
        { name: "onValueChange", type: "(value, { replaced }) => void", description: "A new shortcut, or null when cleared. replaced is the binding it was taken from after Use anyway, so you can unbind it there." },
        { name: "resetValue", type: "string | null", default: "defaultValue", description: "What the reset button restores. The button shows only when the value differs." },
        { name: "bindings", type: "{ shortcut, label }[]", description: "Shortcuts already in use. Recording one asks before taking it; any spelling matches (cmd+k, meta+k, mod+k)." },
        { name: "warnReserved", type: "boolean", default: "true", description: "Also ask about combinations the browser or system keeps: ⌘W, ⌘T, ⌘Q, ⌘C, ⌘V and others." },
        { name: "requireModifier", type: "boolean", default: "true", description: "Ask for ⌘/Ctrl, ⌥/Alt or ⌃ so the shortcut cannot fire while typing. Function keys always pass." },
        { name: "platform", type: '"mac" | "pc"', default: "the visitor's", description: "Key labels: ⌘ ⌥ ⇧ ⌃, or Ctrl Alt Shift Win." },
        { name: "placeholder / description", type: "string / ReactNode", default: '"Record shortcut"', description: "Text in the empty field, and a line under it." },
        { name: "disabled / id / className", type: "-", description: "No recording and dimmed; id of the field button; classes for the wrapper." },
      ],
    },
  ],
  handles: [
    "Letters and digits read from the physical key, so ⌥K records alt+k, not ˚, and other keyboard layouts record the Latin letter",
    "Symbols typed with Shift (?, !) kept as the symbol, the way Keyboard Shortcuts matches them on any layout",
    "Modifier-only presses: the keys light up and wait for the rest of the chord",
    "A combination without ⌘/Ctrl, ⌥/Alt or ⌃: a nudge, and recording goes on",
    "A combination used by another action or kept by the browser: Use anyway or Cancel, with the old binding reported",
    "Escape cancels without closing an enclosing dialog; Backspace or Delete clears; Tab leaves the field",
    "Keys pressed while recording never reach the page's own shortcuts",
    "Leaving the field while recording stops it; IME composition is ignored",
  ],
  states: [
    { state: "Recording", moves: "The soft focus ring stays on and a red dot breathes; held modifiers appear as pressed keys", timing: "1.2s breath" },
    { state: "New key", moves: "Each key that was not there pops in, 35ms after the one before it", timing: "180ms, spring" },
    { state: "Saved", moves: "The keys sit pressed for a moment, then rise", timing: "700ms" },
    { state: "Conflict", moves: "An amber ring and amber keys; the message folds open with Use anyway and Cancel", timing: "glide" },
    { state: "Reset / clear buttons", moves: "Appear from 75% scale when they have something to do", timing: "120ms, ease out" },
    { state: "Reduced motion", moves: "No pop, breath or fold: everything changes at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "keyboard-shortcuts", title: "Keyboard Shortcuts", note: "Run a recorded shortcut with useShortcuts and list it in the ? sheet; the format is the same." },
    { slug: "kbd", title: "Kbd", note: "The keys in the field are Kbd." },
    { slug: "settings-layout", title: "Settings layout", note: "A row per action in a Shortcuts section." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "The field is a button: Enter or Space starts recording, then the next combination is taken. Escape cancels, Backspace or Delete clears, Tab leaves. Outside recording, Backspace or Delete clears the shortcut. Reset and Clear are their own Tab stops.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The button is named by the label and the shortcut in words (\"Open command menu, Command K\") and has aria-pressed while recording. Starting, cancelling, saving and conflicts are announced in a polite live region; the hint line is tied to the button with aria-describedby.",
      ],
    },
    {
      title: "When to use it instead of Keyboard Shortcuts",
      paragraphs: [
        "Keyboard Shortcuts lists and runs an app's shortcuts. Shortcut Recorder lets people choose them. Use both: record into your settings, then pass the saved strings to useShortcuts and the sheet.",
      ],
    },
  ],
  whenToUse: ["Letting people choose or change a shortcut in settings."],
  whenNotToUse: ["Showing or running fixed shortcuts: use [Keyboard Shortcuts](/docs/keyboard-shortcuts), and [Kbd](/docs/kbd) for a hint next to a button."],
};

export default meta;
