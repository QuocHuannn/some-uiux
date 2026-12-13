import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "mic-selector",
  title: "Mic Selector",
  description: "A microphone picker on the kit menu: a trigger with the device name, then the devices (one checked), a mute switch and, while open, a level preview from the source you pass. Pass your own list or let it read the browser's: names stay generic until the person picks Show device names, which asks for access once and closes the stream at once. Nothing is switched here; you get the id.",
  section: "Blocks",
  category: "Voice",
  usedFor: ["Call settings", "Recording setup", "Voice agent input", "Meeting toolbar"],
  examples: [
    { title: "Mic Selector", controls: ["Devices", "Sample list This browser"], registry: ["mic-selector"] },
    { title: "Empty and disabled", controls: [], registry: ["mic-selector"] },
  ],
  registry: ["mic-selector"],
  props: [
    {
      title: "MicSelector",
      rows: [
        { name: "devices", type: "{ id, label }[]", description: "Your list (a native app, a call SDK). Without it the browser's microphones are listed with useAudioDevices." },
        { name: "value / defaultValue / onValueChange", type: "string", description: "The chosen device id. Default the first device." },
        { name: "muted / defaultMuted / onMutedChange", type: "boolean", default: "false", description: "The mute switch in the menu; the trigger icon shows it too." },
        { name: "stream / analyser / level", type: "MediaStream / AnalyserNode / number", description: "Source of the level preview in the open menu. No source, no preview: it never fakes a reading." },
        { name: "side / align", type: "\"top\" | \"bottom\" | \"auto\" / \"start\" | \"end\"", default: "\"auto\" / \"start\"", description: "Where the menu opens; it always stays in the viewport." },
        { name: "disabled", type: "boolean", default: "false", description: "Dims the trigger." },
        { name: "labels", type: "Partial<MicSelectorLabels>", description: "Every string: section, mute, show names, empty, unsupported, level, muted, loading." },
      ],
    },
    {
      title: "useAudioDevices",
      rows: [
        { name: "useAudioDevices", type: "(kind?) => { devices, loading, supported, labelled, error, requestAccess, refresh }", description: "Lists microphones (or speakers) without asking for anything, follows plugging and unplugging, and asks for access only in requestAccess(). Never throws." },
        { name: "cleanDeviceLabel", type: "(label) => string", description: "Drops the USB ids browsers append, such as (05ac:8103)." },
      ],
    },
  ],
  handles: [
    "Menu semantics from the kit Menu: radio rows, a switch row, typeahead, arrow keys, Escape and outside click.",
    "No permission prompt on mount; generic names (Microphone 1) until the person asks for real ones.",
    "Long device names truncate in the trigger and wrap cleanly in the menu.",
  ],
  states: [
    { state: "Open or close", moves: "The menu fades and lifts in from the trigger", timing: "Menu, 120ms" },
    { state: "Level preview", moves: "Bars follow the source while the menu is open and unmuted", timing: "live" },
    { state: "Muted", moves: "The trigger icon gets a slash; the preview says Muted", timing: "none" },
    { state: "Reduced motion", moves: "The menu appears at once; the preview holds a still shape", timing: "0ms" },
  ],
  worksWith: [
    { slug: "live-waveform", title: "Live Waveform", note: "useMicrophone opens the chosen device; pass its stream for the preview." },
    { slug: "call-overlay", title: "Call Overlay", note: "Has its own device menu for calls." },
    { slug: "menu", title: "Menu", note: "The menu it is built on." },
  ],
  notes: [],
  whenToUse: [
    "Let people choose and mute their microphone before or during a call or a recording.",
  ],
  whenNotToUse: [
    "Microphone and speaker together inside a call pill: use the device menu of [Call Overlay](/docs/call-overlay).",
  ],
};

export default meta;
