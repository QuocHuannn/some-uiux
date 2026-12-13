"use client";

import { CardInput } from "@/components/ui/some-uiux/card-input/card-input";

export const title = "Disabled";

const CARD = { number: "4242 4242 4242 4242", expiry: "08 / 29", cvc: "123" };

export default function CardInputDisabledExample() {
  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col gap-8">
      <CardInput disabled defaultValue={CARD} />
      <CardInput disabled layout="inline" defaultValue={CARD} />
    </div>
  );
}
