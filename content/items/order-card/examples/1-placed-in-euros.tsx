"use client";

import { OrderCard } from "@/components/ui/some-uiux/order-card/order-card";

export const title = "Placed, in euros";

export default function PlacedInEurosExample() {
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 py-4">
      <OrderCard
        title="Team lunch"
        currency="EUR"
        locale="de-DE"
        items={[
          { id: "bowls", name: "Grain bowl", quantity: 8, unitPrice: 11.5 },
          { id: "soup", name: "Soup of the day", quantity: 4, unitPrice: 6.9 },
          { id: "water", name: "Sparkling water, 1 l", quantity: 6, unitPrice: 2.2 },
        ]}
        shipping={{ label: "Delivery", amount: 4.5 }}
        orderId="#A-1093"
        submitted
      />
      <OrderCard title="Printer paper" items={[{ id: "paper", name: "A4 paper, 5 reams", unitPrice: 32 }]} cancelled />
    </div>
  );
}
