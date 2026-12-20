import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "scroll-screenshot",
  title: "Scroll Screenshot",
  description:
    "A frame onto a tall page capture that scrolls the whole page past on hover and glides back up, fast, when the pointer leaves. Keyboard focus plays it, Enter pauses, Escape returns; on touch a tap plays it. An image or any tall element; an ordinary scroll box under reduced motion.",
  section: "Components",
  category: "Media",
  usedFor: [
    "Portfolio and case-study grids where each project is a long page",
    "Template and theme galleries that should show the whole page, not just the hero",
    "Showcase sections that let a visitor skim a long landing page in a small card",
  ],
  examples: [
    { title: "Scroll screenshot", controls: ["Motion", "Glide Bounce Zoom", "Duration", "3 s 6 s 10 s"], registry: ["scroll-screenshot", "segmented-control"] },
    { title: "Template card", controls: [], registry: ["scroll-screenshot", "button"] },
  ],
  registry: ["scroll-screenshot"],
  props: [
    {
      rows: [
        { name: "src", type: "string", description: "URL of a tall page capture. Pass `children` instead to scroll any element." },
        { name: "alt", type: "string", description: "What the capture shows. It is the frame's accessible name, so describe the whole page." },
        { name: "children", type: "ReactNode", description: "A tall element shown as a picture: inert, hidden from assistive tech, never clickable." },
        { name: "variant", type: "\"glide\" | \"bounce\" | \"zoom\"", default: "\"glide\"", description: "Smooth ease; a small overshoot at the bottom; or a slight zoom that settles as it scrolls." },
        { name: "duration", type: "number", default: "6000", description: "Milliseconds from top to bottom. Longer pages read better with a longer time." },
        { name: "returnSpeedup", type: "number", default: "6", description: "How many times faster the way back up is." },
        { name: "contentClassName", type: "string", description: "Classes for the image or the children's wrapper." },
        { name: "className", type: "string", default: "aspect-[4/3]", description: "Frame size, radius and border. The frame needs a definite height (an aspect ratio or a height)." },
      ],
    },
  ],
  handles: [
    "The frame is a size container, so the travel is exactly the content height minus the frame height, with nothing measured in script",
    "The way down and the way back have their own timing, so leaving never plays the slow scroll in reverse",
    "Hover only plays on devices that can hover; touch and pen use tap to play and tap to return, so a tap never leaves it stuck",
    "Keyboard focus plays it like hover; Enter or Space freezes it where it is and resumes it, Escape sends it back up",
    "Under reduced motion it is a plain scroll box, so the whole page can still be read with the wheel, a finger or the arrow keys",
  ],
  states: [
    { state: "Hover / keyboard focus / tap", moves: "Scrolls to the bottom and rests there", timing: "duration, ease in-out" },
    { state: "Leave / blur / Escape / second tap", moves: "Glides back to the top", timing: "duration ÷ returnSpeedup" },
    { state: "Enter or Space", moves: "Freezes in place; again resumes", timing: "instant" },
    { state: "Zoom variant", moves: "Starts at 110%, settles to 100% on the way down", timing: "with the scroll" },
    { state: "Reduced motion", moves: "No scrolling by itself; scroll it yourself", timing: "none" },
  ],
  worksWith: [
    { slug: "device-frame", title: "Device Frame", note: "Put the capture on a laptop or a phone screen." },
    { slug: "window-chrome", title: "Window Chrome", note: "A desktop window around the frame." },
    { slug: "photo-grid", title: "Photo Grid", note: "Lay several captures out as a gallery." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The frame is one focusable picture (role img) named by `alt`, so write an alt that covers the whole page, not just the top. Content passed as children is inert and hidden from assistive tech: never put links or controls in it. Keyboard focus plays it the way hover does, Enter or Space pauses, and Escape returns it to the top.",
        "With reduced motion nothing moves by itself; the frame scrolls under the wheel, a finger or the arrow keys instead.",
      ],
    },
  ],
  whenToUse: ["A long page has to fit a small card and the visitor should still get a sense of all of it."],
  whenNotToUse: [
    "A live, clickable preview of a page: use [Web Preview](/docs/web-preview).",
    "A story told as the visitor scrolls the page: use [Phone Scroll Story](/docs/phone-scroll-story) or [Scroll Story](/docs/scroll-story).",
  ],
};

export default meta;
