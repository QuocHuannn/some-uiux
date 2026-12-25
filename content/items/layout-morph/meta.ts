import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "layout-morph",
  title: "Layout Morph",
  description:
    "The same cards, six ways to lay them out: a grid, a loose scatter, a fan, a deck, a carousel and a ring in 3D. Switching views sends every card on a short spring flight to its new spot, starting with the card you were on and rippling outward. Deck, carousel and ring keep one card in front that you turn with a drag or the arrow keys, and any card opens into a larger view that grows from it.",
  section: "Blocks",
  category: "Content",
  usedFor: ["A catalogue or collection that people browse in more than one way", "A portfolio or team page with a playful view switch", "A launch page for a set of templates, sounds or photos"],
  examples: [
    { title: "Layout Morph", controls: [], registry: ["layout-morph"] },
    { title: "Your own cards and views", controls: ["onViewChange", "onFavouriteChange"], registry: ["layout-morph"] },
  ],
  registry: ["layout-morph"],
  props: [
    {
      rows: [
        { name: "title / description", type: "string", default: '"Collection"; for the sample, "A year of field recordings"', description: "Heading and intro above the view switch." },
        { name: "items", type: "MorphItem[]", default: "SAMPLE_ITEMS (20)", description: "{ id, title, place, kind, seconds, year, tone }. place is the second line; the text after its last comma counts as the country in the totals. Up to about 30 cards stay smooth." },
        { name: "views", type: "MorphView[]", default: "all six", description: 'Which views the switch offers, in order: "grid", "scatter", "fan", "deck", "carousel", "ring".' },
        { name: "defaultView", type: "MorphView", default: '"grid"', description: "View on first render." },
        { name: "renderArt", type: "(item) => ReactNode", default: "tinted waveform", description: "The picture of a card and of the open view. Fill an absolutely positioned box." },
        { name: "defaultFavourites", type: "string[]", default: "[]", description: "Ids that start as favourites." },
        { name: "onFavouriteChange", type: "(id, favourite) => void", description: "Fires when the open view's favourite button is pressed." },
        { name: "onViewChange", type: "(view) => void", description: "Fires when the view switch changes." },
        { name: "fieldLabels", type: "{ place, length, year }", default: "Place, Length, Recorded", description: "Names of the three facts in the open view." },
        { name: "stats", type: "{ label, value }[]", default: "count, countries, total length", description: "Figures in the strip under the stage; any number of them." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of items or stats is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Every view uses the same transform shape for each card (translate3d, rotateY, rotateZ, scale), so changing view is one CSS transition per card on a sampled spring curve",
    "Delays ripple outward from the card in focus, capped so the last card leaves within a third of a second",
    "Layouts are computed from the stage size and recomputed on resize without travel",
    "The grid tries every column count and keeps the one with the largest cards that still fit",
    "Deck, carousel and ring turn with a horizontal drag; the set follows the pointer without easing and snaps to the nearest card on release; a click after a drag does not open anything",
    "Cards faded out by a view do not take clicks",
    "The open view animates from the card's own rectangle with the Web Animations API, so the card underneath never moves",
  ],
  states: [
    { state: "View change", moves: "Cards fly to their new spots, staggered from the focused card", timing: "spring, about 0.7s plus up to 320ms stagger" },
    { state: "Turning (deck, carousel, ring)", moves: "Front card changes; the others follow by distance", timing: "same spring" },
    { state: "Dragging", moves: "Cards follow the pointer directly", timing: "no easing" },
    { state: "Open", moves: "Panel grows out of the card, its text rises in, the gallery dims behind", timing: "about 0.55s, text 260ms" },
    { state: "Reduced motion", moves: "Views and turns change in place; the open view appears without growing", timing: "instant" },
  ],
  worksWith: [
    { slug: "segmented-control", title: "Segmented Control", note: "The view switch." },
    { slug: "fan-stack", title: "Fan Stack", note: "Just the fan, for a few cards." },
    { slug: "morphing-dialog", title: "Morphing Dialog", note: "A card that opens into a dialog, on its own." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Views are picked from a radio group with roving focus; on narrow containers it shows icons only and keeps the names for screen readers. A change of view is announced once.",
        "The cards form one named group with a single tab stop. Arrow keys and Home and End move focus from card to card, and in the turning views the focused card comes to the front. Enter opens a card; in a turning view a card that is not in front comes forward first.",
        "The open view is a modal dialog: focus starts on Close and stays inside, Escape or a click on the dimmed area closes it, and focus returns to the card it came from. While it is open, the cards behind cannot be reached.",
      ],
    },
  ],
  whenToUse: ["Browsing one set of things in several arrangements, where the switch itself is part of the fun.", "Showpiece collection pages with up to about thirty items."],
  whenNotToUse: ["Large or searchable collections: use a plain grid with filters, such as [Data Table](/docs/data-table).", "One fixed way of browsing: a single [Fan Stack](/docs/fan-stack) or grid is simpler."],
};

export default meta;
