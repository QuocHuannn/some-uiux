import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-restaurant",
  title: "Restaurant",
  description:
    "The website of one small restaurant that cooks on a single fire a night, so what you eat depends on when you sit down. The hero is the fire's temperature through the evening, a live bed of flame, embers and ash with a knob on the curve: move it and the menu below says which dishes are on, which are over and which need a later table. A real menu with prices, allergens, sold-out dishes and a diet filter, a reservation you can change or cancel, opening hours on the restaurant's own clock, a map, and a long table for groups. Ash by day, soot by night.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A restaurant, wine bar or bistro site", "A bakery, cafe or coffee shop whose offer changes through the day", "A supper club or chef's table with fixed start times", "Any small venue that takes bookings and needs its hours right"],
  examples: [
    { title: "Restaurant", controls: [], registry: ["template-restaurant"] },
    { title: "A bakery, fully booked today", controls: [], registry: ["template-restaurant"] },
  ],
  registry: ["template-restaurant"],
  props: [
    {
      rows: [
        { name: "restaurant", type: "Restaurant", default: "a made-up hearth restaurant in Porto", description: "Everything on the page: name, headline, time zone, locale, currency, the fire's readings and stages, opening hours and closures, start times, the menu with prices, allergens and hours per dish, the address, map and directions, and the long table." },
        { name: "getSeatings", type: "(day, party) => Promise<Seating[]>", default: "a made-up book", description: "Tables free at each start time of an ISO day, for a party. Runs again when the day or the party changes. A rejection shows a message with Try again. Keep the function stable (useCallback)." },
        { name: "onReserve", type: "(reservation, previous) => Promise<string>", description: "Books the table, or changes `previous` when a booking is edited, and returns the reference printed on the docket. Reject with an Error to keep the form filled in and show its message; the times are then asked for again." },
        { name: "restaurant.words", type: "Partial<RestaurantWords>", default: "RESTAURANT_WORDS", description: "Every label, sentence and message the page adds around your data. Set only the ones you want to say differently, or all of them for another language." },
        { name: "onCancel", type: "(reservation) => Promise<void>", description: "Cancels a booking after the confirmation." },
        { name: "defaultTime", type: "string", default: "nearest to 19:30", description: "The start time chosen first, \"HH:MM\"." },
        { name: "now", type: "Date", default: "the visitor's clock, after mount", description: "Freezes the clock, for tests and screenshots." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "restaurant-data.ts", description: "RESTAURANT, RESTAURANT_WORDS, their types and the demo book. Replace RESTAURANT with yours; restaurant-utils.ts holds the clock, curve and menu maths without React." },
      ],
    },
  ],
  handles: [
    "Runs the page on one start time: the knob on the fire, the stepper that stays over the menu, the button on a dish and the times in the form all move it.",
    "Works out what a table gets: a dish is on when its hours overlap the first hour after you sit down, and a dish that is not says why and offers the nearest start time with a free table that gets it.",
    "Filters by vegetarian or vegan and leaves out up to eight allergens, keeps the count honest, and has an answer when nothing fits.",
    "Takes a reservation with party size, a calendar that knows closed days and holidays, full, nearly full and past start times, a name and an international phone number, then prints a docket you can change or cancel.",
    "Says whether the door is open now on the restaurant's clock, not the visitor's: past midnight still counts as the evening before, and holidays close the day and are listed under the hours.",
    "Lays the long table for the number you type, works out the price and starts an email with it filled in.",
  ],
  states: [
    { state: "First render", moves: "Nothing is guessed: open or closed, the date and the times appear once the clock and the book are read", timing: "after mount" },
    { state: "Fire", moves: "Flames, coals and sparks move while the hearth is on screen", timing: "30 frames a second, paused off screen" },
    { state: "No WebGL2, or the GPU took it away", moves: "A still drawing of the same fire, coals and ash stands in; the live one comes back if the browser returns it", timing: "at once" },
    { state: "Start time", moves: "The knob and the lines through the menu slide to the new time; the coals under it glow", timing: "180ms" },
    { state: "Day fully booked", moves: "Start times are struck out and the form looks for the next free day", timing: "as the book answers" },
    { state: "Reduced motion", moves: "One still frame of the fire, and lines that jump", timing: "0ms" },
  ],
  worksWith: [
    { slug: "calendar", title: "Calendar", note: "Installed with it. The day, with closed days off." },
    { slug: "time-slots", title: "Time Slots", note: "Installed with it. Start times, full ones struck out." },
    { slug: "phone-input", title: "Phone Input", note: "Installed with it. The number to ring." },
    { slug: "confirm-popover", title: "Confirm Popover", note: "Installed with it. Giving the table back." },
    { slug: "chip-group", title: "Chip Group", note: "Installed with it. Allergens to leave out." },
    { slug: "weekly-hours", title: "Weekly Hours", note: "The editor for the same hours data, for the owner's side." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The knob is a slider that reads the time, the temperature, the stage and whether it is full; the arrow keys walk the start times. The bars beside each dish are decorative, since the words next to it say from when and until when.",
        "Diet and allergens are written out rather than coded into letters. After booking, changing or cancelling, focus moves to the heading of what replaced the form.",
      ],
    },
    {
      title: "Display font",
      paragraphs: ["Headings use a font the visitor already has: Optima on Apple, Candara on Windows, a light sans elsewhere. Set `--su-display` on the page or any parent to use your own: `<RestaurantTemplate className=\"[--su-display:var(--font-brand)]\" />`."],
    },
    {
      title: "Your own fire",
      paragraphs: ["`fire.readings` is a list of times and degrees, and `fire.stages` names the stretches. The second example is a bakery whose oven cools from dawn. If nothing in your kitchen changes with the hour, leave `from` and `until` off the dishes and every start time gets the whole menu. A service that runs past midnight keeps counting: `\"24:30\"` is half past midnight of the same evening, and the page writes it 00:30."],
    },
  ],
  whenToUse: ["One restaurant, bar or bakery that takes its own bookings and wants the menu to be the page.", "A kitchen whose menu changes through the service, by fire, market or shift."],
  whenNotToUse: ["Ordering food to the table or for delivery: start from [Point of Sale](/docs/template-point-of-sale) or [Storefront](/docs/template-storefront).", "A cooking app or meal planner: use [Cooking App Landing](/docs/template-kitchen-landing)."],
};

export default meta;
