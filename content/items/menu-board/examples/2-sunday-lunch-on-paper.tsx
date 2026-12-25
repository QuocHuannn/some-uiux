"use client";

import { MenuBoard } from "@/components/ui/some-uiux/menu-board/menu-board";

export const title = "Sunday lunch on paper";

export default function SundayLunchExample() {
  return (
    <div className="grid place-items-center px-4 py-10">
      <MenuBoard
        title="Sunday lunch"
        subtitle="The Plough, 12:00 to 16:00"
        className="w-full max-w-4xl"
        currency="GBP"
        locale="en-GB"
        columns
        groups={[
          {
            id: "start",
            title: "To start",
            items: [
              { name: "Celeriac soup", description: "Brown butter, sage, a heel of bread.", price: 7, marks: ["vegetarian"], contains: ["milk", "wheat"] },
              { name: "Potted trout", description: "Pickled cucumber, toast.", price: 9, contains: ["fish", "milk", "wheat"] },
              { name: "Beetroot, horseradish and hazelnuts", price: 8, marks: ["vegan", "glutenFree"], contains: ["nuts"] },
            ],
          },
          {
            id: "roast",
            title: "Roasts",
            note: "With potatoes, greens, carrots and gravy",
            items: [
              { name: "Rump of beef from Higher Farm, cooked pink, with a Yorkshire pudding", price: 21, contains: ["egg", "milk", "wheat", "celery"] },
              { name: "Half a chicken", price: 18, marks: ["glutenFree"], contains: ["celery"], soldOut: true },
              { name: "Squash and chestnut pie", price: 16, marks: ["vegan"], contains: ["wheat", "nuts", "celery"] },
            ],
          },
          {
            id: "after",
            title: "Afterwards",
            items: [
              { name: "Apple crumble and custard", price: 7, marks: ["vegetarian"], contains: ["milk", "egg", "wheat"] },
              { name: "Two scoops of what the dairy sent", price: 5, marks: ["vegetarian", "glutenFree"], contains: ["milk"] },
            ],
          },
          {
            id: "small",
            title: "For small people",
            note: "Under ten",
            items: [
              { name: "A small roast", price: 10, contains: ["celery"] },
              { name: "Pasta, butter, cheese", price: 6, marks: ["vegetarian"], contains: ["milk", "wheat"] },
            ],
          },
        ]}
        footer="We cook with nuts, wheat and milk in one kitchen. Tell us about an allergy before you order. Service is not included."
      />
    </div>
  );
}
