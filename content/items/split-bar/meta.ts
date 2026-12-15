import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "split-bar",
  title: "Split Bar",
  description: "One bar that always adds up to 100%, split into shares. Point at a segment or arrow to it and it widens to give its exact share and value while the others make room; switch segments off in the legend and the rest reflow on springs. Labels sit inside when they fit and step out onto leader lines when they do not.",
  section: "Components",
  category: "Data display",
  usedFor: ["Traffic or signup sources in a dashboard card", "A budget or spend breakdown with exact figures on demand", "Storage by file type", "Survey answers or device mix that changes between periods"],
  examples: [
    { title: "Split Bar", controls: ["Period", "Week Month Quarter", "Data", "Channels Topics Long names One Empty", "Legend", "On Off"], registry: ["split-bar"] },
    { title: "Budget", controls: [], registry: ["split-bar", "button"] },
  ],
  registry: ["split-bar"],
  props: [
    {
      rows: [
        { name: "segments", type: "{ id, label, value, color? }[]", description: "What fills the bar, left to right. A segment's width is its value divided by the sum of the segments still switched on; entries at or below zero are skipped. Ids pair old and new data, so swapping datasets glides the bar instead of rebuilding it." },
        { name: "title / description", type: "string", description: "Heading and one line under it. The title also names the bar unless label is set." },
        { name: "format", type: "Intl.NumberFormatOptions", default: "whole numbers", description: "How values read in the readout, e.g. currency for a budget. Shares always read as a percent with one decimal." },
        { name: "unit", type: "string", description: "A word after values in the readout: sessions, GB." },
        { name: "totalLabel", type: "string", default: '"Total"', description: "The readout label while nothing is highlighted." },
        { name: "hidden / defaultHidden / onHiddenChange", type: "string[] / string[] / (hidden) => void", default: "[]", description: "Ids switched off. Control it, or let the legend and keyboard own it." },
        { name: "legend", type: "boolean", default: "true", description: "Toggle buttons for every segment; hovering one highlights its segment." },
        { name: "locale", type: "string", default: '"en-US"', description: "Fixed so the server and the browser print the same digits." },
        { name: "label", type: "string", description: "Accessible name when there is no title, or a different one." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root." },
      ],
    },
  ],
  handles: [
    "Every segment is a full-width layer cut with clip-path and one spring per width, so the bar adds up to 100% in every frame and never touches layout",
    "The segment under the pointer gains a little width (more if it needs room for its own label) while the rest shrink in step and fade back",
    "Labels go inside as name and share, share alone, or outside on an S-shaped leader, picked from the target width so they never flicker mid-motion",
    "Outside labels are pushed apart so they never overlap, and the lane under the bar opens and closes smoothly",
    "Every percentage, value and total turns over digit by digit, up or down to match the change",
    "The last visible segment refuses to switch off with a small shake, and says why",
    "A segment that leaves the data closes in place; a new one opens from nothing",
  ],
  states: [
    { state: "Highlight", moves: "Segment edges spring to the widened split; the others fade to 45%", timing: "glide spring; 180ms fade" },
    { state: "Switch off / on", moves: "The segment closes in place and the rest reflow; percentages roll", timing: "glide spring; 420ms roll" },
    { state: "New data", moves: "One continuous reflow by id", timing: "glide spring" },
    { state: "Label moves outside", moves: "The name column closes beside the share; the outside label fades in on its leader and the lane opens", timing: "glide; 120ms fade" },
    { state: "Readout", moves: "Total and highlighted segment swap with a 4px rise", timing: "180ms" },
    { state: "Refused", moves: "The legend item shakes", timing: "280ms" },
    { state: "Reduced motion", moves: "Edges, labels and digits change at once; no shake", timing: "0ms" },
  ],
  worksWith: [
    { slug: "category-bar", title: "Category Bar", note: "For ranges on a scale with a marker for where a value falls, such as a score against bands." },
    { slug: "bar-list", title: "Bar List", note: "When there are more than eight categories, or absolute values matter more than the split." },
    { slug: "spark-chart", title: "Spark Chart", note: "For how each share moved over time." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Keyboard users reach the bar as a single stop; it is a group whose name reads out each share that is switched on, plus a one-line hint. Arrows, Home and End walk the highlight and speak the segment's name, percentage and value through a polite status region; Enter hides the highlighted segment, Escape drops the highlight. Pointer hover stays silent.",
        "Each legend entry is a pressed-or-not button labelled with its category and either its percentage or off. Hidden categories are marked three ways besides colour: an outlined swatch, a line through the name and an Off tag. Bar labels, leader curves and the moving digits are kept from screen readers, which already hear the same figures from the group name.",
      ],
    },
    {
      title: "Split Bar or Category Bar",
      paragraphs: [
        "Category Bar draws fixed ranges on a scale (score bands, a credit range) with cumulative ticks and a marker for one value. Split Bar is a part-to-whole view: the shares are the data, people compare them, read exact figures on demand and leave categories out. Use Category Bar to say where a value falls; use Split Bar to say what a whole is made of.",
      ],
    },
  ],
  whenToUse: ["Showing what a total is made of, with roughly two to eight parts, inside a card or a header strip, when readers want exact numbers and the option to hide a part."],
  whenNotToUse: [
    "Ranges on a scale with a marker: use [Category Bar](/docs/category-bar).",
    "Many categories or absolute comparison: use [Bar List](/docs/bar-list).",
    "The trend of each share over time matters more than today's split: use a stacked [Chart](/docs/chart).",
  ],
};

export default meta;
