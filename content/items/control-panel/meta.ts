import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "control-panel",
  title: "Control Panel",
  description:
    "A tweak panel drawn from a settings object. Each key becomes a row whose field fits its type (number, switch, choice, select, text, colour, vector, XY pad, angle, live monitor or action buttons), folders nest and fold, and separators divide. The values come back as one flat object keyed like the settings and typed from them, with a callback for every change and one when a change settles. The header resets everything to the defaults and copies the values as JSON.",
  section: "Blocks",
  category: "Workspace",
  usedFor: ["Tuning a visual effect, a shader or an animation while you build it", "Model and generation settings in a playground", "A design-token or theme lab", "A debug panel beside a canvas or a live preview"],
  examples: [
    { title: "Control Panel", controls: [], registry: ["control-panel"] },
    { title: "Dense, collapsible, with actions", controls: [], registry: ["control-panel"] },
  ],
  registry: ["control-panel"],
  props: [
    {
      rows: [
        { name: "settings", type: "ControlSettings", description: "One entry per key, drawn in order. Each has a type and the options of its field, plus label (default: the key in words), hint and disabled." },
        { name: "type: \"number\"", type: "{ min?, max?, step?, unit?, format? }", description: "A slider with a scrubbable number beside it when min and max are set; the number alone otherwise." },
        { name: "type: \"switch\" | \"text\" | \"color\"", type: "{ defaultValue?, … }", description: "A switch; a text input that commits on Enter or blur; a colour swatch that opens the picker." },
        { name: "type: \"choice\" | \"select\"", type: "{ options: { value, label }[] }", description: "A segmented control for a few short options, a native select for more." },
        { name: "type: \"vector\" | \"xy\" | \"angle\"", type: "the field's own options", description: "A Vector Field, an XY Pad or an Angle Field." },
        { name: "type: \"monitor\"", type: "{ read: () => number, min?, max?, format?, interval? }", description: "A live, read-only Monitor Field. It holds no value." },
        { name: "type: \"action\"", type: "{ actions: { value, label }[], onAction(value) }", description: "A row of buttons. It holds no value." },
        { name: "type: \"folder\" | \"separator\"", type: "{ settings, defaultOpen? } | {}", description: "A folding group whose keys sit in the same flat values, or a rule." },
        { name: "values", type: "Partial<ControlValues<S>>", description: "Values held outside; those given win over the panel's own." },
        { name: "onValueChange", type: "(key, value, values) => void", description: "Every change: each move of a drag, each key, each keystroke." },
        { name: "onValueCommit", type: "(key, value, values) => void", description: "Once a change settles: a drag released, a key, a choice made, a text field left. Colours commit with every change." },
        { name: "title", type: "ReactNode", description: "The header's title; it names the panel region." },
        { name: "resettable / copyable", type: "boolean", default: "true", description: "Reset (disabled while nothing differs from the defaults) and Copy as JSON in the header." },
        { name: "collapsible / defaultCollapsed", type: "boolean", default: "false", description: "The title folds the whole panel." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "Denser rows and smaller labels." },
        { name: "defaultValues(settings)", type: "function", description: "The starting values as one flat object, for holding them outside." },
      ],
    },
  ],
  handles: [
    "Builds every row from the kit's fields: Slider and Scrub Input, Switch, Segmented Control, Select, Input, Color Picker, Vector Field, XY Pad, Angle Field, Monitor Field and Button.",
    "Types the values from the settings object: a number entry gives a number, a vector a number[], an xy a point, and folder keys sit beside the rest.",
    "Rows are memoised on their value, so dragging one field redraws only its row, and monitor rows read without rendering at all.",
    "Lays rows out label-beside-control from 320px of panel width and stacks them below, so it fits a sidebar, a sheet and a phone.",
    "Reset puts every changed value back (reporting each as a change and a commit) and hands focus to Copy, since Reset turns itself off; both say what happened through a polite status.",
    "Folders and the whole panel fold with the kit's Fold, with aria-expanded on their headers.",
  ],
  states: [
    { state: "Rest", moves: "Rows at their defaults; Reset is disabled", timing: "none" },
    { state: "Changed", moves: "Reset turns on; the field moves as its own component does", timing: "per field" },
    { state: "Folder or panel folding", moves: "Rows open and close by height, the chevron turns a quarter", timing: "base duration, ease out" },
    { state: "Copied or reset", moves: "A status is announced; Copy reads Copied (or Failed when the clipboard is refused) for 1.6s at the same width", timing: "none" },
    { state: "Reduced motion", moves: "Folds open and close at once; monitors read once a second", timing: "0ms" },
  ],
  worksWith: [
    { slug: "inspector-panel", title: "Inspector Panel", note: "Properties of a selected node, with mixed values, locks and validation." },
    { slug: "xy-pad", title: "XY Pad", note: "The two-axis field on its own." },
    { slug: "monitor-field", title: "Monitor Field", note: "The live row on its own." },
  ],
  notes: [],
  whenToUse: [
    "Tuning something live while building or demoing it, where the settings are best described as data.",
    "A playground of parameters whose values you want back as one object or as JSON.",
  ],
  whenNotToUse: [
    "Properties of a selected object, with several selected and fields that lock: use [Inspector Panel](/docs/inspector-panel).",
    "A settings page that saves to an account: use the form components with [Settings Layout](/docs/settings-layout).",
  ],
};

export default meta;
