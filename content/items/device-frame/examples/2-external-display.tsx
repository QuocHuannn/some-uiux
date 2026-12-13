"use client";

import { DisplayFrame } from "@/components/ui/some-uiux/blocks/marketing/device-frame";
import { OrdersScreen } from "../orders-screen";

export const title = "External display";

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-[560px] py-6">
      <DisplayFrame>
        <OrdersScreen />
      </DisplayFrame>
    </div>
  );
}
