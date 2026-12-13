"use client";

import { CardInput } from "@/components/ui/some-uiux/card-input/card-input";

export const title = "American Express";

export default function CardInputAmexExample() {
  return (
    <div className="mx-auto w-full max-w-[400px]">
      <CardInput showErrors autoAdvance={false} defaultValue={{ number: "3714 496353 98431", expiry: "06 / 30", cvc: "582" }} />
    </div>
  );
}
