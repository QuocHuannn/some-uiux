import type { PrizeWheelSegment } from "@/components/ui/some-uiux/prize-wheel/prize-wheel";

/** A café loyalty card: every tenth stamp earns one spin. */
export const CAFE_PERKS: PrizeWheelSegment[] = [
  { id: "pastry", name: "Free pastry", note: "Any bake from the counter", code: "LOAF-7Q2", odds: 22 },
  { id: "size", name: "Size upgrade", note: "Next three drinks, one size up", code: "TALL-3K9", odds: 24 },
  { id: "stamps", name: "Stamp week", note: "Two stamps per drink for seven days", code: "DUO-81M", odds: 18 },
  { id: "mug", name: "House mug", note: "The glazed stoneware one", code: "MUG-0X4", odds: 2, highlight: true },
  { id: "oat", name: "Oat swap", note: "Plant milk at no charge for a month", code: "OATS-5D1", odds: 16 },
  { id: "drink", name: "Free drink", note: "Any drink on the board", code: "CUP-22H", odds: 6 },
  { id: "beans", name: "Bag of beans", note: "250 g of this month's roast", code: "ROAST-9F", odds: 4 },
  { id: "half", name: "Half off", note: "On your next order", code: "HALF-6W3", odds: 8 },
];

/** A study-group raffle where the organiser draws the prize before the spin. */
export const RAFFLE: PrizeWheelSegment[] = [
  { id: "notes", name: "Notebook", note: "Dot grid, A5, lay-flat binding", odds: 5 },
  { id: "pens", name: "Pen set", note: "Six fineliners", odds: 5 },
  { id: "lamp", name: "Desk lamp", note: "Clip-on, warm light", odds: 1, highlight: true },
  { id: "snacks", name: "Snack box", note: "For the next session", odds: 4 },
  { id: "plant", name: "Desk plant", note: "A small, forgiving succulent", odds: 3 },
  { id: "cards", name: "Flash cards", note: "A pack of 300 blank cards", odds: 5 },
];

export const COIN: PrizeWheelSegment[] = [
  { id: "a", name: "Picks first", note: "Your team chooses the topic", odds: 1 },
  { id: "b", name: "Goes first", note: "Your team presents first", odds: 1 },
];

export const TWELVE: PrizeWheelSegment[] = Array.from({ length: 12 }, (_, i) => ({
  id: `m${i + 1}`,
  name: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][i],
  note: `Your team hosts the ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][i]} meetup`,
  odds: i === 11 ? 0.5 : 1,
}));
