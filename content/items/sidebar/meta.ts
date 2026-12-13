import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "sidebar",
  title: "Sidebar",
  description: "An app sidebar that folds to an icon rail and becomes a sheet on phones, built from parts or from a tree. Plus a docs variant with filters, counts and Pro marks. This site's own sidebar and the account pages run on it.",
  section: "Blocks",
  category: "Layout",
  usedFor: [
    "App navigation tree",
    "Agent workspace switcher",
    "Docs navigation",
    "Icon rail layout",
    "Mobile nav sheet"
  ],
  examples: [
    {
      title: "Sidebar",
      controls: [],
      registry: [
        "sidebar"
      ],
    },
    {
      title: "Icon rail",
      controls: [],
      registry: [
        "sidebar"
      ],
    },
    {
      title: "Open switcher with gradient avatars",
      controls: [],
      registry: [
        "sidebar"
      ],
    },
    {
      title: "Docs sidebar",
      controls: [],
      registry: [
        "sidebar"
      ],
    }
  ],
  registry: [
    "sidebar"
  ],
  props: [
    {
      rows: [
        {
          name: "storageKey",
          type: "string",
          description: "Remembers the collapse in localStorage (<key>:collapsed). Pair it with sidebarBootScript([key]) in a <head> script so a server-rendered page paints collapsed, with no flash."
        },
        {
          name: "defaultCollapsed / collapsed / onCollapsedChange",
          type: "boolean / boolean / (v) => void",
          default: "false",
          description: "Start as the rail, or control it."
        },
        {
          name: "hotkey",
          type: "boolean",
          default: "true",
          description: "Cmd+B on macOS, Ctrl+B elsewhere; ignored while typing in a field. Nested in another sidebar's layout, only while focus is inside it."
        },
        {
          name: "mobileBelow",
          type: "number",
          default: "768",
          description: "Below this width the sidebar is a modal sheet opened by SidebarTrigger."
        }
      ]
    },
    {
      rows: [
        {
          name: "label",
          type: "string",
          default: "\"Sidebar\"",
          description: "Accessible name of the landmark and the sheet."
        },
        {
          name: "landmark",
          type: "boolean",
          default: "true",
          description: "Render as an aside landmark. Set false when the sidebar is nested inside another landmark or shown as a demo."
        },
        {
          name: "collapsible",
          type: "boolean | \"offcanvas\"",
          default: "true",
          description: "true collapses to the 56px icon rail (branches open flyouts on hover or click); \"offcanvas\" hides it fully (width 0, inert); false never collapses."
        },
        {
          name: "width",
          type: "number",
          default: "256",
          description: "Expanded width in px."
        },
        {
          name: "sticky / top",
          type: "boolean / number",
          default: "true / 0",
          description: "Stick to the viewport (fill its height below `top`), or fill the parent."
        },
        {
          name: "sheetHeader",
          type: "ReactNode",
          description: "The sheet's top row, beside its close button."
        },
        {
          name: "Motion",
          type: "-",
          description: "Collapsing and expanding ease the width over 180ms. Opening, the labels fade in and slide 10px into place one after another down each list (30ms apart, at most four rows apart); closing, they fade out together in 120ms. Reduced motion: instant."
        }
      ]
    },
    {
      rows: [
        {
          name: "toggle",
          type: "boolean | { collapse, expand }",
          description: "Puts a SidebarTrigger at the end of the first row (a logo or switcher). In the rail that row gives way and the toggle takes its place. Not shown in the mobile sheet, which has its own close button."
        }
      ]
    },
    {
      rows: [
        {
          name: "label",
          type: "string",
          default: "\"Toggle sidebar\"",
          description: "Its name on mobile, where it opens the sheet (and on desktop without labels)."
        },
        {
          name: "labels",
          type: "{ collapse, expand }",
          description: "Its name and tooltip on desktop by state, e.g. \"Hide sidebar\" / \"Show sidebar\". The tooltip adds the shortcut."
        },
        {
          name: "look",
          type: "\"ghost\" | \"field\" | \"float\"",
          default: "\"ghost\"",
          description: "field matches a search field (36px, fill, radius); float is a 36px floating button (card, hairline border, soft shadow) for a trigger fixed over the page. Its chevron points in while the sidebar is open and turns 180 degrees to point out when it is collapsed."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
