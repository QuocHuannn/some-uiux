import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ui-sounds",
  title: "UI Sounds",
  description:
    "Nine short sounds for an interface, made in code with no audio files: tap, on, off, open, close, tick, success, error and notify. Off until the app or the person turns them on. An attribute gives buttons and switches their sound as they are, and a small control turns it all on, off or down.",
  section: "Components",
  category: "Feedback",
  usedFor: ["Counters, kiosks and tools used without looking", "A long task that ends while someone looks elsewhere", "Apps where a person can choose to hear what happened"],
  examples: [
    { title: "UI Sounds", controls: [], registry: ["ui-sounds"] },
    { title: "At the till", controls: ["Card reader"], registry: ["ui-sounds"] },
    { title: "A choice that is remembered", controls: [], registry: ["ui-sounds"] },
  ],
  registry: ["ui-sounds"],
  props: [
    {
      title: "UiSoundProvider",
      rows: [
        { name: "enabled / defaultEnabled / onEnabledChange", type: "boolean / boolean / (on) => void", default: "- / false / -", description: "Whether sounds play. They are off until something turns them on." },
        { name: "volume / defaultVolume / onVolumeChange", type: "number / number / (volume) => void", default: "- / 0.5 / -", description: "From 0 to 1, for every sound." },
        { name: "auto", type: "boolean", default: "false", description: "Gives every button, switch, tab and menu inside its sound. Without it, only what carries data-su-sound." },
        { name: "storageKey", type: "string", description: "Remembers the choice in this browser under this key, in every tab. Left out, nothing is stored." },
        { name: "sounds", type: "{ [name]: { at?, hz, to?, wave?, peak, attack?, length }[] }", description: "Your own notes for some of the sounds. An empty list silences one." },
      ],
    },
    {
      title: "useUiSound()",
      rows: [
        { name: "play", type: "(name, { level?, background? }) => void", description: "Plays a sound. level makes it softer than the setting; background also plays it in a hidden tab. Outside a provider it does nothing." },
        { name: "enabled / setEnabled", type: "boolean / (on) => void", description: "Read or change the choice." },
        { name: "volume / setVolume", type: "number / (volume) => void", description: "From 0 to 1." },
      ],
    },
    {
      title: "data-su-sound",
      rows: [
        { name: "\"auto\"", type: "attribute", description: "On a control or around several: a button taps, a switch goes on or off, a fold opens or closes, a tab and each step of a native range tick." },
        { name: "\"tap\", \"tick\", \"notify\", …", type: "attribute", description: "This sound on every press." },
        { name: "\"none\"", type: "attribute", description: "Silent, also under auto. For a button whose sound comes later, with the answer." },
      ],
    },
    {
      title: "UiSoundControl",
      rows: [
        { name: "label", type: "string", default: "\"Interface sounds\"", description: "The name of the switch for screen readers." },
        { name: "showState / stateLabels", type: "boolean / { on, off }", default: "false / \"Sound on\", \"Sound off\"", description: "Writes the state beside the speaker." },
        { name: "showVolume / volumeLabel", type: "boolean / string", default: "false / \"Volume\"", description: "A slider beside it. Letting go plays a sound at the new volume." },
      ],
    },
  ],
  handles: [
    "A switch that refused the change makes no sound, because the sound follows its state and not the press.",
    "Nothing plays before the first press on a page, in a hidden tab unless you ask for it, or so late that it no longer belongs to the press.",
    "One audio context for the whole page, made with the first sound and put to sleep when it has been quiet for a moment.",
    "At most three sounds at once and never the same one twice in a row, so quick presses do not pile up.",
    "Under auto, menus and dialogs drawn in a portal are covered too, by mouse and by keyboard.",
  ],
  states: [
    { state: "Tap, tick", moves: "One dry click", timing: "70ms, 34ms" },
    { state: "On, open", moves: "Two notes up, or one that rises", timing: "210ms, 150ms" },
    { state: "Off, close", moves: "Two notes down, or one that falls", timing: "200ms, 140ms" },
    { state: "Success", moves: "Three notes up", timing: "510ms" },
    { state: "Error", moves: "Two dull notes down", timing: "360ms" },
    { state: "Notify", moves: "A small bell, twice", timing: "570ms" },
    { state: "Reduced motion", moves: "Sounds stay as chosen; the speaker changes at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "switch", title: "Switch", note: "Gets its on and off from the row around it." },
    { slug: "toast", title: "Toast", note: "Shows what success, error and notify say." },
    { slug: "dtmf-keypad", title: "DTMF Keypad", note: "Brings its own key tones for a call." },
  ],
  notes: [
    {
      title: "Usage",
      paragraphs: [
        "Wrap the app in UiSoundProvider and put a UiSoundControl in its settings. Presses are heard on their way through the provider, so controls need no wrapper.",
        "Tabs and lists that choose with the arrow keys, and sliders that are not a native range, send no click. Call play(\"tick\") from their change callback.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "A sound never says something the screen does not. Keep the text, the state or the message it goes with.",
        "Reduced motion does not mute the sounds, and muting them does not still the motion: they are two different wishes. Phones that are set to silent stay silent.",
      ],
    },
  ],
  whenToUse: ["People work with their eyes elsewhere: a till, a scanner, a kitchen screen.", "The person asked for it in the settings."],
  whenNotToUse: ["As the only sign that something happened.", "On a public page nobody has set up: leave it off.", "Playing music or speech: use [Media Player](/docs/media-player)."],
};

export default meta;
