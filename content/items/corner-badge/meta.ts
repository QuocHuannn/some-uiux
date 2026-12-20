import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "corner-badge",
  title: "Corner Badge",
  description:
    "A badge that grows out of a card's corner: the tab takes the card's radius and joins the edges with concave fillets, one background (gradients too) running through it all. Or cut the corner out of the card and seat an avatar or icon in the hole with an even gap. Pure CSS.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Marking one card in a grid: new, featured, on sale, a count of unread items",
    "Putting a person or an app on a card without spending a row on it (assignee, owner, connected service)",
    "Pricing and template galleries where a sticker badge would look pasted on",
  ],
  examples: [
    { title: "Corner badge", controls: ["Corner", "Top left Top right Bottom left Bottom right"], registry: ["corner-badge", "segmented-control"] },
    { title: "Cutout", controls: [], registry: ["corner-badge"] },
  ],
  registry: ["corner-badge"],
  props: [
    {
      rows: [
        { name: "variant", type: "\"tab\" | \"cutout\"", default: "\"tab\"", description: "tab fills a notched tab; cutout masks the corner out of the parent card and seats children (or src) in the hole." },
        { name: "corner", type: "\"top-left\" | \"top-right\" | \"bottom-left\" | \"bottom-right\"", default: "\"top-right\"", description: "The card corner." },
        { name: "size", type: "number", default: "48", description: "Side of the tab, or of the seated element, in px." },
        { name: "fillet", type: "number", default: "40% of size (tab), 16 (cutout)", description: "Radius of the concave curves that join the badge to the card edges." },
        { name: "radius", type: "number", default: "fillet (tab), 25% of size (cutout)", description: "Inner corner of the tab, or the seated element's radius with shape=\"rounded\"." },
        { name: "tone", type: "\"primary\" | \"foreground\" | \"muted\" | \"destructive\" | \"inverse\"", default: "\"primary\"", description: "Tab colours from the theme. --su-corner-bg (any background) and --su-corner-fg override them." },
        { name: "shape", type: "\"circle\" | \"rounded\"", default: "\"circle\"", description: "Cutout: the seated element and its cut are round or a rounded square." },
        { name: "gap", type: "number", default: "4", description: "Cutout: the even space between the seated element and the cut." },
        { name: "src / alt", type: "string / string", default: "alt \"\"", description: "Cutout: an image to seat. An empty alt marks it decorative; name it when it carries meaning." },
        { name: "children / className / …div props", type: "ReactNode", description: "Text or an icon in the tab, or the seated element of a cutout. Give an icon-only badge a name (aria-label with role=\"img\")." },
      ],
    },
  ],
  handles: [
    "The tab's outer corner inherits the card's border radius, so it fits any rounding without a setting",
    "Tab and both fillets paint one shared background canvas: a gradient runs through them with no joint",
    "The cutout's cut is concentric with the seated element, so the gap is the same all the way round, and fillets meet the card edges without a step",
    "The cutout mask bleeds 48px past the card, so the card's shadow is kept outside the cut",
    "Pure CSS (masks and custom properties): no JavaScript, works in server components; --su-corner-size, --su-corner-gap, --su-corner-fillet and --su-corner-radius resize a cutout from CSS",
  ],
  states: [
    { state: "Tab", moves: "Static", timing: "none" },
    { state: "Cutout", moves: "Static", timing: "none" },
    { state: "Reduced motion", moves: "Nothing moves in either variant", timing: "none" },
  ],
  worksWith: [
    { slug: "badge", title: "Badge", note: "An inline label inside the card's text." },
    { slug: "avatar", title: "Avatar", note: "Seat an avatar in a cutout." },
    { slug: "pricing-card", title: "Pricing Card", note: "Mark the recommended plan." },
  ],
  notes: [
    {
      title: "Setup",
      paragraphs: [
        "The card needs position: relative and the badge must be its direct child: the cutout styles its parent with :has(). On a card with a border, move a tab one pixel out (className \"-top-px -right-px\" for the top-right corner) so it covers the border at the corner.",
        "Leave room in the card's padding for the badge, as the examples do with pt-12 or pr-20, so text never runs under it.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "A tab with text is read in place, so put it where its words make sense in reading order (first in the card reads \"New, Field notes…\"). An icon-only tab needs a name. A cutout image is decorative by default; pass alt when the person or service is not named elsewhere on the card.",
      ],
    },
  ],
  whenToUse: ["One card among several needs a mark, or a card belongs to someone, and the mark should feel built into the card."],
  whenNotToUse: [
    "Status that changes often or several tags per card: use [Badge](/docs/badge) in the card body.",
    "Cards without a corner to spare (dense tables, list rows): the badge needs room in the padding.",
  ],
};

export default meta;
