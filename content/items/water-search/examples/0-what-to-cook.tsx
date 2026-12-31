"use client";

import { useState } from "react";
import { WaterSearch, type WaterSearchItem } from "@/components/ui/some-uiux/water-search/water-search";

export const title = "Water Search";
export const flush = true;

const DISHES: WaterSearchItem[] = [
  ["Onion soup", "50 min"], ["Pancakes", "20 min"], ["Phở bò", "3 hours"], ["Risotto", "35 min"], ["Falafel", "40 min"], ["Paella", "1 hour"], ["Greek salad", "10 min"], ["Ramen", "2 hours"],
  ["Shakshuka", "25 min"], ["Tapas", "30 min"], ["Apple pie", "1 hour"], ["Bibimbap", "45 min"], ["Pad thai", "25 min"], ["Gnocchi", "50 min"], ["Crème brûlée", "45 min"], ["Lentil curry", "35 min"],
  ["Tacos", "20 min"], ["Panna cotta", "15 min"], ["Borscht", "1 hour"], ["Bún chả", "40 min"], ["Focaccia", "2 hours"], ["Empanadas", "1 hour"], ["Pierogi", "1 hour"], ["Ceviche", "20 min"],
  ["Dumplings", "50 min"], ["Hummus", "10 min"], ["Pretzels", "90 min"], ["Papaya salad", "15 min"], ["Moussaka", "90 min"], ["Miso soup", "15 min"], ["Tiramisù", "30 min"], ["Jollof rice", "50 min"],
  ["Spaghetti", "20 min"], ["Quiche", "1 hour"], ["Goulash", "2 hours"], ["Waffles", "25 min"],
].map(([label = "", hint = ""]) => ({ id: label, label, hint }));

export default function WhatToCookExample() {
  const [dish, setDish] = useState<WaterSearchItem | null>(null);
  return (
    <div className="p-4 sm:p-6">
      <WaterSearch items={DISHES} label="Search recipes" placeholder="What are we cooking?" defaultQuery="pa" onSelect={setDish} />
      <p className="mt-3 mb-0 text-center text-[13px] text-muted-foreground" aria-live="polite">
        {dish ? `${dish.label}, ${dish.hint}: chosen` : "Pick a dish: press a drop, or use the arrow keys and Enter."}
      </p>
    </div>
  );
}
