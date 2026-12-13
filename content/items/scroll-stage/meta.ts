import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "scroll-stage",
  title: "Scroll Stage",
  description: "A hook for motion driven by scroll, with no scroll library. useScrollStage turns the scroll through a section into a progress from 0 to 1 and passes it to your render function, which writes transforms, opacity or CSS variables. All stages on a page share one frame loop that measures before it writes and skips anything off screen; with reduced motion the end state shows straight away.",
  section: "Components",
  category: "Effects",
  usedFor: ["A pinned product story told in beats", "A path or chart that draws itself", "Replaying a run as the visitor scrolls", "Panning across a floor plan or a map", "Moments inside a scrolling preview pane"],
  examples: [
    { title: "Scroll Stage", controls: ["Easing"], registry: ["scroll-stage"] },
    { title: "Inside a scroll container, pass mode", controls: [], registry: ["scroll-stage"] },
  ],
  registry: ["scroll-stage"],
  props: [
    {
      rows: [
        { name: "ref", type: "RefObject<HTMLElement>", default: "required", description: "In pin mode, a tall track with a sticky child; in pass mode, the element itself." },
        { name: "render", type: "(progress, { reduced, el }) => void", default: "required", description: "Draws the stage for a progress from 0 to 1. Write transform, opacity or a CSS variable, and read nothing from layout here. The latest function is always used." },
        { name: "options.root", type: "RefObject<HTMLElement>", default: "the window", description: "The scroll container when the stage scrolls inside one; progress is measured against it and its scroll is the one listened to." },
        { name: "options.subscribe", type: "(onScroll) => () => void", description: "An outside scroll event, such as a smooth-scroll library's, returning the unsubscribe. Keep it stable." },
        { name: "options.mode", type: "\"pin\" | \"pass\"", default: "\"pin\"", description: "pin: 0 when the track's top meets the top of the view, 1 when its bottom meets the bottom. pass: 0 when the element enters at the bottom, 1 when it leaves at the top." },
        { name: "options.disabled", type: "boolean", default: "false", description: "Pauses the stage: no measuring, no render." },
        { name: "useScrollStep", type: "(ref, steps, options?) => number", description: "A step index from the scroll (a count, or a list of thresholds). The component re-renders only when the index changes." },
        { name: "useReducedScroll", type: "() => boolean", description: "Whether the visitor asked for reduced motion, for switching a pinned layout to a stacked one." },
        { name: "beat / mix", type: "(p, from, to, ease?) => number / (a, b, t) => number", description: "An eased window of the progress (0 before from, 1 after to), and a value part of the way from a to b." },
        { name: "SCROLL_EASE / bezierEase", type: "{ out, inOut, linear } / (x1, y1, x2, y2) => Ease", description: "The kit's motion curves as functions, or your own cubic-bezier." },
        { name: "scrollStageTo", type: "(el, progress, { root?, behavior? }) => void", description: "Scrolls so a pinned stage sits at a given progress: for a scrub handle, a chapter link or a keyboard step." },
      ],
    },
  ],
  handles: [
    "Runs one animation frame loop per scroll source (the window, a container or a subscribe function), shared by every stage on it.",
    "Measures every visible stage first and then writes, so a page full of stages never interleaves reads and writes.",
    "Skips stages that are off screen, with one last frame as they leave so a fast fling still lands on 0 or 1.",
    "Expresses beats as eased windows of progress rather than time, on the kit's motion curves.",
    "Renders the final state once under reduced motion, with no listener at all.",
  ],
  states: [
    { state: "Mount", moves: "The stage renders once at its current progress; nothing plays in", timing: "none" },
    { state: "Scroll", moves: "Your render runs with the new progress", timing: "one animation frame" },
    { state: "Reduced motion", moves: "render(1) once with reduced set; no listener", timing: "0ms" },
  ],
  notes: [
    {
      title: "Inside a scroll container",
      paragraphs: ["Both demos scroll inside their own frame. Pass that frame as root so progress is measured against it and the stage follows its scroll rather than the window's."],
    },
    {
      title: "From a smooth-scroll library",
      paragraphs: [
        "The hook never takes over the page's scrolling. If your app already runs a smooth-scroll library, pass its scroll event as subscribe: a function that takes a listener and returns the unsubscribe, for example (fn) => { smooth.on(\"scroll\", fn); return () => smooth.off(\"scroll\", fn); }.",
        "Define it once, outside the component or in a memo, so the stage does not resubscribe on every render.",
      ],
    },
    {
      title: "Pass mode",
      paragraphs: ["mode: \"pass\" measures an ordinary element from the moment its top enters at the bottom of the view (0) to the moment its bottom leaves at the top (1). Use it for a path or a figure that changes as it goes by, with nothing pinned."],
    },
  ],
  worksWith: [
    { slug: "scroll-over-hero", title: "Scroll-over Hero", note: "A ready-made pinned title with a window rising under it." },
    { slug: "scroll-progress", title: "Scroll Progress", note: "A reading bar for the whole page." },
  ],
  whenToUse: [
    "A pinned section that tells a story in steps as the visitor scrolls: a release going out, a run replayed, a camera moving.",
    "A figure that changes as it passes through the view, in the page or in a scroll container.",
  ],
  whenNotToUse: [
    "Something that only needs to fade in once when it comes into view: a reveal on intersection is enough.",
    "A pinned title with a product window rising under it: use [Scroll-over Hero](/docs/scroll-over-hero).",
  ],
};

export default meta;
