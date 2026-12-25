import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "logo-field",
  title: "Logo Field",
  description:
    "Customer marks on a wall that reacts to the hand. Each mark rides a soft spring: the cursor shoves the nearby ones aside, a quick swipe shoves harder, and they wobble back into place once it moves on. Marks that come with a story are buttons. Pressing one carries the mark across into a panel above the faded wall, with the result, a quote and the person who said it, and Previous and Next step through the other stories without closing it.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["The customers section of a landing page", "Turning a strip of logos into a door to customer stories", "A customers page that indexes every story"],
  examples: [
    { title: "Logo Field", controls: [], registry: ["logo-field"] },
    { title: "Route to a page", controls: ["Open a story in", "Your page The panel"], registry: ["logo-field", "segmented-control"] },
  ],
  registry: ["logo-field"],
  props: [
    {
      rows: [
        {
          name: "brands",
          type: "LogoFieldBrand[]",
          default: "SAMPLE_BRANDS",
          description:
            "{ id, name, mark, color?, sector?, story? }. The mark is drawn 24 × 24 in currentColor; color tints it, and leaving color out makes it follow the text colour in light and dark. Only entries with a story are clickable.",
        },
        {
          name: "brands[].story",
          type: "{ metric, metricLabel, quote, person: { name, role, avatar? }, href? }",
          description: "The panel's content. With href, a Full story link closes the panel's footer.",
        },
        {
          name: "count",
          type: "number",
          default: "3412 for the sample",
          description: "Starts at its leading round figure (3,000) and turns to the real value when the section is first visible; the digits keep their width.",
        },
        {
          name: "title",
          type: "string",
          default: '"{count} customers", or "Our customers" without a count',
          description: "Section heading; write {count} where the number goes. Without a count that place closes up. Screen readers hear the final figure.",
        },
        { name: "description", type: "string", description: "A line beneath the heading; pass an empty string for none." },
        { name: "onOpenStory", type: "(brand) => boolean | void", description: "Runs as a story is chosen. Return false to keep the panel shut and send people to a story page of your own." },
        { name: "SAMPLE_BRANDS", type: "LogoFieldBrand[]", description: "Eighteen made-up workshops with hand-drawn marks; thirteen carry a story." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of brands or count is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "The push reaches about a third of the wall's width around the cursor and doubles at most on a fast swipe; leaving the wall lets every mark settle",
    "Cells never move, only what is drawn inside them, so the cursor can't fall between two logos while they shift",
    "The logo under the cursor grows a little and its name slides up to reveal Open story; logos without a story ignore the cursor",
    "Moving keyboard focus onto a logo pushes its neighbours the same way the cursor does",
    "The panel appears level with the chosen logo's row and stays within the section; stepping to another story adjusts its height but not its position",
    "Three columns at first, four from 512px, six from 768px",
  ],
  states: [
    { state: "Cursor on the wall", moves: "Nearby marks slide out of the way; the pointed mark scales to 1.18", timing: "spring, settles in about 500ms" },
    { state: "Cursor leaves", moves: "All marks return with a small wobble", timing: "spring" },
    { state: "Story opens", moves: "The wall fades and shrinks slightly; the panel fades in as the mark travels from its cell into it", timing: "200ms fade, glide spring travel" },
    { state: "Previous / Next", moves: "Name, figure and quote slide in from the side you stepped towards", timing: "240ms" },
    { state: "Closing", moves: "The panel fades out, the wall returns and the mark shows in its cell again", timing: "160ms" },
    { state: "Reduced motion", moves: "Marks never move or travel; caption and panel only fade", timing: "opacity only" },
  ],
  worksWith: [
    { slug: "logo-cloud", title: "Logo Cloud", note: "A still row or a marquee when logos only need to be seen." },
    { slug: "case-studies", title: "Case Studies", note: "Where each Full story link can lead." },
    { slug: "testimonials", title: "Testimonials", note: "Longer quotes further down the page." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        'The heading names the section and the logos form a list. A logo with a story is a button called "Name: open story" that reports aria-haspopup="dialog"; the rest are list items with their name as text. Marks are decorative.',
        "The whole wall takes one Tab stop. Arrow keys hop between story logos by row and column, passing over logos without one, and Home and End go to the first and last. Enter or Space opens the panel.",
        'The panel is a modal dialog named after the brand. Focus starts on Close story and Tab cycles inside it while the wall is inert. Escape, Close or a click on the faded wall shuts it and puts focus on the logo of whichever story was showing. The "6 of 13" counter is a polite live region.',
      ],
    },
    {
      title: "Motion",
      paragraphs: [
        "Every mark is integrated each frame by one requestAnimationFrame loop with a closed-form spring; transforms go straight to the DOM and the loop ends as soon as nothing moves. Frame steps are capped at 64ms, so returning to a background tab does not make marks leap.",
        "With touch, tapping a logo goes straight to its story, and dragging sideways across the wall pushes marks without blocking vertical scrolling.",
      ],
    },
  ],
  whenToUse: ["A customers section where every logo should lead somewhere.", "A wall of logos that people should want to play with."],
  whenNotToUse: ["A narrow band of logos below the hero: use [Logo Cloud](/docs/logo-cloud).", "Many partners and no stories to tell: a still grid is quicker to scan."],
};

export default meta;
