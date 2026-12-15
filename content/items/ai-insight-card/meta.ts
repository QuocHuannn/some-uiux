import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ai-insight-card",
  title: "AI Insight Card",
  description: "A metric card that answers \"why did this move?\" without leaving the dashboard. One button asks for an explanation: a short status shimmers while the numbers are read, then the answer types itself out a few words at a time. The causes it names line up underneath as numbered rows whose bars grow left for a loss and right for a gain, and the matching number appears on the trend line at the day it happened. Rate the answer, stop it midway, regenerate it, or retry when the request fails.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: ["A dashboard number people keep asking about: sign-ups, revenue, reply times, churn", "Weekly reviews that want the reason next to the figure", "Adding AI analysis to an existing chart without opening a chat"],
  examples: [
    { title: "AI Insight Card", controls: ["Failure", "Fail the next answer", "Speed", "Slow analysis"], registry: ["ai-insight-card", "switch"] },
    { title: "Lower is better, opened", controls: [], registry: ["ai-insight-card"] },
    { title: "Edge cases", controls: ["Case", "Long Fails Flat"], registry: ["ai-insight-card", "segmented-control"] },
  ],
  registry: ["ai-insight-card"],
  props: [
    {
      rows: [
        { name: "title / period", type: "string", description: "The metric name (the card's heading) and a short range label beside it." },
        { name: "value / previous", type: "number", description: "The current figure and the one it is compared with. The delta badge shows the relative change with an arrow, a hidden Up/Down word and the tone." },
        { name: "comparisonLabel", type: "string", default: '"vs previous period"', description: "Text after the delta badge." },
        { name: "series", type: "number[]", description: "The trend, oldest first. Drawn as a line with a soft fill, stretched to the card width." },
        { name: "range", type: "[string, string]", description: "Labels under the first and last point." },
        { name: "reference", type: "{ value, label }", description: "A dashed horizontal line, such as the earlier period's daily average. The label is part of the chart's accessible name." },
        { name: "format", type: "(n) => string", default: "grouped integer", description: "Formats the value, the reference and each cause's size (the sign is added for you)." },
        { name: "lowerIsBetter", type: "boolean", default: "false", description: "For costs and waits: a rise reads as bad news, a cause that adds reads in the destructive colour." },
        { name: "explain", type: "({ signal, attempt }) => Promise<Insight>", description: "Asks your analysis endpoint. Resolve with { segments, drivers }. The signal aborts on Stop, Hide, Regenerate and unmount; a rejection shows its message with Retry." },
        { name: "insight", type: "Insight", description: "Without explain, this answer is revealed after a short simulated pause." },
        { name: "Insight.segments", type: "{ text, driver? }[]", description: "The answer in pieces. A piece with driver set lights that cause's marker and row as soon as the typing reaches it, and is underlined while it is read." },
        { name: "Insight.drivers", type: "{ id, label, detail?, impact, index }[]", description: "Causes in rank order, numbered from 1. impact is signed in the metric's unit; index is the point in series where the marker sits." },
        { name: "readingLabel", type: "string", default: '"Looking through the numbers"', description: "The shimmering status while the answer is prepared." },
        { name: "source", type: "ReactNode", description: "A caption in the answer footer, e.g. what data the answer is based on." },
        { name: "defaultOpen", type: "boolean", default: "false", description: "Opens the answer and asks once on mount." },
        { name: "onExplain / onExplained", type: "(attempt) => void / (insight) => void", description: "When a request starts, and when an answer has fully appeared." },
        { name: "onFeedback", type: '(vote: "up" | "down" | null) => void', description: "The thumbs in the footer; pressing the chosen one again clears it. Regenerating resets the vote." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "The full answer is laid out invisibly under the typed text, so the card does not grow while it types",
    "Typing reveals 3 to 6 words every 36ms; each chunk fades in over 140ms",
    "A cause lights up when the sentence about it starts: its number scales onto the line, its row brightens and its bar grows to its share",
    "Diverging bars: losses grow left from the middle, gains grow right, scaled to the largest cause",
    "Pointing at a cause highlights its marker and its sentence",
    "One footer button turns from Stop into Regenerate or Retry, so keyboard focus never falls off the card",
    "Every request can be aborted: Hide, Stop, Regenerate and unmount cancel it, and a late answer is ignored",
  ],
  states: [
    { state: "Ask", moves: "The answer folds open; the status shimmers", timing: "glide" },
    { state: "Typing", moves: "Words fade in; markers and rows light in order", timing: "36ms ticks, 140ms fade, 200ms marker" },
    { state: "Cause reached", moves: "Bar grows from the middle", timing: "240ms ease-out" },
    { state: "Done", moves: "Feedback and Regenerate appear; one announcement", timing: "instant" },
    { state: "Stopped", moves: "Typing freezes, marked as stopped", timing: "instant" },
    { state: "Error", moves: "Message with Retry", timing: "instant" },
    { state: "Reduced motion", moves: "The answer appears whole after the status; bars and markers change in place", timing: "0ms" },
  ],
  worksWith: [
    { slug: "live-metrics", title: "Live Metrics", note: "A grid of live numbers; use this card for the one people ask about." },
    { slug: "metric-ticker", title: "Metric Ticker", note: "A strip of headline numbers above the dashboard." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a section named by the metric. The ask button carries aria-expanded and aria-controls, and the answer is aria-busy while it is prepared and typed. The chart is one image whose name gives the first and last values and the reference line.",
        "A polite live region speaks once per outcome: the full answer when it has appeared, a stop or an error. Causes the answer has not reached yet are hidden from assistive tech; reached causes are list items whose text carries the sign as well as the colour.",
      ],
    },
    {
      title: "Writing the answer",
      paragraphs: ["Return at most five causes, largest first, that roughly add up to the change. Write one sentence per cause, tagged with its id and kept in rank order; the markers then follow the reading."],
    },
  ],
  whenToUse: ["One headline number that needs a reason next to it."],
  whenNotToUse: ["Open questions across many tables: use a chat or a query tool.", "A number with no story behind it: use a plain stat.", "Many series at once: use a full chart."],
};

export default meta;
