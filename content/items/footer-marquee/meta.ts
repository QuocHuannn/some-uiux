import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "footer-marquee",
  title: "Footer Marquee",
  description:
    "A marketing footer that ends with the brand name running past at display size, filled and outlined in turn with a turning compass glyph between. Page scroll adds pace and tilts the type, the scroll direction sets its heading, a sideways drag scrubs it and a release throws it, and a resting pointer eases it down to a sixth of its pace. Link columns, text socials, the legal row, a live local clock, Top of page and a pause button sit around it.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["The last block of a brand-led landing page", "A product or place with a short name worth repeating", "A marketing site that wants the end of the page to respond to the reader"],
  examples: [
    { title: "Footer Marquee", controls: [], registry: ["footer-marquee"] },
    { title: "Inside a scrolling panel", controls: ["Name", "Orchard Short Very long", "Pace", "Slow Default Brisk", "Clock", "Shown Hidden"], registry: ["footer-marquee", "segmented-control"] },
  ],
  registry: ["footer-marquee"],
  props: [
    {
      rows: [
        { name: "wordmark", type: "string", default: "\"Saltmarsh\"", description: "The name in the band and beside the brand glyph. Five to ten letters read best; longer names still loop seamlessly." },
        { name: "tagline", type: "ReactNode", description: "One or two short sentences under the brand." },
        { name: "columns", type: "{ title, links: FooterLinkItem[] }[]", default: "footerMarqueeColumns", description: "Link columns. Two sit side by side on a phone and three from 640px of footer width." },
        { name: "socials / legal", type: "FooterLinkItem[]", description: "{ label, href, external?, icon? }. Socials are words and open in a new tab; legal links sit beside the copyright." },
        { name: "copyright", type: "ReactNode", default: "\"© 2026 Saltmarsh Crossings\"", description: "The copyright line." },
        { name: "clock", type: "{ timeZone, place } | null", default: "Tórshavn", description: "A clock in the legal row that reads \"14:05 in Tórshavn\" and turns over on the minute. It is blank on the server, so hydration matches. null hides it." },
        { name: "speed", type: "number", default: "44", description: "Pace at rest in px per second. Scrolling and throws push it faster." },
        { name: "scrollContainer", type: "RefObject<HTMLElement | null>", description: "A scrolling box to read instead of the window, for pages that live inside one. Top of page then scrolls that box too." },
        { name: "onNavigate", type: "(href, event) => void", description: "Called for every link; call event.preventDefault() to route it yourself." },
        { name: "onBackToTop", type: "() => void", description: "Your own handler for Top of page instead of the built-in glide up." },
        { name: "footerMarqueeColumns", type: "FooterLinkColumn[]", description: "The sample columns, exported to extend." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of wordmark, tagline, columns, socials, legal, copyright or clock is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "The band runs on a single requestAnimationFrame loop: only its transform and the glyph turn change per frame, and React never re-renders while it runs",
    "Scroll speed is smoothed by a spring first, so a wheel burst swells and eases off instead of jumping; the type tilts with the extra speed on a second spring",
    "Scrolling up turns the band to run the other way, and it keeps that heading once the scroll stops",
    "A sideways drag follows the pointer one to one and a release throws it with the measured hand speed, decaying back to the resting pace in the thrown direction; a vertical swipe on touch still scrolls the page",
    "The loop stops when the band is offscreen, the tab is hidden or the pause button is pressed, and time steps are capped so a returning tab does not jump",
    "Enough copies are measured to cover any width, so the loop never shows a seam from 390px to wide screens",
  ],
  states: [
    { state: "Resting", moves: "The name glides past at the resting pace; the compass glyphs turn with the distance", timing: "44 px/s" },
    { state: "Page scroll", moves: "Speed swells with the scroll, the type leans up to 11 degrees, the heading follows the scroll direction", timing: "spring, about 600ms to settle" },
    { state: "Pointer over the band", moves: "The pace eases down to a sixth", timing: "about 400ms" },
    { state: "Drag and throw", moves: "Follows the pointer, then coasts with the release speed and decays", timing: "about 1s of coasting" },
    { state: "Paused", moves: "The band stops where it is; drags still move it. The button shows play and is pressed", timing: "instant" },
    { state: "Reduced motion", moves: "The name sits still, fitted once to the width; no pause button, no drag", timing: "0ms" },
  ],
  worksWith: [
    { slug: "footer-wordmark", title: "Footer Wordmark", note: "The still version: the name cropped at the bottom edge." },
    { slug: "cta-section", title: "CTA section", note: "The ask just above the footer." },
    { slug: "site-footer", title: "Site footer", note: "A calmer footer for docs and app pages." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Screen readers skip the moving band entirely and meet the brand once, in the brand line at the top of the footer. Every column is a navigation landmark named by its title, and external links say they open a new tab.",
        "The pause button is a toggle with aria-pressed and stops the motion for as long as the reader wants, which covers pause, stop and hide for moving content. It sits on the band's corner and is reachable by Tab after the links.",
      ],
    },
    {
      title: "Wiring it",
      paragraphs: [
        "If the page lives in a scrolling box rather than the window, hand that box to scrollContainer: the band then reads its scroll, and Top of page scrolls it. Route links with onNavigate or plain hrefs.",
      ],
    },
  ],
  whenToUse: ["The end of a brand-led marketing page whose name is short enough to repeat.", "A landing page that already has some motion and wants the footer to match it."],
  whenNotToUse: [
    "Documentation or app pages: use [Footer Columns](/docs/footer-columns) or [Footer Minimal](/docs/footer-minimal).",
    "A page that already has a scrolling strip of logos or words: two marquees compete. Use [Footer Wordmark](/docs/footer-wordmark) for a still name.",
  ],
};

export default meta;
