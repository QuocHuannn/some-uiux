import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "regenerate-menu",
  title: "Regenerate Menu",
  description: "Regenerate a reply, or open a menu to retry it shorter, longer, simpler, more detailed or with another model. A split button that spins while the new reply is on its way.",
  section: "Blocks",
  category: "Chat",
  usedFor: ["Retrying a weak answer", "Asking for a shorter or longer version", "Trying the same question on another model"],
  examples: [
    { title: "Regenerate Menu", controls: [], registry: ["regenerate-menu", "message-branches"] },
    { title: "One menu button", controls: [], registry: ["regenerate-menu"] }
  ],
  registry: ["regenerate-menu"],
  props: [
    {
      rows: [
        { name: "onRegenerate", type: "(request) => void | Promise", description: "{ kind: \"again\" } | { kind: \"style\", style } | { kind: \"model\", model }. A promise spins the icon until it settles." },
        { name: "regenerating", type: "boolean", description: "Control the spinning yourself." },
        { name: "styles", type: "RegenerateStyle[]", default: "Shorter, Longer, Simpler, More detailed", description: "{ id, label, description?, icon? }. An empty list hides the group." },
        { name: "models / model", type: "RegenerateModel[] / string", description: "{ id, name, description?, icon? } in a \"Use another model\" submenu; the current model is checked." },
        { name: "variant", type: "\"split\" | \"menu\"", default: "\"split\"", description: "split: Regenerate runs at once, the chevron opens the menu. menu: one button opens it." },
        { name: "label / disabled", type: "string / boolean", description: "Text beside the icon (e.g. \"Retry\"), and disabling it all." }
      ]
    }
  ],
  handles: [
    "Runs a plain retry from the main button and opens the menu from the chevron (or from the one button with variant=\"menu\").",
    "Offers style retries (shorter, longer, simpler, more detailed) and a submenu of models with the current one checked.",
    "Spins the icon while the returned promise is pending, ignores clicks meanwhile and keeps focus where it is.",
    "Announces what it is regenerating and when the new reply is ready."
  ],
  states: [
    { state: "Menu opens", moves: "The panel fades and rises from the button", timing: "120ms, ease out" },
    { state: "Regenerating", moves: "The icon spins", timing: "until it settles" },
    { state: "Reduced motion", moves: "The icon stays still", timing: "0ms" }
  ],
  worksWith: [
    { slug: "message-branches", title: "Message Branches", note: "Each regenerate adds a version; put the menu in its extra slot." },
    { slug: "message-actions", title: "Message Actions", note: "Its own Regenerate is a single button; use this menu when people can pick how." },
    { slug: "menu", title: "Menu", note: "Installed with it. Keyboard, typeahead and the submenu come from Menu." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- Both parts of the split button are named (\"Regenerate\", \"Regenerate options\") and have tooltips.",
        "- The menu is a Menu: arrows, typeahead, Right Arrow into the model submenu, Escape back to the button.",
        "- Model rows are radio items, so the current model is announced as checked."
      ]
    }
  ],
  whenToUse: ["Under an assistant reply when people may want a different take, not just the same question again."],
  whenNotToUse: ["A simple retry next to copy and thumbs: [Message Actions](/docs/message-actions) has one."]
};

export default meta;
