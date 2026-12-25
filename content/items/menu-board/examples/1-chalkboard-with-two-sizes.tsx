"use client";

import { MenuBoard } from "@/components/ui/some-uiux/menu-board/menu-board";

export const title = "Chalkboard with two sizes";

export default function ChalkboardExample() {
  return (
    <div className="grid place-items-center px-3 py-10">
      <MenuBoard
        look="chalk"
        title="Coffee & cake"
        subtitle="Oat milk is free, ask for it"
        className="w-full max-w-md"
        currency="GBP"
        locale="en-GB"
        groups={[
          {
            id: "coffee",
            title: "Coffee",
            sizes: ["Small", "Large"],
            items: [
              { name: "Filter", price: [2.8, 3.4], marks: ["vegan"] },
              { name: "Flat white", price: [3.4, null] },
              { name: "Latte", price: [3.5, 4.1] },
              { name: "Hot chocolate with a burnt marshmallow", price: [3.9, 4.6] },
            ],
          },
          {
            id: "cake",
            title: "From the oven",
            items: [
              { name: "Cardamom bun", price: 3.2, marks: ["vegetarian"] },
              { name: "Lemon polenta cake", price: 4, marks: ["vegetarian", "glutenFree"], soldOut: true },
              { name: "Date and walnut loaf", price: 3.6, marks: ["vegan"] },
            ],
          },
        ]}
      />
    </div>
  );
}
