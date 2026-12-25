import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-recipes",
  title: "Recipes",
  description:
    "A cook's recipe site that is a hob seen from above. Every dinner is its pan, drawn to scale and counted: two eggs a person are four eggs for two, and more people make the pan bigger until it is full and the work turns into batches. Say how long you have, how many you are and what is in the house, and the best answers stand on the rings. Cook one and the same hob becomes the timer board: the flame is the heat of the step, and the rim of each pan is the time it has left. Timers survive a reload, amounts read in metric or US measures, and several dinners make one shopping list.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["A cook or food writer who publishes their own recipes", "A cooking view that is read from across a kitchen", "A club, school or shop that shares dinners in amounts for any number of people", "Anything done in steps with several timers at once"],
  examples: [
    { title: "Recipes", controls: [], registry: ["template-recipes"] },
    { title: "One burner", controls: [], registry: ["template-recipes"] },
    { title: "Halfway through dinner", controls: [], registry: ["template-recipes"] },
  ],
  registry: ["template-recipes"],
  props: [
    {
      rows: [
        { name: "kitchen", type: "Kitchen", default: "a made-up cook in Glasgow", description: "The cook and the questions: `rings` on the hob, `shelf` for what is taken for granted, `offer` for what visitors can say they have, `times`, and the words around them." },
        { name: "recipes", type: "Recipe[]", default: "eight dinners", description: "Each with its `ingredients` for `serves` people, its `dishes` (pan, sizes you own, room each person needs, what is in it) and its `steps` with hands-on minutes, heat, timers and warnings." },
        { name: "getRecipes", type: "() => Promise<Recipe[]>", description: "Reads the recipes from elsewhere instead. A rejection shows a message with Try again; the list and the timers stay." },
        { name: "defaultRecipe", type: "string", description: "Opens on one dinner, as from a link." },
        { name: "defaultUnits / defaultHave / defaultBasket", type: "\"metric\" | \"us\" / string[] / Basket", default: "\"metric\" / [] / empty", description: "Where a new visitor starts. What they choose themselves is remembered and wins." },
        { name: "defaultCooking", type: "Cooking", description: "A dinner that is on the hob, with timers as the moments they end. Used when nothing is remembered." },
        { name: "storageKey", type: "string | null", default: "\"su:two-rings\"", description: "Where choices, list and timers are kept in localStorage. Null remembers nothing, and the page says so." },
        { name: "now", type: "Date", default: "the visitor's clock, after mount", description: "Freezes the clock, for tests and screenshots." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "recipes-data.ts", description: "KITCHEN, RECIPES and their types. recipes-utils.ts holds amounts, pans, minutes and the list without React; pan.tsx the food, the pans and the hob." },
      ],
    },
  ],
  handles: [
    "Scales what should scale. Salt, spice and the oil that coats a pan grow more slowly than the number of people, eggs stay whole, and halves are only offered where half can be used.",
    "Works out the pan: the smallest one you own that holds it, a bigger one for more people, batches for pieces that do not fit, and a plain no when it is too many.",
    "Adds up minutes from the steps, with pans that go on by themselves, so more batches take longer and more soup hardly does.",
    "Reads in metric or US measures: spoons and cups in quarters, thirds and halves, ounces and pounds, °F and inches. Temperatures round up.",
    "Finds dinners by time, people and what is in the house, says what is missing, and names the closest one when nothing fits.",
    "Runs several timers at once, each with one more minute or a stop. They are kept as the moment they end, so a reload, a closed tab or a sleeping phone does not make them late; one that ended meanwhile says how long ago. The bell also rings while you look at another recipe, and two open tabs keep the same timers and list.",
    "Is honest about the bell and the screen: it says when the browser will not make a sound yet, may turn the screen off, or will not remember the timers.",
    "Turns steps with large buttons or the arrow keys, says what to wait for, and can read a step aloud.",
    "Merges several dinners into one shopping list, adds up first and rounds up last, sells whole tins, and takes lines of your own.",
  ],
  states: [
    { state: "More people", moves: "The pan grows and the food is counted again", timing: "at once" },
    { state: "Another dinner", moves: "Its pan is set down on the ring", timing: "360ms" },
    { state: "Heat", moves: "The flame reaches further out from under the pan, and flickers", timing: "every 1.1 seconds" },
    { state: "Timer", moves: "The rim of the pan runs out", timing: "as long as it is set for" },
    { state: "Time is up", moves: "The rim turns red and blinks, two notes ring until you press OK", timing: "every second, two minutes of sound at most" },
    { state: "Reduced motion", moves: "Nothing flickers, drops or blinks; colour and words say the same", timing: "0ms" },
  ],
  worksWith: [
    { slug: "number-field", title: "Number Field", note: "Installed with it. How many people." },
    { slug: "chip-group", title: "Chip Group", note: "Installed with it. What is in the house." },
    { slug: "confirm-popover", title: "Confirm Popover", note: "Installed with it. Stopping a dinner, emptying the list." },
    { slug: "reading-comfort", title: "Reading Comfort", note: "Larger text and more space for the stories around the recipes." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The drawings are decorative. The pan, its size and what is counted in it stand in a sentence, the heat of each ring is written under it, and every timer is a row with its own buttons.",
        "A timer that ends is announced once. Turning a step moves focus to its text, and a control that disappears hands focus to what took its place.",
      ],
    },
    {
      title: "Food safety",
      paragraphs: [
        "The warnings in the Glasgow kitchen follow Food Standards Scotland: 75°C in the middle of poultry and mince, no pink and clear juices, rice cooled within an hour and eaten within a day, other leftovers within two. Mussels that stay shut are thrown away, as the UK's Food Standards Agency says. The camping example follows US advice: ground beef to 160°F (71°C), eggs until white and yolk are firm, nothing chilled left out for more than two hours, stoves only outdoors. Check the advice where your readers live, and keep each warning in the step it belongs to.",
      ],
    },
    {
      title: "Your own recipes",
      paragraphs: [
        "Give each dish the room one person needs (`need`, in ml for a pot or cm² for a frying pan) and the pan sizes you own; the page does the rest. Mark what seasons or coats as `grow: \"slow\"`. If a food is missing from the drawings, add a case to `Piece` in pan.tsx.",
        "Headings use Arial Rounded where the system has it; set `--su-display` for a font of your own.",
      ],
    },
  ],
  whenToUse: ["Recipes people cook from, not only read.", "Dishes where the number of people changes the pan and the time."],
  whenNotToUse: ["Selling meals or tables: start from [Restaurant](/docs/template-restaurant).", "Presenting a cooking app: use [Kitchen landing](/docs/template-kitchen-landing)."],
};

export default meta;
