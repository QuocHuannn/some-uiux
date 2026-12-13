import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ux-verification",
  title: "UX Verification",
  description: "An agent's report on checking a UI it built: each check passed, failed or flagged, with the screenshot it took as evidence and what it did first. One slide per check with thumbnails, a slideshow to play and pause, arrow keys to step through, a larger view, and a running and failed state.",
  section: "Blocks",
  category: "Coding agents",
  usedFor: ["Show the evidence an agent gathered when it checked its own UI", "Point at the failed check and its screenshot", "Send a failed check back to the agent"],
  examples: [
    { title: "UX Verification", controls: [], registry: ["ux-verification", "button"] },
    { title: "Running, failed, missing screenshots", controls: [], registry: ["ux-verification"] },
  ],
  registry: ["ux-verification"],
  props: [
    {
      rows: [
        { name: "report", type: "UxReport | null", description: "{ title?, subtitle?, checks }. Each check is { id, title, subtitle?, action?, status, screenshot? }." },
        { name: "status", type: "\"passed\" | \"failed\" | \"warning\"", description: "Shown as an icon with a spoken name (Passed, Failed, Needs a look), on the slide and its thumbnail." },
        { name: "screenshot", type: "{ src, alt? }", description: "The evidence image; alt defaults to the check title. A missing or broken image shows a plain panel saying so." },
        { name: "state", type: "\"running\" | \"completed\" | \"error\"", default: "\"completed\"", description: "Running shows progress with runningText; error shows the error." },
        { name: "error / runningText", type: "string", description: "The message for the error and running states." },
        { name: "interval", type: "number", default: "5", description: "Seconds per slide when the slideshow plays." },
        { name: "onExpand", type: "(check) => void", description: "Replaces the built-in larger view (a dialog) with your own viewer." },
        { name: "renderActions", type: "(check) => ReactNode", description: "Controls under a check's caption, e.g. Ask the agent to fix." },
      ],
    },
  ],
  handles: [
    "Sums the checks up as \"3/5 passed\", green when all pass and red when one fails.",
    "Shows one check at a time: the screenshot, the step number, what the agent did, the status, the title and what it saw.",
    "Steps with the side arrows, the thumbnails, or Left, Right, Home and End on the focused evidence; Space plays and pauses.",
    "Plays a slideshow that stops on any input, and waits while the block is off screen or the tab is hidden.",
    "Opens the screenshot larger in a dialog, or in your viewer through onExpand.",
  ],
  states: [
    { state: "Slide changes", moves: "Screenshots cross-fade", timing: "slow; instant with reduced motion" },
    { state: "Running", moves: "A spinner turns", timing: "until the report arrives; still with reduced motion" },
  ],
  worksWith: [
    { slug: "computer-use-viewer", title: "Computer Use Viewer", note: "The browser session the checks came from." },
    { slug: "test-results", title: "Test Results", note: "Automated tests next to the visual checks." },
    { slug: "todo-list", title: "Todo List", note: "A \"Verify the UI\" task that produced the report." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The evidence is a focusable group with aria-roledescription carousel and its key shortcuts listed; slides not in view are inert. The previous, next, expand and play buttons are labelled, play has aria-pressed. Thumbnails are buttons named \"Check 2: …, Passed\" with aria-current on the one shown. A polite live region reads the shown check while the slideshow is paused, and is silent while it plays.",
        "The slideshow never starts by itself, which keeps it within WCAG 2.2.2; with reduced motion slides switch without a fade.",
      ],
    },
  ],
  whenToUse: ["A coding agent checked a UI it changed (in a browser it drives) and you want its evidence, not just its word."],
  whenNotToUse: ["A live view of the agent's browser: use [Computer Use Viewer](/docs/computer-use-viewer).", "A gallery of images with no checks: use [Carousel](/docs/carousel)."],
};

export default meta;
