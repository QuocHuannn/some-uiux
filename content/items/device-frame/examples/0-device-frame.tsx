"use client";

import { LaptopFrame } from "@/components/ui/some-uiux/blocks/marketing/device-frame";
import { MENU, MiniNotch, OrdersScreen } from "../orders-screen";

export const title = "Device Frame";

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-[760px] py-6">
      <LaptopFrame menuBar={MENU} overlay={<MiniNotch shape="notch" />}>
        <OrdersScreen inset="inset-x-[10%] top-[16%] bottom-[9%]" />
      </LaptopFrame>
    </div>
  );
}
