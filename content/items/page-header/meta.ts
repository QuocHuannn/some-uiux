import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "page-header",
  title: "Page Header",
  description: "The top of a project, record or agent run page: breadcrumbs, title and status, owner and members, progress, tabs and actions. Actions fold into a menu as space runs out, and the header condenses into a sticky bar as you scroll.",
  section: "Blocks",
  category: "Layout",
  usedFor: [],
  examples: [
    {
      title: "Page Header",
      controls: ["Container"],
      registry: ["page-header"],
    }
  ],
  registry: [
    "page-header"
  ],
  props: [
    {
      rows: [
        {
          name: "breadcrumbs",
          type: "{ label, href? }[]",
          description: "A trail; the last one gets aria-current=\"page\". Below ~560px of container the root crumb hides behind “…”."
        },
        {
          name: "icon",
          type: "ReactNode",
          description: "A small tile beside the title (and in the compact bar): the project's icon. Decorative."
        },
        {
          name: "title / titleText",
          type: "ReactNode / string",
          description: "The page title (h1). titleText names it when title isn't plain text."
        },
        {
          name: "status",
          type: "{ label, tone?, dot? }",
          description: "A pill Badge next to the title, also shown in the compact bar."
        },
        {
          name: "description",
          type: "ReactNode",
          description: "One or two lines under the title."
        },
        {
          name: "owner / members / membersMax",
          type: "{ label, src?, icon? } / …[] / number",
          default: "- / - / 4",
          description: "Meta row: the owner with a tiny avatar, members as an AvatarGroup with +N."
        },
        {
          name: "due",
          type: "Date | string | number",
          description: "The target day. A day alone, \"2026-09-30\", reads “Sep 30” for everyone; other text is shown as it is. A Date or a number is read on the calendar of whoever runs it, as the date picker gives it, so send a day from your server as text."
        },
        {
          name: "meta",
          type: "{ id, label?, icon?, content }[]",
          description: "Any other meta items."
        },
        {
          name: "progress",
          type: "{ value | segments, total, unit?, label?, text? }",
          description: "“31 of 40 issues · 78%” with a thin Progress bar. Give `segments` ({ value, tone?, label? }[]) instead of `value` for a bar in parts: the line reads “62% 24 of 39 issues” for the first part, and each part has a tooltip. `text` replaces the line above the bar."
        },
        {
          name: "spend",
          type: "boolean",
          default: "true",
          description: "Variant \"run\": show the run's spend in the meta row. Turn it off when the page shows spend elsewhere, such as a budget card."
        },
        {
          name: "tabs / tab / defaultTab / onTabChange",
          type: "{ value, label, count?, icon?, disabled?, href? }[] / string / string / (v) => void",
          default: "first tab",
          description: "Tabs under the header, the first label flush with the title (counts as badges; they scroll sideways when narrow). Put <TabsContent> panels in children. Give every tab an `href` for route tabs: they become links (Ctrl or Cmd click opens a new tab) in a nav landmark, and `tab` is the current route."
        },
        {
          name: "primaryAction",
          type: "PageHeaderAction",
          description: "The main button. Below ~460px it shows only its icon (the label becomes aria-label and a tooltip)."
        },
        {
          name: "actions",
          type: "PageHeaderAction[]",
          description: "Secondary buttons. When the row runs out of room they move into the overflow menu, last first."
        },
        {
          name: "moreActions",
          type: "PageHeaderAction[]",
          description: "Always in the overflow menu (“More actions”)."
        },
        {
          name: "PageHeaderAction",
          type: "{ id, label, icon?, onSelect?, danger?, disabled? }",
          description: "Return a string from onSelect (e.g. “Following”) and it is announced in a polite status region."
        },
        {
          name: "condense / scrollContainer",
          type: "boolean / RefObject<HTMLElement>",
          default: "true / window",
          description: "After ~16px of scroll the header folds into a sticky bar (title, status, primary) above the tabs. Reduced motion: a plain fade."
        },
        {
          name: "children",
          type: "ReactNode",
          description: "The page under the header. The header sticks while it scrolls."
        },
        {
          name: "variant / run",
          type: "\"default\" | \"run\" / AgentRun",
          default: "\"default\"",
          description: "run: status (Running / Needs you / Failed / Done), Spend, the agents with model logos, and Pause / Resume / Stop / Share from onPause, onResume, onStop, onShare and paused. Explicit props win."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "The top of a project, record or run page: breadcrumbs, title and status, meta, progress, tabs and actions.",
    "Long pages where the header should condense into a sticky bar as the user scrolls."
  ],
  whenNotToUse: [
    "The site-wide navigation bar: this is a per-page header.",
    "Just a trail of links: use [Breadcrumb](/docs/breadcrumb)."
  ]
};

export default meta;
