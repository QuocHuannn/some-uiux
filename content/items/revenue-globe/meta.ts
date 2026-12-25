import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "revenue-globe",
  title: "Revenue Globe",
  description:
    "Orders leave the cities that place them and fly home to one city on a dotted globe, while a timeline of the day sits underneath. Drag the timeline back to any minute, or press play to watch the whole day run up to the present at fifteen minutes a second; sales, order counts, the regional split and the busiest cities follow whatever moment is on screen.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: ["A sales or operations overview that shows where the money comes from today", "A status wall for a shop that sells across time zones", "A board-meeting slide that replays a launch day"],
  examples: [
    { title: "Revenue Globe", controls: ["Stop the clock"], registry: ["revenue-globe"] },
    { title: "Your own cities and currency", controls: ["onTimeChange"], registry: ["revenue-globe"] },
  ],
  registry: ["revenue-globe"],
  props: [
    {
      rows: [
        { name: "home", type: "{ id, name, lat, lon, zone }", default: "Singapore, SGT", description: "The city every arc lands in. zone is the short clock name shown next to the time." },
        { name: "regions", type: "{ id, name }[]", default: "4 sample regions", description: "Groups for the share bars and the city filter, in display order." },
        {
          name: "cities",
          type: "RevenueCity[]",
          default: "34 sample cities",
          description: "{ id, name, country, region, lat, lon, offset, weight, basket }. offset is hours from the home clock to the city's clock; weight and basket only matter to buildDay.",
        },
        {
          name: "day",
          type: "{ bucket, orders, sales }",
          default: "SAMPLE_DAY",
          description: "Orders and sales per city per bucket of `bucket` seconds, starting at the home city's midnight. buildDay(cities, { perWeight, seed }) makes a plausible one from city weights and local hours.",
        },
        { name: "now", type: "number", default: "55200 (15:20) for the sample", description: "Seconds after the home midnight at first render. Read your clock after mount and pass it here. Without it your whole day counts and the clock stands still." },
        { name: "live", type: "boolean", default: "true", description: "Runs the clock a second at a time and flies the orders as they come in. Off, the present stands still; scrubbing and playback still work." },
        { name: "formatMoney", type: "(n) => string", default: "US dollars, no cents", description: "Formats every amount: totals, rows and announcements." },
        { name: "regionColors", type: "string[]", default: "indigo, sky, amber, green", description: "Arc and bar colour per region, in order. Use rgb() or hex: the arcs are drawn on a canvas." },
        { name: "title / description", type: "string", default: '"Orders by city"', description: "The header." },
        { name: "onTimeChange", type: "(seconds) => void", description: "Fires whenever the moment on screen moves: ticks, playback, scrubbing, Back to now." },
        { name: "buildDay / SAMPLE_*", type: "exports", description: "The day builder and the sample home, regions, cities, day and now." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of home, regions, cities, day or now is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Totals at any second come from prefix sums with interpolation inside a bucket, so scrubbing is one lookup per city",
    "Arcs are whole orders: fractions carry over per city between ticks, the busiest cities fly first, at most three or four per tick",
    "Scrubbing or jumping clears the carried orders, so a jump never fires a burst of arcs",
    "The timeline cannot go past the present; future hours stay empty",
    "Playback reaching the present hands back to the live clock",
    "The city list keeps the order it had on first render, so rows never jump under the pointer while time moves",
    "The clock ticks only while the block is on screen and the tab is visible; a late tick counts at most two ticks",
  ],
  states: [
    { state: "Live", moves: "Clock advances by the second, new orders fly home, totals roll", timing: "250ms tick" },
    { state: "Playing back", moves: "Time runs from midnight (or the scrubbed minute) to now, arcs from the busiest cities", timing: "15 minutes per second" },
    { state: "Paused at a moment", moves: "Everything shows that minute; Back to now returns", timing: "instant" },
    { state: "City selected", moves: "Globe turns to the city and stops drifting; totals, bars and timeline show only that city", timing: "eased turn" },
    { state: "Reduced motion", moves: "The globe holds still with the recent arcs drawn; the clock, playback and scrubbing still work", timing: "-" },
  ],
  worksWith: [
    { slug: "agent-globe", title: "Agent Activity Globe", note: "The globe inside; use it alone for links between any two places." },
    { slug: "revenue-explorer", title: "Revenue Explorer", note: "Revenue over months rather than one day." },
    { slug: "live-metrics", title: "Live Metrics", note: "The same figures as plain tiles." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The timeline is a slider called Time of day, and its value text is the clock time in the home zone. Arrow keys step five minutes; hold Shift, or use Page Up and Page Down, to step sixty. Home jumps to midnight, End to the present.",
        "Every region row and city row is a toggle button, named with its amounts. Picking one, playing, pausing and going back to now are read from one polite region; the ticking clock and the arcs are not announced. Escape clears the city, then the region.",
        "Back to now and the play button never leave the page: at the present, Back to now reads Showing now and is aria-disabled, so focus always has somewhere to stay.",
      ],
    },
  ],
  whenToUse: ["Showing where orders or payments come from during one day, with a way to look back at any minute.", "Shops and services that sell across many time zones, where the map itself tells the story."],
  whenNotToUse: [
    "Comparing exact regional numbers: a table or a bar chart reads faster; use [Data Table](/docs/data-table).",
    "Links between arbitrary places with no single home: use [Agent Activity Globe](/docs/agent-globe).",
  ],
};

export default meta;
