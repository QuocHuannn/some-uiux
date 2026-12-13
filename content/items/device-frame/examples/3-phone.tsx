"use client";

import { PhoneFrame } from "@/components/ui/some-uiux/blocks/marketing/device-frame";
import { MiniNotch, OrdersScreen } from "../orders-screen";

export const title = "Phone";

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-[300px] py-6">
      <PhoneFrame overlay={<MiniNotch shape="island" />}>
        <OrdersScreen inset="inset-x-3 top-20 bottom-10" priceCol={false} />
      </PhoneFrame>
    </div>
  );
}
