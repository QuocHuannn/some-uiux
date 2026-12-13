import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "legal-page",
  title: "Legal Page",
  description:
    "The layout a privacy policy or terms share. The title, when it last changed, the version and a link to earlier versions, an optional plain-language overview, then each numbered section with an \"In short\" box above the legal text. A sticky table of contents marks the section in view: a sidebar on wide screens, a bar that scrolls sideways on a phone.",
  section: "Blocks",
  category: "Content",
  usedFor: ["Privacy policy", "Terms of service", "Data processing addendum", "Acceptable use policy"],
  examples: [{ title: "Privacy policy", controls: [], registry: ["legal-page"] }],
  registry: ["legal-page"],
  props: [
    {
      rows: [
        { name: "title / updated", type: "string / string (ISO date)", description: "updated is shown as a date in a <time> element, the same in every timezone." },
        { name: "version / history", type: "string / MarketingAction", description: "\"Version 4.2\" and a link to earlier versions." },
        { name: "intro", type: "ReactNode", description: "An overview box above the sections." },
        { name: "sections", type: "{ id, title, summary?, body }[]", description: "ids must be unique on the page; the contents link to them." },
        { name: "toc", type: "boolean", default: "true with 3+ sections", description: "The sticky table of contents (Scroll Spy)." },
        { name: "container / offset", type: "ref or element / number", default: "window / 0", description: "The scroller when the page sits inside one, and the height of a sticky site header over it." },
        { name: "contact / summaryLabel", type: "ReactNode / string", default: "— / \"In short\"", description: "A line under the last section, and the summary box label." },
      ],
    },
  ],
  handles: [
    "Marks the section in view in the contents, scrolls a clicked section in under the sticky header and moves focus there.",
    "Switches the contents from a sidebar to a horizontal bar by container width, with only one in the accessibility tree at a time.",
    "Labels each summary box by its section so it is reachable as a landmark and never mistaken for the binding text.",
    "Formats the date in UTC, so the server and every browser print the same day.",
  ],
  states: [
    { state: "Click in the contents", moves: "Smooth scroll to the section; the bar slides", timing: "browser smooth scroll" },
    { state: "Reduced motion", moves: "Jumps to the section", timing: "0ms" },
  ],
  worksWith: [
    { slug: "scroll-spy", title: "Scroll Spy", note: "The table of contents." },
    { slug: "trust-section", title: "Trust Section", note: "Link subprocessors and standards from the privacy policy." },
    { slug: "cookie-consent", title: "Cookie Consent", note: "Links to the cookie section." },
  ],
  notes: [
    {
      title: "Summaries",
      paragraphs: ["Say in the overview that the summaries help and the full text governs, and have counsel review both: a summary that disagrees with the text is a liability."],
    },
  ],
  whenToUse: ["Any policy longer than a screen.", "Terms that change and need a visible version history."],
  whenNotToUse: ["A one-paragraph notice: a plain page is enough.", "Product documentation: use the docs layout."],
};

export default meta;
