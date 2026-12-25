import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "hero-aurora",
  title: "Hero Aurora",
  description:
    "An opening screen that lets the product show off. Coloured light climbs slowly behind the heading, its glow runs around the edge of a frosted app window, and that window is busy: an invoice inbox where a fresh bill lands, gets read while a thin line fills, then settles into a budget with its purchase order, approver and the reasons behind the choice. Visitors can drop in more bills with the second button or a single key. In dark mode it is a night sky; in light mode, dawn.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["The top of a landing page for a workflow tool", "Letting the app do one clever thing live in place of a screenshot", "A launch page that should feel dark and premium"],
  examples: [
    { title: "Hero Aurora", controls: [], registry: ["hero-aurora"] },
    { title: "Wired up", controls: ["onStart", "Rejects Resolves", "onBook"], registry: ["hero-aurora", "segmented-control"] },
    { title: "Another product", controls: [], registry: ["hero-aurora"] },
  ],
  registry: ["hero-aurora"],
  props: [
    {
      rows: [
        {
          name: "title / description",
          type: "ReactNode",
          default: '"Invoices that file themselves"',
          description: "Heading and the paragraph below it. Plain-text headings animate in one word at a time.",
        },
        { name: "as", type: '"h1" | "h2" | "h3"', default: '"h1"', description: "The heading element of the title. Use h2 inside a page that already has an h1." },
        { name: "startLabel / startDoneLabel", type: "string", default: '"Get started" / "You\'re in"', description: "The main button, and its label (with a check mark) after onStart succeeds." },
        {
          name: "onStart",
          type: "() => void | Promise<void>",
          description:
            "The main button's job. A spinner holds the button at its width meanwhile. Throw an Error to print its message under the buttons and relabel the button Try again. Without it, a short fake request runs and the result line admits it.",
        },
        { name: "startHref", type: "string", description: "Makes the main button a plain link to this address. onStart is not used then." },
        {
          name: "sampleLabel / shortcut",
          type: "string / string | null",
          default: '"Send a sample invoice" / "i"',
          description: "The second button and its key. The key is ignored when the section is out of view, inside text fields, with modifiers held and on auto-repeat. null switches it off.",
        },
        {
          name: "buttons",
          type: '"pill" | "standard"',
          default: '"pill"',
          description: "The hero's own round buttons, or the look and size of the large Button, to match the rest of a page.",
        },
        { name: "footnote", type: "ReactNode", description: "Small print below the buttons. Success or failure text replaces it without shifting the layout." },
        { name: "product / workspace", type: "string", default: 'for the sample, "Ferrule" / "Harbor & Co"', description: "Used in the window's screen-reader name and its title bar." },
        {
          name: "labels",
          type: "Partial<HeroAuroraLabels>",
          default: "HERO_AURORA_LABELS",
          description:
            "Every other word of the window, shown or spoken, so it can hold something else than invoices: list, counter, status, reading, matching, noPo, reasons, next, and the screen-reader sentences window, detail, arrived and booked. Words such as {vendor} are filled in. An empty status or noPo is left out. Also the main button's outcomes: starting, done, demo, failed and retry.",
        },
        { name: "menu", type: "{ label, count? }[]", default: "Inbox, Approvals, Vendors, Budgets", description: "The sidebar's lines. The first one counts the bills being read, unless it has a count of its own." },
        { name: "budgets", type: "{ id, name, hue?, color? }[]", default: "SAMPLE_BUDGETS", description: "The buckets bills land in. hue tints each bucket's dot; color takes any CSS colour or token instead." },
        {
          name: "invoices",
          type: "HeroAuroraInvoice[]",
          default: "SAMPLE_INVOICES",
          description: "Bills already booked, latest first: { id, vendor, ref, amount, budget, po?, approver, age, reasons }. An empty amount or approver is left out. New bills are numbered from the largest id here, with the first one's prefix.",
        },
        {
          name: "incoming",
          type: "HeroAuroraIncoming[]",
          default: "SAMPLE_INCOMING",
          description: "Bills still to arrive, used in order and then from the top again. The first comes by itself 2.2 seconds after the section is visible, unless the visitor got there first.",
        },
        { name: "bookedToday", type: "number", default: "23 for the sample", description: "Starting figure for the title bar counter; each booking adds one. Without it there is no counter." },
        { name: "readDelay", type: "number", default: "1.6", description: "How long, in seconds, the progress line runs before a bill is booked. 0.6 under reduced motion." },
        { name: "onBook", type: "(invoice) => void", description: "Receives each bill once it is booked." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of budgets, invoices, incoming, bookedToday, workspace or menu is given. Pass one, and what is missing is left out. labels.empty is the line for a list with nothing in it." },
      ],
    },
  ],
  handles: [
    "The app window measures itself: at 620px wide the sidebar, budget column and age appear; at 860px a side pane lists the reasons and rows can be picked",
    "No more than eight rows are kept, however many bills are sent; if the focused row is pushed out, focus goes to the newest row (or to the send button while every row is still being read)",
    "The main button never changes width between idle, busy and done, and extra presses while busy do nothing",
    "Whatever the screen height, the window is taller than the space left and fades out at the section's lower edge",
    "Under 448px of width the buttons sit one above the other at full width",
  ],
  states: [
    { state: "Load", moves: "Light climbs from the bottom; heading words, paragraph, buttons and small print come up in turn; the window tips upright", timing: "70ms per word, 1.3s for the window" },
    { state: "Idle", moves: "Seven bands of light lean back and forth, each on its own long cycle; a glint circles the window edge", timing: "17–27s cycles, 16s glint" },
    { state: "New bill", moves: "A row slides down into first place and a thin line fills beneath it; older rows glide lower", timing: "360ms slide, readDelay fill" },
    { state: "Booked", moves: "Id, budget and amount fade in, the counter turns over, the side pane lists the reasons one after another", timing: "320ms, 90ms apart" },
    { state: "Starting / done / failed", moves: "The label fades to a spinner, then to the done label or back to Try again; the small print changes with it", timing: "220ms" },
    { state: "Hidden", moves: "Light and glint stop when the section leaves view or the tab is in the background; the first bill waits until the section is seen", timing: "—" },
    { state: "Reduced motion", moves: "Nothing climbs, tips, leans or circles; light bands stay put at their angles and list changes are immediate", timing: "0ms" },
  ],
  worksWith: [
    { slug: "hero", title: "Hero", note: "A calmer first screen with no live app." },
    { slug: "logo-field", title: "Logo Field", note: "Customer proof straight after it." },
    { slug: "zoom-into-ui", title: "Zoom Into UI", note: "A guided look into the same app lower on the page." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The heading (h1) names the section. The app window is a group whose name includes the product, and its sidebar is decoration only. When the side pane shows, it is a named section and each row is a button reporting aria-pressed; in narrower windows rows are plain markup, so keyboard users never land on a control without an effect.",
        "The second button advertises its key through aria-keyshortcuts, and the visible key cap is hidden from screen readers. Bills a visitor sends are spoken in a polite region (first the arrival, then the booking); the bill that comes by itself is not. The main button's outcome is spoken too, including when it was only a demo.",
      ],
    },
    {
      title: "Wiring it",
      paragraphs: [
        "Point onStart at your sign-up call and throw an Error carrying a short, plain message when it fails, or give startHref the address of your sign-up page. Swap budgets, invoices and incoming for objects from your own product, and keep each item's reasons brief so the side pane stays easy to scan. The fields keep their invoice names whatever they hold: vendor is the bold line, ref the small one, amount the figure on the right.",
        "For a product without invoices, set labels and menu too. The example Another product does it for a bike share's messages.",
      ],
    },
  ],
  whenToUse: ["The first screen for a workflow product whose main list makes the case.", "A landing page that wants one live moment rather than a static picture."],
  whenNotToUse: ["Nothing in the product is worth showing on the first screen: use [Hero](/docs/hero).", "Collecting emails before launch: use [Waitlist](/docs/waitlist)."],
};

export default meta;
