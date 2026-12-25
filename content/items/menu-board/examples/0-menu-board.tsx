"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { MenuBoard } from "@/components/ui/some-uiux/menu-board/menu-board";

export const title = "Menu Board";

const DISHES = [
  { name: "Phở bò tái", price: 55000 },
  { name: "Bún chả Hà Nội", price: 50000 },
  { name: "Bánh cuốn nóng", price: 35000 },
  { name: "Phở gà", price: 50000 },
  { name: "Đậu sốt cà chua", price: 30000, marks: ["vegan"] },
];
const DRINKS = [
  { name: "Trà đá", price: 5000 },
  { name: "Nước mía", price: 15000 },
];

export default function MenuBoardExample() {
  const [gone, setGone] = useState<string[]>(["Bánh cuốn nóng"]);
  return (
    <div className="grid justify-items-center gap-6 px-4 py-10">
      <MenuBoard
        look="painted"
        title="Today’s pots"
        subtitle="From 6:00 until they run out"
        className="w-full max-w-sm"
        currency="VND"
        locale="vi-VN"
        groups={[
          { id: "food", items: DISHES.map((d) => ({ ...d, soldOut: gone.includes(d.name) })) },
          { id: "drinks", title: "Drinks", items: DRINKS },
        ]}
      />
      <div role="group" aria-label="In the kitchen: what has run out" className="flex max-w-sm flex-wrap justify-center gap-2">
        {DISHES.map(({ name }) => (
          <Button key={name} size="sm" variant={gone.includes(name) ? "primary" : "secondary"} aria-pressed={gone.includes(name)} onClick={() => setGone((g) => (g.includes(name) ? g.filter((x) => x !== name) : [...g, name]))}>
            {name}
          </Button>
        ))}
      </div>
    </div>
  );
}
