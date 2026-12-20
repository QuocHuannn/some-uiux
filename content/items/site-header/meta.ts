import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "site-header",
  title: "Site Header",
  description: "The top bar: brand, links, dropdowns and mega panels, search, theme, account and a call to action. The panels share one box: it opens from under its item and, moving to the next, springs to the new size while the content slides across. Sticky with a blur once you scroll, and a drawer on small screens.",
  section: "Blocks",
  category: "Layout",
  usedFor: [
    "Marketing site top bar",
    "Docs header with search",
    "App header with account",
    "Mobile menu drawer"
  ],
  examples: [
    {
      title: "Site header",
      controls: ["Bring the bar back"],
      registry: ["site-header"],
    },
    {
      title: "Minimal",
      controls: [],
      registry: ["site-header"],
    },
    {
      title: "Floating pill",
      controls: [],
      registry: ["site-header"],
    }
  ],
  registry: [
    "site-header"
  ],
  props: [
    {
      rows: [
        {
          name: "brand / brandHref / brandLabel",
          type: "ReactNode / string",
          default: "\"/\"",
          description: "Logo and name, a link home named \"<brandLabel> home\". On the home page itself, or in a preview frame (HomeFrame), it scrolls back to the top instead and clears the hash."
        },
        {
          name: "onHome",
          type: "() => void",
          description: "For an app that switches views in place: the brand calls it (and scrolls to the top) instead of following brandHref."
        },
        {
          name: "nav",
          type: "NavEntry[]",
          default: "[]",
          description: "Links, { kind: \"dropdown\", items } and { kind: \"mega\", groups, featured, cards, footer, drawer }. cards are product cards (image, imageDark, label, description, href) in a row under the groups, or the whole panel with no groups. Items take a description, an icon, a count and a badge. footer is a quiet row at the bottom of the panel (text and a link). drawer: \"flat\" lists the groups in the mobile drawer instead of folding them."
        },
        {
          name: "currentHref",
          type: "string",
          description: "Marks the matching top item with an indicator and the exact link with aria-current. Parents match their sub-paths."
        },
        {
          name: "onNavigate",
          type: "(href, event) => void",
          description: "Every link click; call preventDefault for client-side routing."
        },
        {
          name: "search",
          type: "{ onOpen, label?, shortcut?, button? }",
          description: "A search button (⌘K hint from 1024px) and a Search row in the drawer. Open your Command Menu in onOpen. button: false drops the bar button and keeps the drawer row."
        },
        {
          name: "leading",
          type: "ReactNode",
          description: "Before the brand, e.g. a SidebarTrigger that opens your app or docs navigation on small screens."
        },
        {
          name: "theme",
          type: "{ value: \"light\" | \"dark\", onChange }",
          description: "Our Theme Toggle: the new theme grows from the click in a circle (instant with reduced motion). 44px on touch."
        },
        {
          name: "actions",
          type: "ReactNode",
          description: "Icon buttons right after the theme toggle, in its spacing: a repo link, notifications. Use the ghost icon Button so they match the toggle."
        },
        {
          name: "account / signIn / cta",
          type: "ReactNode / { label?, href?, onClick? }",
          description: "Right side: your UserMenu when signed in, otherwise Sign in; the CTA is primary on marketing."
        },
        {
          name: "variant",
          type: "\"marketing\" | \"minimal\" | \"wave\" | \"pill\"",
          default: "\"marketing\"",
          description: "64px with centred links, or 52px with links next to the brand. \"wave\": the marketing bar made to sit over a hero with a Dither Wave background: transparent at the top, opaque with a hairline once the page scrolls, the sliding underline by default. \"pill\": a bordered bar with room above it that, once the page scrolls, narrows into a floating glass pill around the brand, links and actions, then widens again at the top (on a phone it keeps its width and turns to glass). Content width defaults to max-w-5xl."
        },
        {
          name: "sticky / scrollRoot",
          type: "boolean / HTMLElement",
          default: "true / window",
          description: "Sticky with a blurred background and hairline after 4px of scroll; pass the scrolling element when it is not the window."
        },
        {
          name: "solid",
          type: "boolean",
          default: "false",
          description: "Always show the background and hairline, for app and docs layouts where the header sits on a sidebar."
        },
        {
          name: "underline",
          type: "\"active\" | \"slide\"",
          default: "\"slide\" for wave, else \"active\"",
          description: "\"active\": a bar under the current page's link. \"slide\": one bar that slides to the link under the pointer or focus and back."
        },
        {
          name: "badge",
          type: "{ label, href?, onClick? }",
          description: "A small chip after the brand, e.g. { label: \"New\", href: \"/changelog\" }."
        },
        {
          name: "moreLabel",
          type: "string",
          default: "\"More\"",
          description: "The links take only the room between the brand and the actions: when they do not fit, the wide search becomes its icon, then the last links fold under this menu."
        },
        {
          name: "cards (mega)",
          type: "NavCard[]",
          description: "Product cards in a mega panel (a light and dark thumbnail, a title, one line), in a row under the groups or as the whole panel."
        }
      ]
    }
  ],
  handles: [
    "Sticks to the top, transparent at first, and adds a blurred background and a hairline once the page scrolls past 4px, or always with solid.",
    "Marks the current page from currentHref with an underline indicator and aria-current, and calls onNavigate for every link so you can route on the client.",
    "Opens dropdowns and a mega panel of grouped links with icons, descriptions and a featured card, by click, by hover on a mouse, or by the arrow keys.",
    "Moves by keyboard: left and right between top items, down into a panel, up and down through its links, Home and End to the ends, and Escape to close and return focus.",
    "Moves the links into a modal dialog drawer below 768px, with accordion groups, a locked page scroll and focus kept inside.",
    "Shows a search trigger with a kbd hint, a theme toggle, extra icon actions, an account slot or a Sign in link, and a call to action, in a marketing or a minimal variant."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The bar paints in its resting look",
      timing: "none"
    },
    {
      state: "Scrolled",
      moves: "The background blurs and the hairline appears",
      timing: "180ms, ease out"
    },
    {
      state: "Scrolled, pill variant",
      moves: "The bar narrows to a rounded glass pill while the brand, links and actions glide in to sit inside it with even gaps; back at the top it widens again. Reduced motion: it switches at once",
      timing: "420ms, ease out"
    },
    {
      state: "Panel open or close",
      moves: "The panel fades and slides down a few pixels",
      timing: "120ms, ease out"
    },
    {
      state: "Chevron and active indicator",
      moves: "The chevron turns over and the underline fades and widens",
      timing: "180ms, ease out"
    },
    {
      state: "Link hover",
      moves: "The text and background colour change",
      timing: "120ms, ease out"
    },
    {
      state: "Drawer opens",
      moves: "The drawer slides in from the right edge",
      timing: "280ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Panels, indicator and drawer change at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "theme-toggle",
      title: "Theme toggle",
      note: "Installed with it. The theme prop mounts it and reveals the new theme with a circle from the click."
    },
    {
      slug: "accordion",
      title: "Accordion",
      note: "Installed with it. The drawer groups its links as accordion items."
    },
    {
      slug: "command-menu",
      title: "Command menu",
      note: "Pairs with it: search.onOpen is where you open your CommandMenu."
    }
  ],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
