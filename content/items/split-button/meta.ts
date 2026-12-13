import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "split-button",
  title: "Split Button",
  description: "One button that does the usual thing at once, joined to a chevron that opens the other ways to do it: Run ▾, Save ▾, Send ▾.",
  section: "Components",
  category: "Actions",
  usedFor: ["Run on everything, or on a selection", "Save, with save as and export in the menu", "Send now, or schedule", "A button whose default action people pick once and reuse"],
  examples: [
    { title: "Split button", controls: [], registry: ["split-button", "dialog"] },
    { title: "Choose the default action", controls: [], registry: ["split-button"] }
  ],
  registry: ["split-button"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "Label of the main button. It ends in \"…\" when the row is too narrow." },
        { name: "onClick", type: "(event) => void", description: "The main action. Every other Button prop (icon, loading, type, form, aria-*) goes to the main button too." },
        { name: "items", type: "DropdownItem[] | DropdownSection[]", description: "Menu rows: actions, links, toggles, radio and checkbox rows, submenus, with icons, descriptions and badges." },
        { name: "onSelect", type: "(item, event) => void", description: "A row was picked. For links, event.preventDefault() cancels the navigation." },
        { name: "variant", type: "\"primary\" | \"secondary\" | \"ghost\" | \"destructive\"", default: "\"primary\"", description: "The Button look, on both halves." },
        { name: "size", type: "\"xs\" | \"sm\" | \"md\" | \"lg\"", default: "\"md\"", description: "24 to 36px high; taller on touch screens." },
        { name: "menuLabel", type: "string", default: "\"More options\"", description: "Names the chevron, its tooltip and the menu. Say what they hold: \"More run options\"." },
        { name: "loading", type: "boolean", default: "false", description: "Spinner on the main button, which ignores clicks; the chevron stays focusable but does not open." },
        { name: "disabled / menuDisabled", type: "boolean", default: "false", description: "Turn off both halves, or only the chevron." },
        { name: "align / side / menuWidth", type: "\"start\" | \"end\" / \"top\" | \"bottom\" | \"auto\" / number | \"trigger\"", default: "\"end\" / \"auto\"", description: "Menu placement. By default it opens under the chevron, toward the side with more room." },
        { name: "open / onOpenChange", type: "boolean", description: "Control the menu." },
        { name: "className / buttonClassName", type: "string", description: "Classes on the wrapper / on the main button." }
      ]
    }
  ],
  handles: [
    "Runs the main action from the main button and opens the menu from the chevron, two separate Tab stops with their own names.",
    "Opens the menu with Enter, Space, ↓ or ↑ on the chevron; arrows, Home, End, typeahead and submenus inside; Escape and a click outside close it and return focus to the chevron.",
    "Keeps the main button focusable while loading and ignores its clicks; the chevron does not open meanwhile.",
    "Draws one seam between the halves in every variant, and keeps the chevron in its pressed look while the menu is open.",
    "Shrinks the label with \"…\" in a narrow row instead of pushing the chevron out."
  ],
  states: [
    { state: "Press", moves: "The pressed half shrinks to 97%", timing: "120ms, ease out" },
    { state: "Menu opens", moves: "The chevron turns over; the panel fades and rises from it", timing: "120ms, ease out" },
    { state: "Loading", moves: "A spinner replaces the icon and a band sweeps the label", timing: "until it settles" },
    { state: "Reduced motion", moves: "No shrink, no turn, no sweep", timing: "0ms" }
  ],
  worksWith: [
    { slug: "button", title: "Button", note: "Installed with it: both halves are Buttons and take its variants and sizes." },
    { slug: "dropdown", title: "Dropdown", note: "Installed with it: the menu is a Dropdown, so its row kinds all work." },
    { slug: "regenerate-menu", title: "Regenerate Menu", note: "A ready split button for retrying an assistant reply." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- Both halves are real buttons: the main one is named by its label, the chevron by menuLabel (also its tooltip), with aria-haspopup, aria-expanded and aria-controls.",
        "- The menu is a Menu: role=menu with menuitem, menuitemradio and menuitemcheckbox rows, roving focus, typeahead, and focus back on the chevron when it closes.",
        "- While loading, the main button stays in the Tab order with aria-busy, so focus is never lost; the chevron is marked aria-disabled.",
        "- When picking a row changes what the main button does, say so in a status line: the new label alone is not announced."
      ]
    }
  ],
  whenToUse: ["One action people take most of the time, with a few close variants of it.", "A default people choose once and then repeat, like what an eval runs on."],
  whenNotToUse: ["Unrelated actions: use a [Dropdown](/docs/dropdown) or a row of buttons.", "Two equally common actions: show two buttons."]
};

export default meta;
