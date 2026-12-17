import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "orbit-logos",
  title: "Orbit Logos",
  description: "An integrations showcase: the marks of the apps you connect to circle your product on two counter-turning rings. The rings slow to a stop while the pointer or focus is inside; choosing a mark turns its ring until the mark faces the detail panel, draws a line from your hub, and opens its details with Connect, a Docs link and arrows to the neighbours. Group filters dim the rest, and the whole orbit works from the keyboard.",
  section: "Components",
  category: "Effects",
  usedFor: ["Top section of an integrations or ecosystem page", "An in-product settings page for linking third-party apps", "A launch announcement that lists new connections"],
  examples: [
    { title: "Orbit Logos", controls: [], registry: ["orbit-logos"] },
    { title: "Settings screen", controls: ["Open", "Payments app Close"], registry: ["orbit-logos", "button"] },
    { title: "Edge cases", controls: ["Case", "Sixteen Long text Period 0", "Motion", "Pause the orbit"], registry: ["orbit-logos", "segmented-control", "button"] },
  ],
  registry: ["orbit-logos"],
  props: [
    {
      title: "OrbitLogos",
      rows: [
        { name: "apps", type: "OrbitApp[]", description: "The apps on the rings. Up to six sit on one ring; more are split, about two fifths on the inner ring. Ten to sixteen read best." },
        { name: "hub", type: "ReactNode", description: "What sits in the middle, usually your own logo. Without it a primary-coloured dot inside a ring is drawn." },
        { name: "value / defaultValue", type: "string | null", default: "null", description: "Controlled or initial open app, by id or name; null closes the panel." },
        { name: "onValueChange", type: "(id, app) => void", description: "Fires on open, on each step to another app (previous, next or the arrow keys), and with null on close." },
        { name: "onConnect / onDisconnect", type: "(app) => void | Promise<unknown>", description: "Connect and disconnect actions. Give back a promise and the button stays busy until it resolves; a rejected connect shows an error line and Try again. Without onDisconnect a connected app shows its status only." },
        { name: "period", type: "number", default: "80", description: "Seconds per turn of the outer ring; the inner ring turns the other way a third faster. 0 stops the rotation." },
        { name: "paused", type: "boolean", default: "false", description: "Stops the rings, for a site-wide motion switch." },
        { name: "title", type: "string", default: '"Connections"', description: "Heading of the panel and the accessible name of the list of marks." },
        { name: "labels", type: "OrbitLogosLabels", description: "Every visible and announced string: all, connect, connecting, disconnect, disconnecting, retry, docs, previous, next, close, connected, notConnected, failed, hint, filters, and count(total, connected)." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root. From 640px wide the panel sits beside the orbit, below that under it." },
      ],
    },
    {
      title: "OrbitApp",
      rows: [
        { name: "id", type: "string", description: "Stable id; defaults to the name." },
        { name: "name", type: "string", description: "Shown in the panel and the name tag, and the start of the mark's accessible name." },
        { name: "mark", type: "string | ReactNode", description: "A path (the d attribute) drawn on a 24-unit square, filled even-odd with tint, or any node such as an image." },
        { name: "tint", type: "string", description: "Colour of a path mark. Without it the mark uses currentColor, which suits black-and-white marks in both themes." },
        { name: "group", type: "string", description: "Builds the group filters (shown once there are two groups or more)." },
        { name: "summary", type: "string", description: "One line on what the connection does." },
        { name: "connected", type: "boolean", description: "Starting status; the component keeps it after Connect and Disconnect." },
        { name: "docsHref", type: "string", description: "Adds a Docs link (opens in a new tab)." },
      ],
    },
  ],
  handles: [
    "One rAF loop writes the chips' translations and the connector; React renders only on choices. The loop sleeps when both rings rest, off screen and in hidden tabs",
    "Free running, each ring eases up to its cruise speed in about half a second; a mouse over the orbit, focus anywhere inside, paused or an open panel eases it to rest, so targets hold still while you point at them",
    "Opening an app turns its ring by the shorter route until the mark faces the panel (3 o'clock beside it, 6 o'clock above it), with a little overshoot; when the mark is on the outer ring the inner ring steps half a slot aside so the connector line runs clear",
    "The connector draws itself from the hub to the chosen mark; previous and next slide the panel content in from the side it came from while its buttons stay put",
    "Group filters dim and shrink the other marks and take them out of the tab order and the accessibility tree; a filter that hides the open app closes the panel",
    "Connect and Disconnect hold a busy state on the same button while a returned promise runs; a failed connect shows an error line and Try again",
    "Name tags show under a mark only for mouse hover and keyboard focus; touch skips them",
  ],
  states: [
    { state: "Idle", moves: "Rings turn in opposite directions", timing: "80s per outer turn" },
    { state: "Pointer or focus inside", moves: "Rings ease to rest", timing: "About 0.3s" },
    { state: "App opened", moves: "Its ring turns it to face the panel; connector draws; panel content slides in", timing: "Spring, 500ms line, 260ms panel" },
    { state: "Filtered", moves: "Other marks dim and shrink", timing: "300ms" },
    { state: "Connecting", moves: "Spinner on the button, label Connecting…", timing: "Until the promise settles" },
    { state: "Connect failed", moves: "Error line in the status colour, Try again", timing: "-" },
    { state: "Reduced motion", moves: "No rotation; the open mark and the connector are placed at once; no panel slide", timing: "0ms" },
  ],
  worksWith: [
    { slug: "logo-cloud", title: "Logo cloud", note: "Use it instead for a long, static list of customer logos." },
    { slug: "model-orbit", title: "Model orbit", note: "The illustration for an agent switching between AI models, not for browsing integrations." },
    { slug: "button", title: "Button", note: "Connect, Disconnect and the panel controls are kit Buttons." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Screen readers get a named list whose items are pressed or unpressed buttons (aria-pressed), each naming the app, its group and, when linked, that it is connected. Only one mark takes Tab at any time (roving tabindex), so the whole orbit costs one Tab stop; arrow keys, Home and End move between the marks that are shown, and Enter or Space opens or closes one.",
        "Escape anywhere inside closes the panel and returns focus to the mark. Closing with the X does the same. Previous, next and the connect button keep focus while the panel changes; when a connect leaves no button behind, focus moves to the panel.",
        "The panel is a labelled section; the status is text with an icon, never the green dot alone. A polite status announces what the user opens, filters and connects.",
      ],
    },
  ],
  whenToUse: ["An integrations hero or settings screen with roughly six to sixteen apps, each with a one-line description and a real connect flow."],
  whenNotToUse: [
    "Rows of customer or partner logos: [Logo Cloud](/docs/logo-cloud) fits better.",
    "Catalogs of more than about twenty integrations: a searchable table suits them better.",
    "Showing which AI model an agent uses: use [Model Orbit](/docs/model-orbit).",
  ],
};

export default meta;
