"use client";

import { useEffect, useState } from "react";
import { RecipesTemplate } from "@/components/ui/some-uiux/blocks/templates/recipes/recipes";
import type { Kitchen, Recipe } from "@/components/ui/some-uiux/blocks/templates/recipes/recipes-data";

export const title = "One burner";
export const flush = true;

/** Another cook on another hob: a camping stove with one burner, two pans in a pannier, amounts for one, US measures. */
const CAMP: Kitchen = {
  name: "One Burner",
  headline: "Hot food, forty miles from a kitchen.",
  lead: "I’m Dev Halloran. I ride a loaded bike along Lake Superior every fall, and I cook on one burner the size of a jar lid. Four dinners, amounts for one, and a friend if you meet one.",
  rings: [{ id: "burner", name: "Burner" }],
  shelf: ["oil", "salt", "garlic", "cumin"],
  shelfText: "I take it your bag has a small bottle of oil, salt, garlic and cumin. Everything else you buy on the way.",
  haveTitle: "What’s in the bag?",
  offer: [
    { id: "ramen", label: "Ramen" },
    { id: "eggs", label: "Eggs" },
    { id: "spinach", label: "Spinach" },
    { id: "beans", label: "Canned beans" },
    { id: "tortillas", label: "Tortillas" },
    { id: "cheese", label: "Cheddar" },
    { id: "beef", label: "Ground beef" },
    { id: "buns", label: "Buns" },
    { id: "mix", label: "Pancake mix" },
  ],
  times: [10, 15, 20],
  people: 1,
  about: {
    title: "The stove",
    text: [
      "One canister burner, an 8 inch skillet and a small pot that holds my mug on the way there. Wind doubles every time on this page, so find a wall.",
      "Cook outside, always. Never in the tent and never in the porch of the tent: a stove gives off carbon monoxide, which you can’t smell and which kills.",
    ],
  },
  contact: { label: "Tell me where you cooked it", email: "dev@oneburner.example" },
};
const OIL = { id: "oil", name: "oil", amount: 1, unit: "tbsp", grow: "slow", aisle: "Shelves" } as const;
const CAMP_DINNERS: Recipe[] = [
  {
    id: "ramen",
    name: "Ramen with an egg",
    line: "Half the packet of salt, twice the vegetables.",
    serves: 1,
    most: 2,
    dishes: [{ place: "burner", vessel: "pot", enamel: "white", surface: "#e0a552", from: 2, layers: [{ food: "noodle", dense: 10, size: 8, from: 2 }, { food: "egg", per: 1, size: 6, spread: 0.7, from: 3 }, { food: "spinach", per: 4, size: 3.2, from: 3 }], need: 600, sizes: [16] }],
    ingredients: [
      { id: "ramen", name: "packet of ramen", many: "packets of ramen", amount: 1, unit: "piece", aisle: "Shelves" },
      { id: "eggs", name: "egg", many: "eggs", amount: 1, unit: "piece", aisle: "Fridge" },
      { id: "spinach", name: "spinach", amount: 60, unit: "g", aisle: "Greengrocer", how: "two handfuls" },
    ],
    steps: [
      { text: "Boil water in a {pan}, lid on: about a mug and a half for each packet.", minutes: 1, place: "burner", heat: 3, timer: { id: "water", label: "Water", minutes: 5 } },
      { text: "Put in {ramen}, with half of the seasoning.", minutes: 0.5, place: "burner", heat: 2, after: "water", timer: { id: "noodles", label: "Noodles", minutes: 2 } },
      { text: "Push the noodles aside and crack in {eggs}. Add {spinach} and put the lid on.", minutes: 0.5, place: "burner", heat: 1, after: "noodles", timer: { id: "egg", label: "Egg", minutes: 4 }, look: "White and yolk both firm.", safe: "Eggs travel on ice, next to the cheese. If they’ve been warm for two hours, or one on a hot day, throw them out." },
      { text: "Burner off. Eat it from the pot.", minutes: 0.5, place: "burner", heat: 0, after: "egg" },
    ],
  },
  {
    id: "beans-and-tortillas",
    name: "Beans and tortillas",
    line: "Nothing in it needs a cooler except the cheese.",
    serves: 1,
    most: 2,
    dishes: [{ place: "burner", vessel: "frying", surface: "#6b3a1e", from: 1, layers: [{ food: "bean", per: 30, size: 1.8 }, { food: "tomato", dense: 6, size: 2.2 }, { food: "cheese", dense: 12, size: 1.6, from: 3 }], need: 90, sizes: [20] }],
    ingredients: [
      OIL,
      { id: "beans", name: "can of beans", many: "cans of beans", amount: 1, unit: "piece", half: true, aisle: "Shelves", how: "15 oz, drained" },
      { id: "cumin", name: "cumin", amount: 1, unit: "tsp", grow: "slow", aisle: "Shelves" },
      { id: "tomato", name: "tomato", many: "tomatoes", amount: 1, unit: "piece", aisle: "Greengrocer", how: "chopped" },
      { id: "cheese", name: "cheddar", amount: 40, unit: "g", aisle: "Fridge", how: "torn up" },
      { id: "tortillas", name: "tortilla", many: "tortillas", amount: 3, unit: "piece", aisle: "Shelves" },
    ],
    steps: [
      { text: "Heat {oil} in a {pan}. Add {beans}, {tomato} and {cumin}.", minutes: 3, place: "burner", heat: 2, timer: { id: "beans", label: "Beans", minutes: 6 }, look: "Thick, and bubbling all over." },
      { text: "Lay {tortillas} over the skillet like a lid, so they warm in the steam.", minutes: 1, place: "burner", after: "beans", heat: 1 },
      { text: "Burner off. Lift the tortillas, scatter {cheese} on the beans, and fill.", minutes: 1, place: "burner", heat: 0 },
    ],
  },
  {
    id: "first-night-burger",
    name: "First night burger",
    line: "Only on the first night, while the ice is still ice.",
    serves: 1,
    most: 4,
    dishes: [{ place: "burner", vessel: "frying", surface: "#2f2b25", layers: [{ food: "patty", per: 1, size: 9 }], need: 120, sizes: [20], piece: { per: 1, area: 100, one: "burger", many: "burgers" } }],
    ingredients: [
      { id: "beef", name: "ground beef", amount: 150, unit: "g", aisle: "Butcher and fish" },
      { id: "salt", name: "salt", amount: 0.5, unit: "tsp", aisle: "Shelves" },
      OIL,
      { id: "buns", name: "bun", many: "buns", amount: 1, unit: "piece", aisle: "Shelves" },
      { id: "tomato", name: "tomato", many: "tomatoes", amount: 0.5, unit: "piece", half: true, aisle: "Greengrocer", how: "sliced", optional: true },
    ],
    steps: [
      { text: "Shape {beef} into flat patties, wider than the bun, and rub in {salt}.", minutes: 3, each: 1, safe: "Keep the meat on ice until now. Wash your hands with soap before and after." },
      { text: "Heat a little of {oil} in a {pan}. Fry it brown on both sides, then check the middle.", minutes: 1, place: "burner", heat: 2, batch: true, timer: { id: "burger", label: "Burger, both sides", minutes: 9 }, look: "The thermometer says so. Color can’t: some beef turns brown before it’s done.", safe: "Ground beef has to reach {71C} in the middle. Go in from the side." },
      { text: "Burner off. Warm {buns} in the pan for a minute, and build it.", minutes: 2, place: "burner", heat: 0 },
    ],
  },
  {
    id: "supper-pancakes",
    name: "Pancakes for supper",
    line: "For the night it rained and you earned them.",
    serves: 1,
    most: 4,
    dishes: [{ place: "burner", vessel: "frying", surface: "#2f2b25", layers: [{ food: "fritter", per: 3, size: 6.6 }], need: 190, sizes: [20], piece: { per: 3, area: 60, one: "pancake", many: "pancakes" } }],
    ingredients: [
      { id: "mix", name: "pancake mix, the kind that only wants water", short: "pancake mix", amount: 90, unit: "g", cup: 130, aisle: "Shelves" },
      { id: "oil", name: "oil", amount: 1, unit: "tbsp", aisle: "Shelves" },
      { id: "jam", name: "jam", amount: 2, unit: "tbsp", aisle: "Shelves", optional: true },
    ],
    steps: [
      { text: "Stir {mix} with as much water as the packet says. Lumps are fine.", minutes: 2 },
      { text: "Heat some of {oil} in a {pan}. Pour in small pancakes and turn them when the top is full of holes.", minutes: 1, place: "burner", heat: 1, batch: true, timer: { id: "pancakes", label: "Pancakes", minutes: 4 }, look: "Dry in the middle." },
      { text: "Burner off. Jam.", minutes: 0.5, place: "burner", heat: 0 },
    ],
  },
];

/** Read from a server, as a site with an editor behind it would. Reject here to see the page offer another try. */
const getRecipes = async () => {
  await new Promise((done) => setTimeout(done, 700));
  return CAMP_DINNERS;
};

export default function Example() {
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    // Framed by the docs card, or opened on its own: either way the window is the page.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads where it runs on mount
    setWhere(window.self !== window.top || location.pathname.startsWith("/preview/") ? "frame" : "page");
    const root = document.documentElement;
    const read = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  if (where === "frame") return <RecipesTemplate kitchen={CAMP} getRecipes={getRecipes} defaultUnits="us" storageKey="su:one-burner" />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="One burner preview" src={`/preview/template-recipes/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
