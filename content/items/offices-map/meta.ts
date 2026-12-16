import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "offices-map",
  title: "Offices Map",
  description:
    "A team's offices on a dotted world, lit where it is daytime now and dim where it is night. Each office is a marker with its city and local time, offices inside working hours pulse, and arcs fly between open offices whenever the map is on screen. Pointing at or focusing an office fans faint routes to the others and sends one card to it on a spring: local time, hours, the offset from your own clock, a few faces with the headcount, and the address. On narrow screens city buttons pick the card, which then sits below the map.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Introducing a distributed team on an about or hiring page", "Listing several offices with addresses and local hours for visitors", "Showing customers that somebody is at work in their time zone"],
  examples: [
    { title: "Offices Map", controls: [], registry: ["offices-map"] },
    { title: "Controlled", controls: ["Studios", "Six Three", "Hours", "9 to 18 All day", "Arcs", "Autoplay Off", "Active"], registry: ["offices-map", "segmented-control"] },
  ],
  registry: ["offices-map"],
  props: [
    {
      rows: [
        { name: "offices", type: "Office[]", default: "sampleOffices", description: "{ id, city, country, lat, lon, timeZone, address, headcount, team?, labelSide? }. timeZone is an IANA name; team is a few { name, src? } faces for the card; labelSide moves the map label to the left of the marker for offices close together." },
        { name: "title / description", type: "string", default: "\"Where to find us\"", description: "The heading and the line under it." },
        { name: "activeOfficeId", type: "string | null", description: "The open card's office id when you own the state; null means none. Omit it to let the block keep it." },
        { name: "defaultActiveOfficeId", type: "string | null", default: "the westernmost office", description: "The card open on first render when uncontrolled." },
        { name: "onActiveOfficeChange", type: "(id: string | null) => void", description: "Reports the new id, or null, whenever the card moves to another office or closes (pointer, focus, a tap, a city button, Escape or the close button)." },
        { name: "workingHours", type: "[number, number]", default: "[9, 18]", description: "[from, to) on each office's own clock: 9 counts 09:00 as open and 18 counts 18:00 as shut. Saturdays and Sundays are always closed. Drives the pulse, the open line and the card's hours note." },
        { name: "autoplay", type: "boolean", default: "true", description: "Every 2.3 s a new arc launches between two open offices (any two when fewer than two are open). The timer runs only with the map on screen in a visible tab; reduced motion turns it off." },
        { name: "sampleOffices", type: "Office[]", description: "The six sample studios, exported." },
      ],
    },
  ],
  handles: [
    "Local times, open state, the hours note (until 18:00, back tomorrow at 09:00, back on Monday at 09:00) and the offset from the viewer's own clock come from the real clock and each office's time zone, and turn over on the minute",
    "Land dots are shaded in five steps by the height of the sun, worked out from the date and the time, so the night side reads fainter and drifts west hour by hour",
    "The clock is blank on the server and fills in right after hydration, so the server and the browser render the same markup",
    "A new pick mid-flight bends the card's path instead of restarting it, since the spring carries its velocity; the card opens below an office in the top half of the map and above one in the bottom half, and stays inside the map's width",
    "Arcs, pulses and pings pause when the map leaves the view or the tab is hidden; the arc timer stops entirely",
    "From 620px of width labels sit beside the markers and the card floats over the map; narrower than that, labels drop out, the dots can still be tapped, and city buttons above the card do the picking",
  ],
  states: [
    { state: "Open office", moves: "A filled dot with a ring that pulses out", timing: "2.4s loop" },
    { state: "Arc", moves: "Draws from one open office to another, then retracts into it; a ring pings where it lands", timing: "1.8s, 0.8s ping" },
    { state: "Office pointed or focused", moves: "Dashed routes fan out from it to the rest; the card travels over and its content fades up", timing: "spring, 240ms" },
    { state: "Closed", moves: "The card goes; focus returns to the office's marker if it was inside the card", timing: "instant" },
    { state: "Reduced motion", moves: "Pulses, arcs and the spring are off; the card jumps straight to the next office; routes still show", timing: "0ms" },
  ],
  worksWith: [
    { slug: "dotted-map", title: "Dotted Map", note: "The general map with markers and arcs for any data." },
    { slug: "contact-section", title: "Contact section", note: "A form and channels under the map on a contact page." },
    { slug: "team-grid", title: "Team grid", note: "The people behind each office." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Markers are buttons labelled like \"Nairobi, Kenya. 21:22 local time, open. 23 people.\", with aria-expanded and aria-controls pointing at the card. The markers are one tab stop: Arrow keys step west to east and back, Home and End jump to the ends, and moving focus onto a marker shows its card. Escape anywhere in the block closes the card.",
        "The card is a group named by its city with a named close button; closing from inside it hands focus back to that office's marker. The line of open offices is mirrored to a polite live region only when it changes after load. Dots, routes and flying arcs carry no information of their own and are aria-hidden.",
      ],
    },
    {
      title: "Wiring it",
      paragraphs: [
        "Give each office coordinates and an IANA zone; the clocks, hours and shading follow from those. Pass team photos as src, or leave them out for initials. Set labelSide to \"left\" on an office whose label would run into a neighbour.",
      ],
    },
  ],
  whenToUse: ["Pages that introduce a team working across time zones: about, hiring, contact.", "Showing which offices are working right now."],
  whenNotToUse: [
    "Hundreds of points or live data: use [Dotted Map](/docs/dotted-map) or [Map View](/docs/map-view).",
    "A single office: an address card in a [Contact section](/docs/contact-section) is enough.",
  ],
};

export default meta;
