import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "auth-split",
  title: "Auth Split",
  description:
    "A sign-in or sign-up screen split in two: the Auth card on one half, a photo, a customer quote or both on the other. Full page or a single card, panel on either side; below the split the panel steps aside and the form stays.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["Sign-in page with a brand photo or a rendered artwork", "Sign-up page with a customer quote", "Modal-like sign-in card", "Marketing-site login", "Email-first password sign-in beside a photo"],
  examples: [
    { title: "Auth split", controls: ["Panel", "Photo + quote Photo Quote", "Side", "Right Left", "Mode", "Sign in Sign up"], registry: ["auth-split"] },
    { title: "In a card", controls: ["Side", "Right Left"], registry: ["auth-split"] },
    { title: "Email first, then password", controls: ["Lookup", "Account found No account"], registry: ["auth-split", "auth-card"] },
    { title: "Glass artwork with a quiet corner", controls: [], registry: ["auth-split", "auth-card"] },
  ],
  registry: ["auth-split"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "The form, usually an AuthCard. Pass `className={authSplitFormClass}` to the card to drop its own border, padding and shadow so it sits flat on its half." },
        { name: "variant", type: "\"page\" | \"card\"", default: "\"page\"", description: "page: two full-height halves (5:6 from 672px, 1:1 from 1280px). card: both halves inside one centred card, logo above and the legal line below." },
        { name: "side", type: "\"start\" | \"end\"", default: "\"end\"", description: "Which side the panel takes once the block is wide enough to split." },
        { name: "media", type: "{ src, srcDark?, alt?, position?, calm? }", description: "A photo that covers the panel, lazy and async-decoded. Decorative unless you pass alt. Without srcDark it is dimmed a little in dark mode. position is the CSS object-position. calm: for a light, quiet artwork made for the panel; the quote is set in the page's text colours on a soft wash of the page background instead of the black scrim." },
        { name: "quote", type: "{ quote, name, role?, avatar? }", description: "A customer quote. Over a photo it sits on a scrim at the bottom in white (with media.calm, on a wash of the page background in the text colours); on its own it is set large on the muted panel with a quote mark." },
        { name: "visual", type: "ReactNode", description: "Anything else for the panel, e.g. a Backgrounds block or a live product shot. Fills it, under the quote." },
        { name: "logo / topRight / footer", type: "ReactNode", description: "page: logo and topRight on the form half's top row, footer under the form. card: logo above the card, footer under it." },
        { name: "fill", type: "\"screen\" | \"parent\"", default: "\"screen\"", description: "screen: full viewport height with a <main> landmark. parent: the parent's height and no landmark, for a preview or a dialog." },
      ],
    },
  ],
  handles: [
    "Splits by the width the block gets (container queries), not the viewport, so it behaves the same in a page, a docs preview or a dialog.",
    "Lays a quote over a photo on a bottom scrim, on a wash of the page background over a quiet artwork (media.calm), or sets it large on the muted panel when there is no photo.",
    "Swaps a dark-mode photo in under .dark, or dims the light one, so the panel does not glare next to a dark form.",
    "Keeps one <main> landmark on a full page and none when embedded.",
  ],
  states: [
    { state: "Narrow (under 672px)", moves: "The panel is hidden; the form and its top row stay", timing: "none" },
    { state: "Panel side change", moves: "The halves swap; the DOM order keeps the form first for keyboard and screen readers", timing: "none" },
  ],
  worksWith: [
    { slug: "auth-card", title: "Auth", note: "The form that goes in the split. Its code, link and OAuth steps all fit the half." },
    { slug: "forgot-password", title: "Forgot Password", note: "The same split around the reset flow keeps the screens consistent." },
    { slug: "verify-email", title: "Verify Email", note: "After sign-up, show the verify step in the same layout." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The form half comes first in the DOM whichever side the panel is on, so tab order and reading order start with the form. A photo-only panel is aria-hidden; a panel with a quote is an aside named \"Customer story\" and the quote is a figure with its caption.",
        "Quote text over a photo is white on a black scrim that reaches 80% at the bottom edge, so it keeps contrast on light pictures too.",
      ],
    },
  ],
  whenToUse: [
    "A sign-in or sign-up page that should carry the brand: a photo, a testimonial or a product shot beside the form.",
    "A modal-like sign-in card with a picture, on a marketing site.",
    "Password sign-in that confirms the account first: put an Auth card with delivery=\"password\" in the form half.",
  ],
  whenNotToUse: ["Inside an app that is already signed in: use a Dialog with the Auth card's hideHeading.", "A plain centred page with points about the product: use [Auth page](/docs/auth-card)."],
};

export default meta;
