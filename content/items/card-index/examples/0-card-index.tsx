"use client";

import { CardIndex, type IndexCard } from "@/components/ui/some-uiux/card-index/card-index";

export const title = "Card Index";

interface Recipe {
  id: string;
  tab: string;
  name: string;
  from: string;
  takes: string;
  need: string[];
  do: string;
}

const RECIPES: Recipe[] = [
  { id: "dal", tab: "Dal", name: "Tuesday dal", from: "Meera", takes: "35 min, feeds 4", need: ["250 g red lentils", "1 onion, 4 garlic cloves", "1 tsp cumin, 1 tsp turmeric", "Tin of tomatoes", "Lemon"], do: "Rinse the lentils until the water stays clear. Cook them soft with the turmeric. Fry the rest in more butter than feels right, tip it over, squeeze the lemon." },
  { id: "soda", tab: "Soda bread", name: "Bread without waiting", from: "Aunt Nuala", takes: "50 min, one loaf", need: ["450 g plain flour", "1 tsp salt, 1 tsp soda", "400 ml buttermilk"], do: "Oven at 220. Mix with one hand and stop as soon as it holds together. Cut a deep cross. 15 minutes hot, then 25 at 200, until it sounds hollow." },
  { id: "chicken", tab: "Chicken", name: "Sunday chicken", from: "Dad", takes: "1 h 40, feeds 5", need: ["Chicken, 1.8 kg", "1 lemon, half a head of garlic", "Potatoes, as many as fit"], do: "Salt it the night before and leave it uncovered in the fridge. Potatoes under, chicken over, 200 degrees for 80 minutes. Rest it for 20, no cheating." },
  { id: "plum", tab: "Plum cake", name: "Too many plums", from: "Mrs Kowalska, no. 6", takes: "1 h, 12 squares", need: ["150 g butter, 150 g sugar", "3 eggs, 200 g flour", "2 tsp baking powder", "12 plums, halved"], do: "Cream, eggs, flour. Spread it thin, push the plums in cut side up, sugar on top. 180 degrees for 40 minutes. Better on the second day." },
  { id: "pho", tab: "Phở", name: "Phở for a cold", from: "Bà Ngoại", takes: "Half a day, feeds 6", need: ["2 kg beef bones", "Star anise, cinnamon, cloves", "1 onion and ginger, burnt black", "Flat rice noodles", "Every herb you have"], do: "Boil the bones ten minutes and throw that water out. Start again, spices in, never let it boil. Five hours. Season at the end, stronger than you think." },
  { id: "pancakes", tab: "Pancakes", name: "Saturday pancakes", from: "Leo, aged 7", takes: "20 min, feeds us", need: ["1 mug flour", "1 mug milk", "1 egg"], do: "Mix it. An adult does the hot part. The first one is always bad and Dad eats it." },
  { id: "beans", tab: "Beans", name: "White beans and sage", from: "Paola from work", takes: "25 min, feeds 2", need: ["2 tins white beans", "Sage, garlic, good oil", "Stale bread"], do: "Garlic and sage in a lot of oil, low. Beans in with their water. Mash a third of them. On the toast, more oil." },
  { id: "pickle", tab: "Pickles", name: "Quick cucumbers", from: "The back of a jar", takes: "10 min, plus a night", need: ["1 cucumber", "100 ml vinegar, 100 ml water", "1 tbsp sugar, 1 tsp salt"], do: "Slice, pour the hot vinegar over, lid on. Good tomorrow, best on Thursday, gone by Friday." },
];

const cards: IndexCard[] = RECIPES.map((r) => ({
  id: r.id,
  tab: r.tab,
  content: (
    <article className="grid gap-4 text-[14px] leading-relaxed">
      <header className="border-b border-destructive/40 pb-2">
        <h3 className="text-[19px] leading-snug font-semibold">{r.name}</h3>
        <p className="text-muted-foreground">
          From {r.from}. {r.takes}.
        </p>
      </header>
      <div className="grid gap-4 @md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @md:gap-6">
        <ul className="grid content-start gap-1">
          {r.need.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <p className="text-pretty">{r.do}</p>
      </div>
    </article>
  ),
}));

export default function CardIndexExample() {
  return (
    <div className="mx-auto w-full max-w-[640px] px-1 py-2">
      <CardIndex label="The family recipe box" cards={cards} defaultValue="plum" className="[--su-ci-tint:var(--chart-4)]" />
    </div>
  );
}
