import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "image-trail",
  title: "Image Trail",
  description:
    "Move the pointer across an area and photos drop in behind it, one every few dozen pixels. Each pops up on a small spring, leans the way the pointer was heading, then drifts on with that momentum as it shrinks and fades. The photos come in the order you set, so a sweep reads like flipping through a stack.",
  section: "Components",
  category: "Effects",
  usedFor: ["A portfolio, studio or shop hero where the work is the story", "A travel, food or product page told as a sequence of photos", "A launch page that should feel playful from the first move"],
  examples: [{ title: "Image Trail", controls: ["Spacing", "55px 80px 130px", "Size", "120px 150px 190px", "Disabled"], registry: ["image-trail"] }],
  registry: ["image-trail"],
  props: [
    {
      rows: [
        { name: "images", type: "{ src: string; alt?: string }[]", description: "Photos in the order the trail shows them; it starts over after the last. Pass small renditions (about 2.5 times size wide) since every photo is decoded on mount." },
        { name: "children", type: "ReactNode", description: "Content over the trail: a headline, a line, a button. It stays in the reading order and fully clickable." },
        { name: "spacing", type: "number", default: "80", description: "Pointer travel in px before the next photo. Doubled under reduced motion." },
        { name: "lifetime", type: "number", default: "900", description: "Time in ms a photo stays before it drifts and fades (the fade adds about half a second)." },
        { name: "size", type: "number", default: "150", description: "Photo width in px." },
        { name: "aspectRatio", type: "number", default: "3 / 4", description: "Photo width divided by height. Photos are cropped to it." },
        { name: "maxTilt", type: "number", default: "12", description: "Largest lean in degrees, reached on a fast sideways sweep." },
        { name: "poolSize", type: "number", default: "12", description: "Most photos on screen at once (1 to 32). The oldest one is reused first." },
        { name: "intro", type: "boolean", default: "false", description: "One short wave of photos across the middle the first time the area is mostly in view, as a hint. Skipped under reduced motion and as soon as the pointer moves in." },
        { name: "disabled", type: "boolean", default: "false", description: "No new photos, and touch scrolling goes back to the page in every direction." },
        { name: "className / style", type: "-", description: "On the root. Give it a height." },
      ],
    },
  ],
  handles: [
    "Waits for spacing px of pointer travel and at least 50ms before the next photo, so even a quick flick lays down a neat row rather than a heap",
    "Pops each photo in on a spring from just over half size, leans it with the sideways speed plus a small alternating offset, and drifts it along the pointer's last direction as it fades",
    "Recycles a fixed set of nodes and moves them with WAAPI, touching only transform and opacity, so the DOM stays the same size however long you sweep",
    "Keeps the photos in an aria-hidden layer under your content that never takes the pointer",
  ],
  states: [
    { state: "Pointer moves", moves: "A photo pops in at the pointer every spacing px and leans with the motion", timing: "spring pop" },
    { state: "Photo ages", moves: "Drifts on, shrinks and fades", timing: "after lifetime, 520ms" },
    { state: "Intro", moves: "One wave of photos across the middle", timing: "about 1.1s, once" },
    { state: "Touch", moves: "A sideways drag draws the trail; an up or down swipe scrolls the page", timing: "same" },
    { state: "Reduced motion", moves: "Photos crossfade in place, half as often, with no scale, lean or drift", timing: "linear fade" },
  ],
  worksWith: [
    { slug: "photo-grid", title: "Photo Grid", note: "Where people go to look at each photo properly." },
    { slug: "spotlight", title: "Spotlight", note: "A quieter pointer effect for cards and stat tiles." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The trail is decoration: it lives in an aria-hidden layer, its images have empty alt text, and it never takes focus or the pointer. Anything people need belongs in children, which keep their normal order and semantics. Keyboard and screen reader users lose nothing by not seeing it.",
        "The area sets touch-action: pan-y, so vertical swipes always scroll the page. Use disabled on small screens if even sideways drags should belong to the page.",
      ],
    },
  ],
  whenToUse: ["A hero where photos carry the message and a playful first move helps."],
  whenNotToUse: [
    "Photos that deserve a proper look: use [Photo Grid](/docs/photo-grid) or [Lightbox](/docs/lightbox).",
    "Behind long text people have to read; the photos cover it in passing.",
  ],
};

export default meta;
