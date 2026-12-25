/** @registry part-of="template-recipes" */
/* Two Rings: the made-up cook, her shelf and her eight dinners. Every amount is for `serves` people; recipes-utils.ts does the rest. */

export type Aisle = "Greengrocer" | "Butcher and fish" | "Fridge" | "Shelves" | "Freezer";

export interface Ingredient {
  id: string;
  /** One of it: "leek", "tin of white beans". */
  name: string;
  /** More than one. Default `name`. */
  many?: string;
  /** What a step calls it. Default the name. */
  short?: string;
  /** For `serves` people. */
  amount: number;
  /** "piece" is counted, and named by `name`. */
  unit: "g" | "ml" | "tsp" | "tbsp" | "piece";
  /** Half of it can be used. */
  half?: boolean;
  /** How it grows with more people. "slow" for what seasons or coats a pan. Default in step with them. */
  grow?: "slow" | "fixed";
  /** Grams in a US cup, for what is measured that way. Without it US amounts are ounces. */
  cup?: number;
  aisle: Aisle;
  /** How a shop sells it, when that is not the amount you use: a tin of 400 ml. */
  pack?: { holds: number; one: string; many: string };
  /** Written behind the name: "sliced". */
  how?: string;
  /** The dish works without it. */
  optional?: boolean;
}

export type Food = "egg" | "bean" | "leek" | "thigh" | "mussel" | "fritter" | "noodle" | "meatball" | "pea" | "potato" | "pepper" | "herb" | "onion" | "greens" | "lemon" | "chilli" | "rice" | "lentil" | "spinach" | "tomato" | "cheese" | "patty";

export interface Layer {
  food: Food;
  /** Pieces for each person. */
  per?: number;
  /** Pieces for every 100 cm² of food, for what nobody counts. */
  dense?: number;
  /** Across, in cm. */
  size: number;
  /** Keep to the middle (0.5) or use the whole pan (1). Default 1. */
  spread?: number;
  /** The step (from 1) it goes in at, for the cooking view. Default when the dish does. */
  from?: number;
  /** A step at which it is out of the pan for a while. */
  out?: number;
}

export interface Dish {
  /** The ring it stands on. */
  place: string;
  vessel: "frying" | "pot";
  /** Outside of a pot. */
  enamel?: "red" | "blue" | "white" | "yellow";
  /** What you look down on. */
  surface: string;
  /** The step (from 1) that makes it look like that. Default the first one. */
  from?: number;
  layers: Layer[];
  /** Per person: ml in a pot, cm² in a frying pan. */
  need: number;
  /** The pans the cook owns, across in cm. */
  sizes: number[];
  /** Things fried one beside the other, which can be done in batches. */
  piece?: { per: number; area: number; one: string; many: string };
}

export interface Step {
  /** `{leeks}` is the amount and the name, `a {pan}` the pan it needs, `{75C}` a temperature. */
  text: string;
  /** Minutes your hands are busy. */
  minutes: number;
  /** More of them for each person beyond `serves`. */
  each?: number;
  place?: string;
  /** The flame from here on: 0 off, 1 low, 2 medium, 3 high. Left out, it stays. */
  heat?: 0 | 1 | 2 | 3;
  /** Every other ring goes off with this step too. */
  allOff?: boolean;
  timer?: { id: string; label: string; minutes: number; /** The ring it is about, when that is not the step's own. */ place?: string };
  /** The timer that has to have rung first. */
  after?: string;
  /** Done once for every batch. */
  batch?: boolean;
  /** How to tell that it is done. */
  look?: string;
  /** Something to be careful about. Take these from a food safety authority. */
  safe?: string;
}

export interface Recipe {
  id: string;
  name: string;
  line: string;
  serves: number;
  /** The most people it can be cooked for. */
  most: number;
  dishes: Dish[];
  ingredients: Ingredient[];
  steps: Step[];
  /** What to do with what is left. */
  later?: string;
}

export interface Kitchen {
  name: string;
  headline: string;
  lead: string;
  rings: { id: string; name: string }[];
  /** Taken for granted: never counted as missing. */
  shelf: string[];
  shelfText: string;
  /** The heading over what they have. */
  haveTitle: string;
  /** What visitors can say they have. */
  offer: { id: string; label: string }[];
  /** Minutes offered as answers. */
  times: number[];
  people: number;
  about: { title: string; text: string[] };
  contact: { label: string; email: string };
}

export const KITCHEN: Kitchen = {
  name: "Two Rings",
  headline: "Dinner on two rings. No oven.",
  lead: "I’m Marta Quayle. I’ve rented the same kitchen in Glasgow for nine years, and it has two gas rings. These are the eight dinners I keep making, drawn in the pans I make them in.",
  rings: [
    { id: "left", name: "Left ring" },
    { id: "right", name: "Right ring" },
  ],
  shelf: ["oil", "butter", "salt", "pepper", "garlic", "stock", "flour", "paprika", "cumin", "turmeric", "soy", "mustard", "breadcrumbs"],
  shelfText: "I take it you have oil, butter, salt, pepper, garlic, stock cubes, flour, breadcrumbs, mustard, soy sauce, paprika, cumin and turmeric.",
  haveTitle: "What’s in the house?",
  offer: [
    { id: "eggs", label: "Eggs" },
    { id: "onion", label: "Onions" },
    { id: "tomatoes", label: "Tinned tomatoes" },
    { id: "beans", label: "Tinned beans" },
    { id: "rice", label: "Rice" },
    { id: "noodles", label: "Noodles" },
    { id: "peas", label: "Frozen peas" },
    { id: "potatoes", label: "Potatoes" },
    { id: "lentils", label: "Red lentils" },
    { id: "coconut", label: "Coconut milk" },
    { id: "leeks", label: "Leeks" },
    { id: "courgettes", label: "Courgettes" },
    { id: "greens", label: "Spring greens" },
    { id: "spinach", label: "Spinach" },
    { id: "pepper-red", label: "Red pepper" },
    { id: "lemon", label: "Lemon" },
    { id: "feta", label: "Feta" },
    { id: "chicken", label: "Chicken thighs" },
    { id: "mince", label: "Beef mince" },
    { id: "mussels", label: "Mussels" },
  ],
  times: [20, 30, 45],
  people: 2,
  about: {
    title: "The kitchen",
    text: [
      "Ninety centimetres of worktop, a fridge that hums in B flat, and a hob from a caravan. I own two frying pans, four pots with lids and a thermometer. That is everything you need for all of this.",
      "I write a dinner down once I’ve made it ten times. Amounts are what I use, times are by the clock on the wall, and if your onions take longer than mine, believe your onions.",
    ],
  },
  contact: { label: "Tell me what went wrong", email: "marta@tworings.example" },
};

const OIL: Ingredient = { id: "oil", name: "olive oil", amount: 2, unit: "tbsp", grow: "slow", aisle: "Shelves" };
const SALT: Ingredient = { id: "salt", name: "salt", amount: 0.5, unit: "tsp", grow: "slow", aisle: "Shelves" };
const onion = (amount = 1, how = "sliced"): Ingredient => ({ id: "onion", name: "onion", many: "onions", amount, unit: "piece", half: true, aisle: "Greengrocer", how });
const garlic = (amount: number): Ingredient => ({ id: "garlic", name: "clove of garlic", many: "cloves of garlic", amount, unit: "piece", grow: "slow", aisle: "Greengrocer", how: "sliced" });
const lemon = (amount: number): Ingredient => ({ id: "lemon", name: "lemon", many: "lemons", amount, unit: "piece", half: true, aisle: "Greengrocer" });
const stock = (amount: number): Ingredient => ({ id: "stock", name: "stock, from a cube", short: "stock", amount, unit: "ml", aisle: "Shelves" });

const POTS = [16, 20, 24, 28];
const PANS = [20, 24, 28];
const RICE_SAFE = "Rice left on the side can make you ill, even reheated. Cool it within an hour, keep it in the fridge, and eat it within a day.";

export const RECIPES: Recipe[] = [
  {
    id: "eggs-in-tomato",
    name: "Eggs in tomato",
    line: "One pan, a lid, and bread to finish it with.",
    serves: 2,
    most: 4,
    dishes: [{ place: "left", vessel: "frying", surface: "#c93a1d", from: 3, layers: [{ food: "tomato", dense: 5, size: 3.4 }, { food: "pepper", per: 7, size: 5, from: 2 }, { food: "egg", per: 2, size: 7, spread: 0.92, from: 4 }, { food: "herb", dense: 5, size: 1.5, from: 5 }], need: 98, sizes: PANS }],
    ingredients: [
      OIL,
      onion(),
      { id: "pepper-red", name: "red pepper", many: "red peppers", amount: 1, unit: "piece", half: true, aisle: "Greengrocer", how: "in strips" },
      garlic(2),
      { id: "paprika", name: "paprika", amount: 1, unit: "tsp", grow: "slow", aisle: "Shelves" },
      { id: "tomatoes", name: "tin of tomatoes", many: "tins of tomatoes", amount: 1, unit: "piece", half: true, aisle: "Shelves", how: "400 g each" },
      SALT,
      { id: "eggs", name: "egg", many: "eggs", amount: 4, unit: "piece", aisle: "Fridge" },
      { id: "parsley", name: "parsley", amount: 10, unit: "g", aisle: "Greengrocer", how: "a small handful", optional: true },
    ],
    steps: [
      { text: "Slice {onion}, {pepper-red} and {garlic}.", minutes: 5, each: 1 },
      { text: "Warm {oil} in a {pan}. Add the onion and pepper with {salt}. Stir now and then.", minutes: 1, place: "left", heat: 2, timer: { id: "soften", label: "Onion and pepper", minutes: 8 }, look: "Soft and slumped, with a few brown edges." },
      { text: "Add the garlic and {paprika}, stir for one minute, then add {tomatoes}. Rinse the tin with a splash of water and add that too.", minutes: 2, place: "left", after: "soften", heat: 2, timer: { id: "sauce", label: "Tomato", minutes: 6 }, look: "A spoon leaves a track that closes slowly." },
      { text: "Make a dent for each egg and crack in {eggs}. Put the lid on.", minutes: 1, each: 0.25, place: "left", after: "sauce", heat: 1, timer: { id: "eggs", label: "Eggs", minutes: 5 }, look: "Whites firm all the way to the yolk.", safe: "Cooking for somebody who is pregnant, very young, old or unwell? Leave the lid on until the yolks are hard too." },
      { text: "Turn the ring off, scatter the parsley and carry the pan to the table.", minutes: 1, place: "left", after: "eggs", heat: 0 },
    ],
  },
  {
    id: "leeks-and-beans",
    name: "Leeks and white beans",
    line: "Leeks cooked slowly, beans warmed fast, lemon at the end.",
    serves: 2,
    most: 8,
    dishes: [{ place: "left", vessel: "pot", enamel: "red", surface: "#dfe3b4", from: 3, layers: [{ food: "bean", per: 26, size: 1.9 }, { food: "leek", per: 11, size: 2.7, from: 2 }, { food: "cheese", dense: 7, size: 1.4, from: 4 }], need: 450, sizes: POTS }],
    ingredients: [
      { id: "leeks", name: "leek", many: "leeks", amount: 2, unit: "piece", half: true, aisle: "Greengrocer", how: "in coins, washed" },
      { id: "butter", name: "butter", amount: 30, unit: "g", cup: 227, grow: "slow", aisle: "Fridge" },
      garlic(2),
      { id: "beans", name: "tin of white beans", many: "tins of white beans", amount: 1, unit: "piece", half: true, aisle: "Shelves", how: "400 g each, drained" },
      stock(200),
      lemon(0.5),
      { id: "hard-cheese", name: "hard cheese", amount: 40, unit: "g", aisle: "Fridge", how: "grated", optional: true },
      { id: "pepper", name: "black pepper", amount: 0.5, unit: "tsp", grow: "slow", aisle: "Shelves" },
    ],
    steps: [
      { text: "Cut {leeks} into coins and wash them in a bowl of water. The grit sinks; lift the leeks out, don’t tip.", minutes: 4, each: 0.75 },
      { text: "Melt {butter} in a {pan}. Add the leeks and {garlic}, stir, and put the lid on.", minutes: 2, place: "left", heat: 1, timer: { id: "leeks", label: "Leeks", minutes: 9 }, look: "You can cut one with the spoon." },
      { text: "Drain {beans}, tip them in and add {stock}. Turn it up until it bubbles.", minutes: 1, place: "left", after: "leeks", heat: 2, timer: { id: "beans", label: "Beans", minutes: 3 } },
      { text: "Squeeze in {lemon}. Add {hard-cheese} and {pepper}, and stir until the cheese is gone.", minutes: 1, place: "left", after: "beans", heat: 0 },
    ],
    later: "Better the next day. It keeps two days in the fridge.",
  },
  {
    id: "peanut-noodles",
    name: "Peanut noodles and greens",
    line: "Both rings at once, and still done before the news ends.",
    serves: 2,
    most: 8,
    dishes: [
      { place: "left", vessel: "pot", enamel: "yellow", surface: "#d99a4e", from: 5, layers: [{ food: "noodle", dense: 9, size: 9, from: 4 }, { food: "onion", dense: 5, size: 1.5 }, { food: "chilli", per: 5, size: 1.4 }], need: 800, sizes: POTS },
      { place: "right", vessel: "frying", surface: "#2c2a26", layers: [{ food: "greens", per: 9, size: 6.4 }], need: 48, sizes: PANS },
    ],
    ingredients: [
      { id: "noodles", name: "wheat noodles", short: "noodles", amount: 160, unit: "g", aisle: "Shelves" },
      { id: "greens", name: "spring greens", short: "greens", amount: 200, unit: "g", aisle: "Greengrocer", how: "in ribbons" },
      { id: "peanut", name: "peanut butter", amount: 3, unit: "tbsp", aisle: "Shelves" },
      { id: "soy", name: "soy sauce", amount: 2, unit: "tbsp", aisle: "Shelves" },
      { id: "lime", name: "lime", many: "limes", amount: 1, unit: "piece", half: true, aisle: "Greengrocer" },
      { id: "chilli", name: "red chilli", many: "red chillies", amount: 1, unit: "piece", half: true, grow: "slow", aisle: "Greengrocer", how: "in rings", optional: true },
      { id: "oil", name: "oil", amount: 1, unit: "tbsp", grow: "slow", aisle: "Shelves" },
    ],
    steps: [
      { text: "Put a {pan} of water on to boil, lid on.", minutes: 1, place: "left", heat: 3, timer: { id: "water", label: "Water", minutes: 6 } },
      { text: "Cut {greens} into ribbons. Stir {peanut}, {soy} and the juice of {lime} together with a splash of hot water, until it runs off the spoon.", minutes: 4, each: 0.5 },
      { text: "Heat {oil} in a {pan}. Add the greens and keep them moving.", minutes: 3, each: 0.5, place: "right", heat: 3, look: "Bright green, with a few scorched edges." },
      { text: "Turn the greens off. Put {noodles} in the boiling water.", minutes: 1, place: "right", heat: 0, after: "water", timer: { id: "noodles", label: "Noodles", minutes: 4, place: "left" } },
      { text: "Turn the left ring off. Drain the noodles, but keep a cup of the water. Mix everything in the pot, with enough of the water to make it shine, and put the chilli on top.", minutes: 2, place: "left", heat: 0, after: "noodles", safe: "Peanuts and wheat. Ask before you serve it to somebody new." },
    ],
  },
  {
    id: "mussels-in-cider",
    name: "Mussels in cider",
    line: "Most of the work is washing them. The pot does the rest in five minutes.",
    serves: 2,
    most: 5,
    dishes: [{ place: "left", vessel: "pot", enamel: "blue", surface: "#ead9a6", from: 3, layers: [{ food: "onion", dense: 8, size: 2.2, from: 2 }, { food: "mussel", per: 14, size: 5.4 }, { food: "herb", dense: 4, size: 1.6, from: 4 }], need: 1300, sizes: POTS }],
    ingredients: [
      { id: "mussels", name: "live mussels", short: "mussels", amount: 1000, unit: "g", aisle: "Butcher and fish" },
      { id: "shallots", name: "shallot", many: "shallots", amount: 2, unit: "piece", aisle: "Greengrocer", how: "chopped" },
      { id: "butter", name: "butter", amount: 30, unit: "g", cup: 227, grow: "slow", aisle: "Fridge" },
      { id: "cider", name: "dry cider", short: "cider", amount: 200, unit: "ml", aisle: "Shelves" },
      { id: "cream", name: "cream", amount: 50, unit: "ml", aisle: "Fridge" },
      { id: "parsley", name: "parsley", amount: 10, unit: "g", aisle: "Greengrocer", how: "a small handful", optional: true },
      { id: "bread", name: "loaf of bread", many: "loaves of bread", amount: 0.5, unit: "piece", half: true, aisle: "Shelves", how: "for the sauce" },
    ],
    steps: [
      { text: "Rinse {mussels} in cold water and pull off the beards.", minutes: 6, each: 1.5, safe: "Throw away any with a broken shell, and any open one that stays open when you tap it." },
      { text: "Chop {shallots}. Melt {butter} in a {pan} and soften them in it.", minutes: 4, place: "left", heat: 2 },
      { text: "Turn it right up. Pour in {cider}, and when it boils add the mussels. Lid on. Shake the pot twice.", minutes: 2, place: "left", heat: 3, timer: { id: "mussels", label: "Mussels", minutes: 5 }, look: "Every shell wide open and the flesh firm.", safe: "Throw away any that are still shut. Don’t force them." },
      { text: "Turn the ring off. Stir in {cream} and the parsley. Eat with {bread} and a bowl for the shells.", minutes: 1, place: "left", heat: 0, after: "mussels" },
    ],
    later: "Not one to keep. Cook what you’ll eat tonight.",
  },
  {
    id: "courgette-fritters",
    name: "Courgette fritters",
    line: "Three each. More people means more batches, so keep the first ones warm.",
    serves: 2,
    most: 6,
    dishes: [{ place: "right", vessel: "frying", surface: "#2f2b25", layers: [{ food: "fritter", per: 3, size: 8 }], need: 225, sizes: PANS, piece: { per: 3, area: 75, one: "fritter", many: "fritters" } }],
    ingredients: [
      { id: "courgettes", name: "courgette", many: "courgettes", amount: 2, unit: "piece", aisle: "Greengrocer", how: "grated" },
      { id: "salt", name: "salt", amount: 1, unit: "tsp", aisle: "Shelves", how: "most of it leaves with the water" },
      { id: "feta", name: "feta", amount: 100, unit: "g", aisle: "Fridge", how: "crumbled" },
      { id: "eggs", name: "egg", many: "eggs", amount: 1, unit: "piece", aisle: "Fridge" },
      { id: "flour", name: "plain flour", short: "flour", amount: 60, unit: "g", cup: 125, aisle: "Shelves" },
      { id: "mint", name: "mint", amount: 10, unit: "g", aisle: "Greengrocer", how: "torn", optional: true },
      { id: "oil", name: "oil", amount: 3, unit: "tbsp", aisle: "Shelves" },
      { id: "yoghurt", name: "yoghurt", amount: 150, unit: "g", aisle: "Fridge", how: "to eat them with" },
    ],
    steps: [
      { text: "Grate {courgettes} into a sieve and mix in {salt}.", minutes: 4, each: 1, timer: { id: "drain", label: "Courgettes draining", minutes: 8 } },
      { text: "Crumble {feta} into a bowl. Add {eggs}, {flour} and the mint, and stir.", minutes: 3 },
      { text: "Squeeze the courgettes hard, a handful at a time, over the sink. Then stir them in.", minutes: 3, each: 0.5, after: "drain", look: "You’ll be surprised how much water that was." },
      { text: "Heat some of {oil} in a {pan}. Drop in heaped spoons of the mixture and flatten them. Turn them once, halfway.", minutes: 1, place: "right", heat: 2, batch: true, timer: { id: "fry", label: "Fritters", minutes: 7 }, look: "Deep brown on both sides, and dry in the middle.", safe: "There’s raw egg in the mixture, so no tasting it, and break one open to check it has set." },
      { text: "Ring off. Eat them hot, with {yoghurt}.", minutes: 1, place: "right", heat: 0 },
    ],
  },
  {
    id: "lentils-and-rice",
    name: "Red lentils, and rice next door",
    line: "Two pots that look after themselves while you do something else.",
    serves: 2,
    most: 8,
    dishes: [
      { place: "left", vessel: "pot", enamel: "white", surface: "#e09a2b", from: 5, layers: [{ food: "lentil", dense: 60, size: 0.6 }, { food: "spinach", per: 6, size: 3.6, from: 7 }, { food: "onion", dense: 5, size: 2.4, from: 2 }], need: 480, sizes: POTS },
      { place: "right", vessel: "pot", enamel: "red", surface: "#efeadd", layers: [{ food: "rice", dense: 80, size: 1 }], need: 350, sizes: POTS },
    ],
    ingredients: [
      { id: "oil", name: "oil", amount: 2, unit: "tbsp", grow: "slow", aisle: "Shelves" },
      onion(),
      garlic(3),
      { id: "ginger", name: "fresh ginger", short: "ginger", amount: 20, unit: "g", grow: "slow", aisle: "Greengrocer", how: "a thumb, grated" },
      { id: "cumin", name: "ground cumin", short: "cumin", amount: 1, unit: "tsp", grow: "slow", aisle: "Shelves" },
      { id: "turmeric", name: "turmeric", amount: 1, unit: "tsp", grow: "slow", aisle: "Shelves" },
      { id: "lentils", name: "red lentils", short: "lentils", amount: 160, unit: "g", cup: 190, aisle: "Shelves", how: "rinsed" },
      { id: "coconut", name: "coconut milk", amount: 200, unit: "ml", aisle: "Shelves", pack: { holds: 400, one: "tin of coconut milk", many: "tins of coconut milk" } },
      stock(400),
      { id: "rice", name: "white rice", short: "rice", amount: 150, unit: "g", cup: 185, aisle: "Shelves", how: "rinsed" },
      { id: "spinach", name: "spinach", amount: 100, unit: "g", aisle: "Greengrocer" },
      { id: "salt", name: "salt", amount: 1, unit: "tsp", grow: "slow", aisle: "Shelves" },
    ],
    steps: [
      { text: "Slice {onion} and {garlic}, and grate {ginger}.", minutes: 5, each: 0.75 },
      { text: "Heat {oil} in a {pan}, add the onion and leave it alone for a bit.", minutes: 1, place: "left", heat: 2, timer: { id: "onion", label: "Onion", minutes: 6 }, look: "Gold, not brown." },
      { text: "Rinse {rice} until the water is nearly clear. Put it in a {pan} with half as much water again as there is rice, by cup, and half of {salt}. Bring it to the boil.", minutes: 4, place: "right", heat: 3 },
      { text: "Lid on the rice, lowest flame. Don’t look at it.", minutes: 1, place: "right", heat: 1, timer: { id: "rice", label: "Rice", minutes: 12 } },
      { text: "Add the garlic, ginger, {cumin} and {turmeric} to the onion and stir for one minute. Then {lentils}, {coconut} and {stock}.", minutes: 2, place: "left", after: "onion", heat: 2, timer: { id: "lentils", label: "Lentils", minutes: 14 }, look: "The lentils have fallen apart." },
      { text: "Turn the rice off and leave the lid on.", minutes: 0.5, place: "right", after: "rice", heat: 0, timer: { id: "rest", label: "Rice resting", minutes: 5 }, safe: RICE_SAFE },
      { text: "Stir {spinach} and the other half of the salt into the lentils. It disappears in a minute.", minutes: 1.5, place: "left", after: "lentils", heat: 0 },
      { text: "Fluff the rice with a fork, and that’s dinner.", minutes: 1, after: "rest" },
    ],
    later: "The lentils keep two days in the fridge. The rice only one.",
  },
  {
    id: "meatballs-and-peas",
    name: "Meatballs, peas and gravy",
    line: "Five each. Potatoes on the other ring, because my father would ask.",
    serves: 2,
    most: 6,
    dishes: [
      { place: "left", vessel: "frying", surface: "#7a4a24", from: 4, layers: [{ food: "pea", per: 22, size: 0.95, from: 5 }, { food: "meatball", per: 5, size: 3.6, from: 3 }, { food: "herb", dense: 2, size: 1.4, from: 6 }], need: 90, sizes: PANS, piece: { per: 5, area: 18, one: "meatball", many: "meatballs" } },
      { place: "right", vessel: "pot", enamel: "blue", surface: "#d9dccb", layers: [{ food: "potato", per: 6, size: 4 }], need: 500, sizes: POTS },
    ],
    ingredients: [
      { id: "potatoes", name: "small potatoes", short: "potatoes", amount: 400, unit: "g", aisle: "Greengrocer" },
      { id: "mince", name: "beef mince", short: "mince", amount: 300, unit: "g", aisle: "Butcher and fish" },
      onion(0.5, "grated"),
      { id: "breadcrumbs", name: "breadcrumbs", amount: 40, unit: "g", cup: 110, aisle: "Shelves" },
      { id: "mustard", name: "mustard", amount: 2, unit: "tsp", aisle: "Shelves" },
      { id: "salt", name: "salt", amount: 0.5, unit: "tsp", aisle: "Shelves" },
      OIL,
      { id: "flour", name: "plain flour", short: "flour", amount: 1, unit: "tbsp", aisle: "Shelves" },
      stock(300),
      { id: "peas", name: "frozen peas", short: "peas", amount: 150, unit: "g", cup: 135, aisle: "Freezer" },
    ],
    steps: [
      { text: "Put {potatoes} in a {pan}, cover them with cold water and bring it to the boil.", minutes: 2, place: "right", heat: 3, timer: { id: "potatoes", label: "Potatoes", minutes: 25 }, look: "A knife goes in and slides out." },
      { text: "Mix {mince}, {onion}, {breadcrumbs}, {mustard} and {salt} with your hands. Roll {pieces} balls the size of a walnut.", minutes: 8, each: 2, safe: "Wash your hands, the bowl and the board with hot soapy water before you touch anything else." },
      { text: "Heat {oil} in a {pan} and brown the meatballs, turning them.", minutes: 1, place: "left", heat: 2, batch: true, timer: { id: "brown", label: "Browning", minutes: 7 }, look: "Brown on most sides. They finish in the gravy." },
      { text: "Stir in {flour}, then pour in {stock} slowly, scraping the pan. All the meatballs go back in.", minutes: 2, place: "left", heat: 1, timer: { id: "gravy", label: "Gravy", minutes: 8 }, safe: "Cut the biggest one in half: no pink, and the juice runs clear. On a thermometer, {75C} in the middle." },
      { text: "Add {peas} to the gravy and turn it up for two minutes.", minutes: 2, place: "left", heat: 2, after: "gravy" },
      { text: "Both rings off. Drain the potatoes and carry it all to the table.", minutes: 2, place: "right", heat: 0, allOff: true, after: "potatoes" },
    ],
    later: "Two days in the fridge. Heat them until they steam right through.",
  },
  {
    id: "chicken-and-rice",
    name: "Chicken and rice in one pot",
    line: "The rice drinks what the chicken lets go.",
    serves: 2,
    most: 8,
    dishes: [{ place: "right", vessel: "pot", enamel: "yellow", surface: "#ecd9a0", from: 4, layers: [{ food: "rice", dense: 70, size: 1 }, { food: "pea", per: 14, size: 0.95, from: 5 }, { food: "thigh", per: 2, size: 8.4, spread: 0.86, from: 2, out: 3 }, { food: "lemon", per: 1, size: 4, from: 7 }, { food: "herb", dense: 3, size: 1.5, from: 7 }], need: 650, sizes: POTS }],
    ingredients: [
      { id: "chicken", name: "chicken thigh, boned", many: "chicken thighs, boned", short: "chicken thighs", amount: 4, unit: "piece", aisle: "Butcher and fish" },
      SALT,
      OIL,
      onion(),
      garlic(3),
      { id: "paprika", name: "paprika", amount: 1, unit: "tsp", grow: "slow", aisle: "Shelves" },
      { id: "rice", name: "white rice", short: "rice", amount: 160, unit: "g", cup: 185, aisle: "Shelves" },
      stock(400),
      { id: "peas", name: "frozen peas", short: "peas", amount: 100, unit: "g", cup: 135, aisle: "Freezer" },
      lemon(0.5),
    ],
    steps: [
      { text: "Pat {chicken} dry and rub in {salt} and {paprika}. Slice {onion} and {garlic} on another board.", minutes: 6, each: 1, safe: "Don’t wash the chicken: it spreads what’s on it around the sink. Wash your hands, the knife and the board." },
      { text: "Heat {oil} in a {pan}. Chicken in, smooth side down, and leave it.", minutes: 1, place: "right", heat: 2, timer: { id: "brown", label: "Chicken, first side", minutes: 6 }, look: "It lets go of the pot by itself." },
      { text: "Lift the chicken onto a plate. Soften the onion and garlic in what’s left.", minutes: 5, place: "right", after: "brown", heat: 2 },
      { text: "Stir in {rice}, pour in {stock}, and lay the chicken on top with its juices. Boil, then lid on and lowest flame.", minutes: 4, place: "right", heat: 1, timer: { id: "rice", label: "Chicken and rice", minutes: 20 }, safe: "Cut into the thickest piece: no pink, and the juice runs clear. On a thermometer, {75C} in the middle. If it isn’t there yet, lid on and five more minutes." },
      { text: "Fork in {peas}, put the lid back and give it three more minutes.", minutes: 3, place: "right", after: "rice", heat: 1, look: "The peas are steaming hot." },
      { text: "Ring off, lid on, and let it sit.", minutes: 0.5, place: "right", heat: 0, timer: { id: "rest", label: "Resting", minutes: 5 } },
      { text: "Squeeze {lemon} over it and eat.", minutes: 1, after: "rest" },
    ],
    later: RICE_SAFE,
  },
];
