import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "spotlight-grid",
  title: "Spotlight Grid",
  description:
    "Feature cards that invite a try. With a mouse, a glow trails the cursor and catches each card's edge; hovering or focusing a card animates its little preview; pressing it expands the card with a springy bounce until it covers the grid as a usable panel. Closing folds the panel back into its card and hands focus back.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Features on a landing page that visitors can actually use", "Marketing pages where trying beats reading", "A bento of three to five features with one detail view each"],
  examples: [
    { title: "Spotlight Grid", controls: [], registry: ["spotlight-grid"] },
    { title: "Your own cards", controls: ["onOpenChange"], registry: ["spotlight-grid"] },
  ],
  registry: ["spotlight-grid"],
  props: [
    {
      rows: [
        {
          name: "title / description",
          type: "string",
          default: '"What keeps working after the issue leaves your outbox"',
          description: "Section heading and one line under it. An empty description hides it.",
        },
        {
          name: "cards",
          type: "SpotlightGridCard[]",
          default: "SAMPLE_CARDS",
          description: "{ id, title, blurb, size?, preview, detail }. size is regular, tall (two rows on three columns) or wide (two columns).",
        },
        {
          name: "cards[].preview",
          type: "({ playing, reduced }) => ReactNode",
          description:
            "Decorative animation for the card. playing turns true while someone hovers over or focuses the card, and stays true on touch and with reduced motion, and there reduced is true as well: draw the final frame and run no loops. Otherwise run timers only while playing is true.",
        },
        {
          name: "cards[].detail",
          type: "({ announce, reduced }) => ReactNode",
          description: "The working view the card opens into. announce(text) speaks a result in the section's polite live region.",
        },
        { name: "onOpenChange", type: "(id | null) => void", description: "Called with the card id when one opens and null when it closes." },
        { name: "SAMPLE_CARDS", type: "SpotlightGridCard[]", description: "A newsletter platform in four cards: opens, send time, a subject-line test and list cleanup, each with a working detail." },
      ],
    },
  ],
  handles: [
    "The light is two springs writing CSS variables in each card's own coordinates, so pointer moves never re-render; it shows for a mouse only and jumps to the pointer on entry instead of sweeping in",
    "Previews run only while their card is hot, so nothing ticks in the background",
    "The detail view grows from the card's own box with a slight bounce and shrinks back into it without one; the grid behind fades and is inert",
    "A detail taller than the grid scrolls inside its panel",
    "One column below 512px, two from 512px (tall and wide cards span the row), three from 768px",
  ],
  states: [
    { state: "Pointer over the grid", moves: "Border light and a faint face glow follow the pointer on a spring", timing: "fade 280ms" },
    { state: "Card hot", moves: "Its preview plays: the open count ticks, the send sweep runs, subject bars race, bounces strike through", timing: "0.9–2s" },
    { state: "Open", moves: "Panel grows from the card on a bouncy spring; content fades in after it", timing: "spring, 260ms content" },
    { state: "Inside the detail", moves: "Range bars morph, figures roll, rows swap with a short fade", timing: "glide spring, 200ms" },
    { state: "Close", moves: "Panel shrinks into the card and the grid comes back", timing: "glide spring" },
    { state: "Reduced motion", moves: "No glow, no expanding and no preview timers; previews sit on their final frame and the panel simply appears", timing: "0ms" },
  ],
  worksWith: [
    { slug: "feature-grid", title: "Feature Grid", note: "A still grid or bento when features only need to be described." },
    { slug: "zoom-into-ui", title: "Zoom Into UI", note: "A guided drill-down into one feature." },
    { slug: "hero-aurora", title: "Hero Aurora", note: "The first screen above it." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The heading names the section. Every card's title is a button whose hit area covers the card; it reports aria-expanded and, while open, aria-controls naming the panel. A focused card draws a ring round the whole card and animates its preview. Previews are invisible to screen readers, since the title and line already say it all.",
        "The open panel is a region named by its heading. Focus lands on its close button, Escape from anywhere inside shuts it, and focus goes back to the card button it came from. The grid underneath is inert meanwhile. Outcomes inside the panels (a new range, a sent test, removed addresses) are read from one polite live region.",
      ],
    },
  ],
  whenToUse: ["Features that a visitor can try in a few seconds.", "Developer or product marketing that would rather show than tell."],
  whenNotToUse: ["A long list of features: use [Feature Grid](/docs/feature-grid).", "One card that grows by itself, outside a grid: use an expandable card."],
};

export default meta;
