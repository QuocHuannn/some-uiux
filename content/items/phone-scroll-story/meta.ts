import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "phone-scroll-story",
  title: "Phone Scroll Story",
  description: "A phone that pins while the page scrolls through its scenes: it can open as a fan that closes into one phone, then each scene changes the screen and the copy beside it. A scene index jumps to any scene.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["A mobile app landing that walks through what the app does, scene by scene", "An opening fan of several screens that closes into the one phone the story follows"],
  examples: [{ title: "Phone Scroll Story", controls: ["Phone side", "Opening fan"], registry: ["phone-scroll-story"] }],
  registry: ["phone-scroll-story"],
  props: [
    {
      rows: [
        { name: "scenes", type: "{ id, label, screen, aside? }[]", description: "One per chapter: the phone's screen, what stands beside it, and its name in the index." },
        { name: "fan", type: "ReactNode[]", description: "Screens of 2 or 4 side phones that open around the phone and close as the story starts." },
        { name: "introShare", type: "number", default: "0.2 / 0", description: "Share of the scroll the fan takes to close (0 without a fan)." },
        { name: "phoneSide", type: '"left" | "right"', default: '"left"', description: "Where the phone stands once the story runs." },
        { name: "scrollLength", type: "number", default: "0.9 a scene + 0.6", description: "Scroll length in views besides the stage itself." },
        { name: "phoneWidth", type: "number", default: "300", description: "The widest the phone gets in px; it also shrinks to fit the stage height." },
        { name: "index / indexLabel", type: "boolean / string", default: 'true / "Scenes"', description: "The scene buttons under the stage, and their accessible name." },
        { name: "onSceneChange", type: "(index, scene) => void", description: "When the active scene changes, to carry it into the rest of the page." },
        { name: "overlay", type: "ReactNode", description: "Drawn on the phone above every screen, such as a notch island." },
        { name: "backdrop", type: "ReactNode", description: "Drawn behind the phone on the pinned stage, a full view tall. Decorative." },
        { name: "root / viewHeight", type: "RefObject / string", default: '- / "100svh"', description: "A scroll container and its height, when the story scrolls inside one." },
        { name: "screenClassName", type: "string", description: "Class of each phone screen." },
      ],
    },
    {
      title: "States",
      rows: [
        { name: "Fan closing", type: "Side phones slide out, turn and fade; the phone glides to its side; the copy fades in", default: "the first introShare of the scroll", description: "scroll-linked, ease in-out" },
        { name: "Scene change", type: "The screen cross-fades, the copy rises 8px in after a beat", default: "280ms / 180ms", description: "ease out" },
        { name: "Index press", type: "Scrolls the page to that scene", default: "smooth, instant with reduced motion", description: "-" },
        { name: "Narrow, short, reduced motion, server", type: "A plain stack of phone and copy per scene", description: "-" },
      ],
    },
  ],
  handles: [
    "Pins one phone while the page scrolls and maps the scroll to scenes.",
    "Opens with an optional fan of 2 or 4 side phones that slide out, turn and fade as the phone glides to its side.",
    "Cross-fades the screen and raises the copy beside it on each scene change.",
    "Jumps to any scene from the index, and reports the active scene through onSceneChange.",
    "Falls back to a plain stack of phone and copy when narrow, short, under reduced motion and on the server.",
  ],
  states: [],
  worksWith: [
    { slug: "device-frame", title: "Device frame", note: "The phone body the story draws, and a laptop that opens as the page scrolls." },
    { slug: "scroll-over-hero", title: "Scroll-over hero", note: "A product window under a pinned title." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every scene's copy is in the page. On the pinned stage the inactive screens and asides are hidden from assistive tech and inert.",
        "The side phones of the fan are decoration: aria-hidden and inert. The scene index is a nav of buttons; the active one has aria-current.",
      ],
    },
  ],
  whenToUse: ["A mobile app landing where one phone pins and the page scrolls through what it does, scene by scene.", "An opening fan of several screens that closes into the one phone the story follows."],
  whenNotToUse: ["A laptop that opens as the page scrolls: use [Device Frame](/docs/device-frame).", "A product window under a pinned title: use [Scroll-over Hero](/docs/scroll-over-hero)."],
};

export default meta;
