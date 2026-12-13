import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-pocket-landing",
  title: "Phone App Landing",
  description: "A landing page for a phone app that replaces the dashboard tabs you keep open, light or dark. Close a tab in the hero and it lands on the home screen as a widget; a slide rail shows what stays in your pocket; an accordion opens each widget full screen; the lock screen shows only what you closed, with quiet hours; a bedside stand dims to red and asks only what is over your limit; and the last browser tab closes on the price.",
  section: "Templates",
  category: "Landing pages",
  usedFor: [
    "A launch page for a mobile companion app",
    "Turning dashboards into widgets and notifications",
    "Showing agent runs, revenue and approvals on a phone",
    "Quiet hours and lock-screen notes",
    "A brand-swappable template in light and dark",
  ],
  examples: [
    {
      title: "Phone App Landing",
      controls: [],
      registry: ["template-pocket-landing"],
    },
  ],
  registry: ["template-pocket-landing"],
  props: [
    {
      rows: [
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "auto follows the host page. The phones follow the theme; the night section stays black and the lock screen stays light." },
        { name: "brand", type: "string", default: "\"Lull\"", description: "Name in the header, the copy, the giant word above the footer and the footer." },
        { name: "className", type: "string", description: "Classes for the page root." },
        { name: "CONFIG", type: "pocket-landing.tsx", description: "Every word and number: the tabs to close, the widgets, the run and its steps, the refunds, the request over the limit, the slides, the accordion, the lock-screen notes and the night stand, at the top of the file." },
        { name: "sparkPath, notesFor, wakeCounts, listOf", type: "pocket-landing-utils.ts", description: "A widget's sparkline, the notes the closed tabs send, what wakes the phone in quiet hours, and a list read out in words." },
      ],
    },
  ],
  handles: [
    "Lays out a whole page in one component: header, a hero with a tab to close over three phones, a slide rail, the accordion with three cards, the lock screen in a hand, the night stands, the closing browser window, a giant word and the footer.",
    "Lands every closed tab: the widget appears on the home screen, its chip joins the first slide, its note joins the lock screen and the last window counts it; Back to the tabs opens them again.",
    "Shares one request over the limit: Approve or Deny in the slide rail, the approvals widget or on the red night stand answers it everywhere.",
    "Lets the lock-screen notes open on a tap and clear on a sideways swipe (or the Delete key, or the clear button), and counts what would wake you with quiet hours on or off.",
    "Advances the slide rail while it is in view, with dots and a visible Pause button.",
  ],
  states: [
    { state: "First render", moves: "The phones are drawn and nothing plays", timing: "none" },
    { state: "Close a tab", moves: "The next tab takes its place and the widget drops onto the home screen", timing: "320ms ease-out" },
    { state: "Slide rail in view", moves: "Slides advance every 6 seconds until paused", timing: "600ms ease-in-out" },
    { state: "Open a widget or a note", moves: "The phone screen rises in; a note swiped past 90px clears", timing: "280ms ease-out" },
    { state: "Reduced motion or ?still=1", moves: "The rail does not advance on its own, the live dot stops and every change is instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "approval-prompt", title: "Approval Prompt", note: "Installed with it. The refund over the limit." },
    { slug: "switch", title: "Switch", note: "Installed with it. Quiet hours." },
    { slug: "site-header", title: "Site Header", note: "Installed with it. The sticky header with its mobile drawer." },
  ],
  notes: [],
  whenToUse: [
    "A launch page for a phone app that watches agents, revenue or operations so people can stop keeping dashboards open.",
    "A page that sells widgets, notifications and quiet hours by letting the visitor close tabs and see where they land.",
  ],
  whenNotToUse: [
    "A desktop app: use [Desktop App Landing](/docs/template-desktop-app-landing).",
    "A Mac menu-bar or notch utility: use [Notch App Landing](/docs/template-notch-app-landing).",
  ],
};

export default meta;
