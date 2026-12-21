import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "likert-chart",
  title: "Likert Chart",
  description: "Survey answers as diverging bars: negative answers run one way from a centre line, positive the other, and a neutral middle is split across the line. Each statement sits above its bar with the negative and positive totals beside it, so questions compare at a glance. Works with any odd or even scale and mirrors in right-to-left layouts.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Agreement surveys after onboarding, events or support",
    "Frequency scales such as never to always",
    "Comparing how two groups answered the same statements",
  ],
  examples: [
    { title: "Likert Chart", controls: ["Members", "Order"], registry: ["likert-chart"] },
    { title: "Edge cases", controls: ["Data"], registry: ["likert-chart"] },
  ],
  registry: ["likert-chart"],
  props: [
    {
      rows: [
        { name: "scale", type: "string[]", default: "required", description: "Answer names from most negative to most positive. An odd length has a neutral middle drawn in grey and split across the line; an even one has none." },
        { name: "data", type: "{ key, label, counts }[]", default: "required", description: "One bar per question; `counts` follows `scale`. Shares are worked out from the counts; questions with no answers are left out." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the data table." },
        { name: "sort", type: "\"none\" | \"positive\"", default: "\"none\"", description: "Keep the order asked, or put the questions with the most positive answers first; bars glide to their new rows." },
        { name: "activeKey / onActiveChange", type: "string | null", description: "The question in focus, controlled or not; the others fade." },
        { name: "empty", type: "ReactNode", default: "\"No answers\"", description: "Shown in Chart's dashed empty box." },
      ],
    },
  ],
  handles: [
    "Scales every bar to the widest side across all questions, so lengths compare between rows.",
    "Shades answers from the strongest at the ends toward the middle, for scales from 2 to 7 points or more.",
    "Writes the share inside a segment only when it fits; the rest are in the tooltip and table.",
    "Wraps statements to two lines and clamps longer ones; the full text is in the tooltip and table.",
    "Mirrors the bars, totals and Left and Right keys in a right-to-left layout.",
  ],
  states: [
    { state: "First view", moves: "Each bar opens out from the centre line, one question after another", timing: "560ms per bar, 70ms stagger, once" },
    { state: "New data", moves: "Segments glide to their new widths and offsets", timing: "spring, about 450ms" },
    { state: "Focus", moves: "Other questions fade to 45%; the focused segment gets an outline and the tooltip glides over it", timing: "180ms; spring follow" },
    { state: "Reduced motion", moves: "Everything lands at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "split-bar", title: "Split bar", note: "One question with two or three answers." },
    { slug: "segmented-control", title: "Segmented control", note: "Switch cohort or order; bars glide." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The chart is one tab stop. Focus picks the first question; Up and Down move between questions, Left and Right between answers in screen order, Home and End jump to the extreme answers, and Escape clears the focus. Each answer is announced with its share and count.",
        "A hidden table lists every question with each answer's share and count, and a summary gives the negative, neutral and positive share per question.",
      ],
    },
  ],
  whenToUse: [
    "Several statements answered on the same ordered scale.",
    "The balance of opinion matters more than the exact share of each answer.",
  ],
  whenNotToUse: [
    "Answers with no order (pick a favourite): use a bar list.",
    "Questions on different scales: chart them separately.",
  ],
};

export default meta;
