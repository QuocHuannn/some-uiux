import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "floor-plan",
  title: "Floor Plan",
  description: "A plan of rooms, desks, stands or shops drawn from simple shapes. It shows what is free, taken, free soon or yours, on as many floors as there are. Find a place by name, walk from room to room with the arrow keys, zoom in on a desk and book it. The same places stand beside it as a list.",
  section: "Blocks",
  category: "Workspace",
  usedFor: ["Booking a room or a desk", "Market halls and shopping streets", "Stands at a trade fair"],
  examples: [
    { title: "Floor Plan", controls: [], registry: ["floor-plan"] },
    { title: "Stands at a market hall", controls: [], registry: ["floor-plan"] }
  ],
  registry: ["floor-plan"],
  props: [
    {
      title: "FloorPlan",
      rows: [
        { name: "floors", type: "PlanFloor[]", default: "required", description: "The floors with their spaces. States live in this data: change them and the plan follows." },
        { name: "label", type: "string", default: "required", description: "The name for screen readers." },
        { name: "floor / defaultFloor / onFloorChange", type: "string / string / (id) => void", default: "- / the first", description: "The floor on show." },
        { name: "selected / defaultSelected / onSelect", type: "string | null / … / (space | null) => void", default: "- / null", description: "The space that is open. One on another floor brings its floor along." },
        { name: "onBook", type: "(space, floor) => void | Promise", description: "Shows Book on spaces that are free or free soon. The button waits for the promise and says when it failed. Set the new state in your data." },
        { name: "onRelease", type: "(space, floor) => void | Promise", description: "Shows Give back on spaces that are yours." },
        { name: "words", type: "Partial<FloorPlanWords>", description: "What the states, the buttons and the search are called: { free: \"To let\", book: \"Reserve\" }." },
        { name: "renderExtra", type: "(space, floor) => ReactNode", description: "More in the details: opening hours, a photo, a link." },
        { name: "className", type: "string", description: "Added to the outer element." }
      ]
    },
    {
      title: "PlanFloor",
      rows: [
        { name: "id, name, spaces", type: "string, string, PlanSpace[]", default: "required", description: "Ids of spaces are unique over all floors." },
        { name: "walls / bounds", type: "string / Rect", description: "The outer walls as an SVG path in the units of the plan; its box when the walls reach past the spaces." },
        { name: "marks", type: "PlanMark[]", description: "{ x, y, icon, label } for stairs, a lift, toilets and entrances." }
      ]
    },
    {
      title: "PlanSpace",
      rows: [
        { name: "x, y, w, h or points", type: "number or [x, y][]", default: "required", description: "A rectangle, or any other shape corner by corner. Use any unit, the same for the whole plan." },
        { name: "id, name, short, kind", type: "string", description: "short is written on the plan where the name does not fit." },
        { name: "state", type: "\"free\" | \"soon\" | \"taken\" | \"yours\" | \"closed\"", description: "Left out for a place nobody books: a kitchen, a shop." },
        { name: "note, seats, features, description, keywords", type: "string, number, string[], …", description: "The note goes on after the state: \"until 14:30\". Keywords are only for the search." }
      ]
    }
  ],
  handles: [
    "Names are written where they fit, on two lines if that helps, then the short name, then nothing. Zoom in and they come back.",
    "A desk that is too small to see is brought closer when it is opened from the list.",
    "Colour is never the only sign: taken has stripes, yours a check, and everything is said in the list.",
    "The search covers all floors and forgives accents. Enter opens the first hit.",
    "On a phone a finger scrolls past the whole plan. Once it is zoomed in, the finger moves it.",
    "It cannot be pushed out of sight, and it fits itself again when the window changes.",
    "What is open stays in the list when a filter no longer fits it, such as a desk booked under Free.",
    "Somebody was quicker: a rejected booking is said under the button and nothing is lost."
  ],
  states: [
    { state: "Space opened", moves: "A strong edge on the plan; the view glides to it if it was out of sight or tiny", timing: "280ms" },
    { state: "State changed", moves: "The fill changes to the new state", timing: "180ms" },
    { state: "Search or filter", moves: "Everything else steps back", timing: "180ms" },
    { state: "Another floor", moves: "The new plan fades in, whole", timing: "280ms" }
  ],
  worksWith: [
    { slug: "time-slots", title: "Time Slots", note: "Which hour of the room, once it is found." },
    { slug: "seat-map", title: "Seat Map", note: "Numbered seats in rows, with prices." },
    { slug: "store-locator", title: "Store Locator", note: "The step before: which building." }
  ],
  notes: [
    { title: "Keyboard", paragraphs: ["The plan is one tab stop. Arrow keys go to the space on that side, Home and End to the first and the last, Enter opens and closes, Escape closes. Plus and minus zoom, 0 shows the whole floor."] },
    { title: "Drawing your own", paragraphs: ["Measure the rooms in any unit and write down corner, width and height; most floors are nothing but rectangles. Draw spaces that lie inside another one after it. For anything with a corner cut off use points."] },
    { title: "Which one to use", paragraphs: ["Use the [Seat Map](/docs/seat-map) for a theatre, a train or a plane. To show off an office people cannot book, there is the [Office Walkthrough](/docs/office-walkthrough)."] }
  ],
  whenToUse: ["Where something is matters as much as whether it is free.", "People look for a place they know by name."],
  whenNotToUse: ["Five rooms nobody has to find: a list with times is quicker to read.", "Streets and towns: use the [Map View](/docs/map-view)."]
};

export default meta;
