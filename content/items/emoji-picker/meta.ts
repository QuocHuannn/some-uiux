import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "emoji-picker",
  title: "Emoji Picker",
  description:
    "Search about 1,900 native emoji by name, keyword or shortcode, jump between categories, pick a skin tone, and keep the ones you use at the top. A keyboard grid, a preview row, and a list that loads only when a picker first opens. Inline, or in a popover from any button.",
  section: "Components",
  category: "Forms",
  usedFor: ["Insert an emoji into a message or note", "Pick a status or project emoji", "React to a message", "Choose an icon for a workspace or channel"],
  examples: [{ title: "Emoji Picker", controls: ["Clear recently used"], registry: ["emoji-picker"] }],
  registry: ["emoji-picker"],
  props: [
    {
      title: "EmojiPicker",
      rows: [
        { name: "onSelectrequired", type: "(pick: { emoji, base, name, shortcode, skin }) => void", default: "required", description: "A pick. emoji has the skin tone applied when the emoji takes one; base is without it; shortcode has no colons." },
        { name: "skinTone / defaultSkinTone / onSkinToneChange", type: "0 – 5", default: "0", description: "Default yellow, then light to dark. Hands and people show in the tone; the hand next to the search box changes it." },
        { name: "recent / defaultRecent / onRecentChange", type: "string[]", description: "Controlled recents, newest first, to sync them across devices. Leave unset and the picker keeps its own." },
        { name: "recentLimit", type: "number", default: "24", description: "How many recents to keep: three rows of eight." },
        { name: "persist", type: "string | false", default: "\"su-emoji-picker\"", description: "The localStorage key for the picker's own recents and tone, read after mount. false keeps them in memory only." },
        { name: "categories", type: "(\"recent\" | category)[]", description: "Sections to show, in order: recent, smileys, people, nature, food, travel, activities, objects, symbols, flags." },
        { name: "perLine / size / height", type: "number / \"sm\" | \"md\" | \"lg\" / number", default: "8 / \"md\" / 288", description: "Cells per row, cell size (32, 36 or 40px) and the height of the scrolling grid." },
        { name: "data", type: "() => Promise<EmojiItem[]>", description: "Replaces the built-in English list, for another language or a trimmed set. loadEmojiData() returns the built-in one." },
        { name: "hideUnsupported", type: "boolean", default: "true", description: "Drops emoji newer than the device can draw, measured once on a small canvas, so nobody sees empty boxes." },
        { name: "preview", type: "boolean", default: "true", description: "The row at the bottom with the active emoji large, its name and its shortcode." },
        { name: "frame", type: "boolean", default: "true", description: "Its own card. false inside a surface that already has one." },
        { name: "autoFocus / placeholder / aria-label", type: "boolean / string / string", default: "false / \"Search emoji\"", description: "Focus and wording." },
      ],
    },
    {
      title: "EmojiPickerPopover",
      rows: [
        { name: "trigger", type: "ReactElement", default: "a smile button", description: "The button that opens it. Give it an aria-label when it only shows an icon." },
        { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void", description: "Controlled or uncontrolled open state." },
        { name: "closeOnSelect", type: "boolean", default: "true", description: "false keeps it open to add several in a row, as reactions do." },
        { name: "side / align", type: "top | bottom | left | right / start | center | end", default: "bottom / start", description: "Where it opens; it flips when there is no room." },
        { name: "panelClassName", type: "string", description: "Classes for the floating panel." },
        { name: "…EmojiPickerProps", type: "", description: "Everything the inline picker takes, except frame, autoFocus and onClose." },
      ],
    },
  ],
  handles: [
    "Searches names, keywords and shortcodes as you type, ranks the emoji people use most first, and Enter picks the top result.",
    "Moves through a grid with one tab stop: the arrows by cell and row, Home and End to the ends of a row (with Ctrl, of the grid), Page Up and Page Down by five rows; any letter goes back to the search.",
    "Jumps between categories from a toolbar, with sticky section headers in the grid.",
    "Applies the chosen skin tone to every hand and person, including sequences like technologist (🧑🏽‍💻), and lists the tones as a radio group.",
    "Keeps recently used emoji at the top, one entry per emoji whatever its tone, in localStorage or in memory, shared by every picker on the page.",
    "Loads its list on first open as a separate chunk, so importing the picker costs a few KB, and hides emoji the device cannot draw.",
  ],
  states: [
    { state: "First render", moves: "Nothing. The grid paints as it is; a loading placeholder shows until the list arrives", timing: "none" },
    { state: "Popover opens", moves: "It fades in and settles from slightly off", timing: "kit popover" },
    { state: "Category jump", moves: "The grid scrolls to the section", timing: "smooth scroll" },
    { state: "Reduced motion", moves: "The category jump is instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "reaction-bar", title: "Reaction Bar", note: "Uses it behind More in its add-reaction popover, and reads emoji names from its list." },
    { slug: "comment", title: "Comment", note: "Its reaction button opens this picker." },
    { slug: "chat-composer", title: "Chat Composer", note: "Its emoji button is an EmojiPickerPopover that inserts at the caret." },
  ],
  notes: [
    {
      title: "Data",
      paragraphs: [
        "The list is generated from an open-source emoji dataset (MIT; see THIRD_PARTY_NOTICES.md): about 1,900 emoji in nine categories with their names, shortcodes, keywords and the Emoji version each one arrived in. The glyphs are the reader's own emoji font, no images. It lives in emoji-data.ts and is loaded with a dynamic import the first time a picker mounts, then shared.",
        "For another language or a smaller set, pass data: a function that resolves to items of the same shape.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "- The grid follows the ARIA grid pattern with a row group per category and one cell in the Tab order (roving tabindex).",
        "- Escape clears the search first; a second Escape closes the popover and returns focus to its trigger.",
        "- The category bar is a toolbar with one tab stop and arrow keys.",
        "- Skin tones are a radio group; Escape closes it and returns to the tone button.",
        "- The number of results is announced in a polite live region.",
      ],
    },
  ],
  whenToUse: ["Letting people put an emoji into text they write.", "Picking one emoji as a small piece of identity: a status, a project, a channel."],
  whenNotToUse: [
    "A quick reaction on a message: use [Reaction Bar](/docs/reaction-bar), which opens this only behind More.",
    "Choosing from a few fixed icons: use a [Segmented Control](/docs/segmented-control) or a menu.",
  ],
};

export default meta;
