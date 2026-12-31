import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "page-portal",
  title: "Page Portal",
  description:
    "A card with a live opening in it, and a way through to the next page. Press it and the camera leans into the opening until there is nothing else, flies on through a night sky, a bank of clouds, deep water or an endless hall while the page changes, and comes out onto the new page. Going back flies out of the same card. It works with any router, says so when a page is slow or fails, and changes the page at once under reduced motion.",
  section: "Components",
  category: "Effects",
  usedFor: ["A launch, a game or an exhibition site with a few rooms worth entering", "The one big step in a site: from the front page into the thing itself", "A chapter change in a long story"],
  examples: [
    { title: "Page Portal", controls: [], registry: ["page-portal"] },
    { title: "Slow or failing", controls: ["The next page is", "Quick Slow Failing"], registry: ["page-portal"] },
    { title: "Whole window, with a router", controls: [], registry: ["page-portal"] },
  ],
  registry: ["page-portal", "shader-canvas"],
  props: [
    {
      title: "PagePortal",
      rows: [
        { name: "children", type: "ReactNode", description: "The current page. PagePortal has to stay mounted while the page changes: put it in the layout, around the part that a route replaces. Leave a fixed header outside it." },
        { name: "navigate", type: "(href, signal) => void | Promise", description: "Changes the page, for example (href) => router.push(href). When it returns a promise the flight goes on until it settles, and a rejection shows as a failure. signal is aborted when the visitor turns back or the page times out. Left out, the browser loads the address." },
        { name: "location", type: "string | number", description: "The page on show, such as the pathname. Give it when navigate returns before the page has changed, as most routers do: the flight then ends when it changes, or at once for an address on the same page." },
        { name: "cover", type: '"window" | "stage"', default: '"window"', description: "Fly through the whole browser window, or only through this element (give it a height)." },
        { name: "duration", type: "number", default: "1000", description: "Ms from the press to full speed. The way out takes 900." },
        { name: "slowAfter / timeout", type: "number", default: "1500 / 20000", description: "Ms at full speed before it says that this takes longer, and before it counts as failed." },
        { name: "labels", type: "{ opening, slow, failed, retry, goBack, page }", description: "Its words. The first three get the label of the door." },
        { name: "onArrive / onError", type: "(href) => void / (error, href) => void", description: "Landed on the new page; the page failed or timed out." },
      ],
    },
    {
      title: "PagePortalDoor, PagePortalWindow, PagePortalBack",
      rows: [
        { name: "PagePortalDoor", type: "href, label, world, navigate, ...link props", description: "The card: a real link, so a new tab, a middle click and copying the address work as usual. label names the page in the messages." },
        { name: "PagePortalWindow", type: "world, className", default: '"night"', description: 'The opening: "night", "clouds", "deep", "hall", or { glsl, fallback } with a world of your own. Any size and radius: an arch, a circle, a plain rectangle. Without one, the whole card is the opening.' },
        { name: "PagePortalBack", type: "href, label, ...link props", description: "A link that flies back out of the door you came in by." },
        { name: "usePagePortal()", type: "{ phase, travel }", description: "travel({ href, label, door, world, navigate, back }) starts a trip from code and resolves to true once landed, false when it was called off." },
      ],
    },
  ],
  handles: [
    "Starts from exactly what the opening shows, at the same moment and the same size, so entering it has no cut",
    "Never looks past the edges of the page, wherever on it the door is, and keeps the shape of the door for the way out",
    "Changes the page only while it is covered, and measures the new one before it comes out",
    "Escape turns round on the way in and while waiting, and lands at once on the way out",
    "Flies out of the same card when going back, and scrolls to it first when the router put the page at its top; out of the middle when that card is gone",
    "Calls the flight off when the browser's Back changes the page before it has left",
    "Compiles the flight when a door is pointed at or focused, and lets its canvas go a few seconds after landing",
    "Keeps fixed elements in the page where they are while the page is moving",
  ],
  states: [
    { state: "At rest", moves: "Each opening shows its world, drifting slowly; faster while the card is pointed at or focused. Still when off screen", timing: "continuous" },
    { state: "Going in", moves: "The page grows toward the opening until it fills the view", timing: "1s, gathering speed" },
    { state: "The page is changing", moves: "Full speed ahead", timing: "as long as it takes" },
    { state: "Slow", moves: "A note with a way back slides in at the bottom", timing: "after 1.5s" },
    { state: "Failed or timed out", moves: "The note says so and offers to try again", timing: "at once, or after 20s" },
    { state: "Coming out", moves: "An opening onto the new page grows and the page comes closer", timing: "900ms" },
    { state: "No WebGL2", moves: "The same flight over a plain gradient", timing: "the same" },
    { state: "Reduced motion", moves: "The openings are still pictures and the page changes at once; slow and failed show as a note over the page", timing: "instant" },
  ],
  worksWith: [
    { slug: "morphing-dialog", title: "Morphing Dialog", note: "For a closer look at the same thing, without leaving the page." },
    { slug: "shader-canvas", title: "Shader Canvas", note: "Installed with it: the mount that draws the worlds." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A door is a link with the text of your card. Pressing it moves focus into a dialog named after the page that opens; on arrival focus goes to the first element marked data-su-arrival, else the first h1 or h2, and going back returns it to the door.",
        "Slow is a status and failed is an alert, each with buttons that get focus. Escape always leads back until the new page is there.",
        "A flight is a strong movement across the whole view. Under reduced motion there is none.",
      ],
    },
    {
      title: "With a router",
      paragraphs: [
        "In Next.js, copy `AppPortal` from the code of the third example into a client component, import `useRouter` and `usePathname` from `next/navigation`, and put it in a layout around `{children}`: `<body><Header /><AppPortal>{children}</AppPortal></body>`.",
        "It gives PagePortal `location={pathname}` and a `navigate` that calls `router.push(href)`. The one line to keep is `signal.addEventListener(\"abort\", () => router.replace(pathname, { scroll: false }))`: without it the router still opens a slow page after the visitor has turned back.",
        "The flight ends as soon as the pathname changes: on the page itself, on its `loading.tsx` if it has one, or on its `error.tsx` if it throws. The slow note is for routes without a loading state, and the failed note for one that never answers. The browser's own Back button works as always and does not fly; focus returns to the door.",
      ],
    },
  ],
  whenToUse: ["One to five destinations on a page that deserve an entrance."],
  whenNotToUse: ["Everyday navigation, menus and lists: two seconds per page is too long. Use plain links.", "Detail that belongs to the card: use [Morphing Dialog](/docs/morphing-dialog)."],
};

export default meta;
