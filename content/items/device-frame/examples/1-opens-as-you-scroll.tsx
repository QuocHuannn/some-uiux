"use client";

import { LaptopFrame } from "@/components/ui/some-uiux/blocks/marketing/device-frame";
import { OrdersScreen } from "../orders-screen";

export const title = "Opens as you scroll";

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-[640px] py-10">
      <LaptopFrame reveal="scroll">
        <OrdersScreen rowPy={9.4} />
      </LaptopFrame>
    </div>
  );
}
