"use client";

import { MindMap, type MindNode } from "@/components/ui/some-uiux/mind-map/mind-map";

export const title = "Mind Map";
export const flush = true;

const BAKERY: MindNode = {
  id: "bakery",
  text: "Open the bakery in March",
  children: [
    {
      id: "place",
      text: "The place",
      children: [
        { id: "oven", text: "Deck oven, second hand", children: [{ id: "power", text: "Ask about three-phase power" }, { id: "hood", text: "Hood and permit" }] },
        { id: "counter", text: "Counter by the window" },
        { id: "sign", text: "Painted sign" },
      ],
    },
    {
      id: "bread",
      text: "What we bake",
      children: [
        { id: "daily", text: "Every day", children: [{ id: "sour", text: "Sourdough" }, { id: "rye", text: "Dark rye" }, { id: "rolls", text: "Seeded rolls" }] },
        { id: "weekend", text: "Weekends only", folded: true, children: [{ id: "cardamom", text: "Cardamom buns" }, { id: "focaccia", text: "Focaccia" }, { id: "tart", text: "Plum tart" }] },
      ],
    },
    { id: "people", text: "People", children: [{ id: "baker", text: "One more baker" }, { id: "till", text: "Two students for Saturdays" }] },
    {
      id: "money",
      text: "Money",
      children: [
        { id: "loan", text: "Talk to the credit union" },
        { id: "price", text: "A loaf has to cost less than a lunch, or nobody comes back on Tuesday" },
      ],
    },
    { id: "word", text: "Telling people", children: [{ id: "taste", text: "Tasting on the square" }, { id: "neighbours", text: "Bread for the neighbours" }] },
  ],
};

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-6xl p-3 sm:p-6">
      <MindMap label="Bakery plan" defaultValue={BAKERY} />
    </div>
  );
}
