import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-property-listings",
  title: "Property Listings",
  description:
    "The website of a local estate agency where the street answers your filters. Every home is drawn as the front of its building, all at one scale, and the shutters open on the ones that fit while you are still choosing; a flat opens only its own floor. The button says how many before you press it, and an empty search offers the single changes that bring homes back. Below, a list and a drawn map follow each other; saved homes stand side by side; each home has its own address with a floor plan, a monthly bill that follows the thermostat, the things to know before you travel, and viewings on real times.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A local estate or letting agency", "A list of homes, rooms, boats or holiday houses in one region", "Any catalogue where people narrow many places down to two or three", "Booking visits to places"],
  examples: [
    { title: "Property Listings", controls: [], registry: ["template-property-listings"] },
    { title: "A valley agency that only sells, with an empty search", controls: [], registry: ["template-property-listings"] },
  ],
  registry: ["template-property-listings"],
  props: [
    {
      rows: [
        { name: "agency", type: "Agency", default: "a made-up agency on a lake", description: "Everything on the page: name, headline, locale, currency, time zone, office, the agent, what a viewing is like (length, lines, note), villages, needs people filter by, the map as paths, the homes and the loan terms." },
        { name: "defaultWish", type: "Wish", default: "homes to rent, no limits", description: "What the filters say on a first visit: { deal, range, beds, places, needs }." },
        { name: "defaultSaved", type: "string[]", default: "none", description: "Home ids saved on a first visit." },
        { name: "getViewings", type: "(homeId) => Promise<ViewingDay[]>", default: "a made-up diary", description: "The diary for one home: ISO days with their time slots. Times that have passed are closed for you. A rejection shows a message with Try again. Asked once per home, and again after a refusal, a move or a cancellation." },
        { name: "onRequest", type: "(request, previous) => Promise<string>", description: "Books a viewing, or moves `previous`, and returns its reference. Reject with an Error to keep the form filled in and show its message; the diary is then read again." },
        { name: "onCancel / onWait", type: "(viewing, home) / (home, email) => Promise<void>", description: "Cancels a viewing after the confirmation. Puts an address on the list of a home under offer." },
        { name: "storageKey", type: "string | null", default: "from the agency's name", description: "localStorage key for saved homes, viewings and waiting lists. Null keeps them in memory." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "property-listings-data.ts", description: "LAKE, its types, and plan(), which stretches or mirrors one of seven drawn floor plans. property-listings-utils.ts holds the matching, the bill and the diary without React." },
      ],
    },
  ],
  handles: [
    "Keeps two wishes: the draft moves the shutters and every count at once, the applied one fills the list and the map when Show 7 homes is pressed.",
    "Counts each choice before it is made: needs and bedrooms carry the number they would leave, a village the homes it holds with everything else you asked for.",
    "Explains an empty search with single changes that work, such as Go up to €1,308 a month: 2 homes, and applies them in one press.",
    "Zooms and pans a map drawn from paths, with no tiles or keys; the list keeps to the part of the map in view and says so. Homes next door to each other step aside so every sign can be pressed.",
    "Puts up to three saved homes on one pavement at the same scale, marks the cheapest, largest and nearest, and quiets the rows where nothing differs.",
    "Works out a month from rent or loan, charges, heating, water and tax, and follows the people, the thermostat and the cash paid.",
    "Books a viewing from the diary, survives a time that was just taken, and then moves it, cancels it or hands over a calendar file. A viewing that is over says so. A home under offer takes an address instead, and remembers it.",
    "Opens old links: a home that is gone, or an address that was cut off, shows the list with a line that says why.",
  ],
  states: [
    { state: "A filter changes", moves: "Shutters swing open or shut, and the paint of what does not fit fades", timing: "420ms" },
    { state: "Point at a home in the list", moves: "Its marker on the map shows the price, and the other way round", timing: "at once" },
    { state: "Zoom the map", moves: "The drawing scales while markers and names keep their size", timing: "300ms" },
    { state: "Diary", moves: "Placeholders in the shape of the days and times until it answers", timing: "as it answers" },
    { state: "Reduced motion", moves: "Shutters, map and scroll jump to their end", timing: "0ms" },
  ],
  worksWith: [
    { slug: "range-histogram-slider", title: "Range Histogram Slider", note: "Installed with it. The price, over the homes it leaves." },
    { slug: "chip-group", title: "Chip Group", note: "Installed with it. Villages and needs, with counts." },
    { slug: "time-slots", title: "Time Slots", note: "Installed with it. Viewing times, taken ones struck out." },
    { slug: "confirm-popover", title: "Confirm Popover", note: "Installed with it. Giving a viewing back." },
    { slug: "map-view", title: "Map View", note: "A live street map, when you have a tile provider." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The street and the map are one tab stop each: the arrow keys walk along the fronts, and to the nearest home on the map. A front's name says the address, the size, the price and whether its shutters are closed, so nothing depends on colour or drawing.",
        "Showing results moves focus to their heading; opening a home moves it to its title, and Back returns it to the row you left, where you left it. The floor plan's rooms are a list with sizes beside the drawing.",
      ],
    },
    {
      title: "Draw your own street",
      paragraphs: ["A front is a few numbers: width, storeys, bays, roof, ground floor, paint, shutters, and which storeys belong to the home. The map is a handful of SVG paths and a position per home. `ground` is what the lower street stands on; the second example swaps the lake for a meadow."],
    },
  ],
  whenToUse: ["Ten to a few hundred homes in one region, from an agency that knows each of them.", "People need to narrow, compare and then book a visit on the same site."],
  whenNotToUse: ["A national portal with tens of thousands of listings: you need server search and a tile map such as [Map View](/docs/map-view).", "One house to rent by the week: use [Floor Plan Landing](/docs/template-floorplan-landing)."],
};

export default meta;
