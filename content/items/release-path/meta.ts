import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "release-path",
  title: "Release Path",
  description: "A year of releases on one thin line that draws itself as the page scrolls. Each release sits on its date between monthly markers, and the one the line has reached shows what actually shipped (a short diff, the UI piece itself or a before and after number) at reading size. Picking a release jumps to it; on phones the line stands upright with everything inline.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["A year of releases on a landing page", "Roadmap told by scroll", "Migration story", "Changelog home"],
  examples: [
    { title: "Release Path", controls: ["Releases", "Five Three", "Metric", "Counter"], registry: ["release-path"] },
    { title: "As a list", controls: [], registry: ["release-path"] },
  ],
  registry: ["release-path"],
  props: [
    {
      rows: [
        { name: "entries", type: "ReleasePathEntry[]", default: "required", description: "Changelog entries, oldest first, each with an optional artifact. Two to six read best." },
        { name: "entries[].artifact", type: "{ kind: \"diff\", file, lines } | { kind: \"number\", label, before, after, format?, note? } | { kind: \"ui\", node, caption? }", description: "What shipped, at reading size. Without one, the summary is shown large." },
        { name: "title / description", type: "ReactNode", description: "Heading above the stage and one or two sentences under it." },
        { name: "metric", type: "{ label, values, format? }", description: "A counter: values[i] shows once release i is reached." },
        { name: "scrollLength", type: "number", default: "2", description: "Extra scroll while the stage is pinned, in views." },
        { name: "root / subscribe", type: "RefObject<HTMLElement> / (onScroll) => () => void", default: "window", description: "A scroll container to measure against, or an outside scroll source such as a smooth-scroll library." },
        { name: "viewHeight", type: "string", default: "\"100svh\"", description: "One view as a CSS length; the container's height when you pass root." },
        { name: "layout", type: "\"auto\" | \"list\"", default: "\"auto\"", description: "The pinned line where it fits, or always the upright list." },
        { name: "metricSize", type: "\"md\" | \"lg\"", default: "\"md\"", description: "The counter's size; lg (64px) when it is the page's one figure." },
        { name: "road", type: "boolean", default: "false", description: "A quiet band under the line so it reads as a road. Colour from --su-road, else muted." },
        { name: "selected / onSelect", type: "string / (entry) => void", default: "the newest", description: "The release picked in the list (controlled), and a callback when the visitor picks one." },
        { name: "as", type: "\"h2\" | \"h3\"", default: "\"h2\"", description: "Heading level." },
      ],
    },
  ],
  handles: [
    "Places two to six releases on one line by date, with a marker for each month in between.",
    "Draws the line with the scroll; the last release it reached is the exhibit above it, so the stage starts on the first release and is never empty.",
    "Shows what each release shipped at reading size: a short diff, the UI piece, or a before and after number with bars.",
    "Makes every release on the line a button that scrolls to it, and ticks the counter to its value.",
    "Turns into an upright list on phones, short screens and under reduced motion, where tapping a release selects it and the counter follows.",
    "Takes Changelog Feed entries as they are, so one data source serves both.",
  ],
  states: [
    { state: "First render", moves: "The upright list with every release and artefact", timing: "none" },
    { state: "Pinned (640px wide, 560px tall and up)", moves: "The line draws with the scroll; the first release is in front", timing: "follows the scroll" },
    { state: "Release reached", moves: "Its stop fills with the accent; its exhibit rises in", timing: "180ms, ease out" },
    { state: "Pick a release", moves: "The scroll moves to it and the counter ticks", timing: "smooth scroll; 280ms tick" },
    { state: "Reduced motion", moves: "The list, line drawn; jumps are instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "scroll-stage", title: "Scroll Stage", note: "The hook that drives the line." },
    { slug: "changelog-feed", title: "Changelog Feed", note: "The same entries as the full changelog." },
    { slug: "display-heading", title: "Display Heading", note: "A bigger headline above the line on a landing page." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every release on the line is a button named by its version and title; the one in front has aria-current.",
        "The exhibit sits in a polite live region, so reaching a release is announced once. The line, markers and rail are decorative and hidden.",
        "In the list each release is a toggle button with aria-pressed, and its artefact follows it in reading order. The counter does not announce every tick.",
      ],
    },
  ],
  whenToUse: [
    "A landing section that tells what shipped this year as one road, with a counter of the teams or requests it brought.",
    "A changelog or roadmap home where the order of releases is the story.",
  ],
  whenNotToUse: [
    "The full changelog with filters and details: use [Changelog Feed](/docs/changelog-feed).",
    "A long release history people read entry by entry.",
  ],
};

export default meta;
