"use client";

import { CardInput } from "@/components/ui/some-uiux/card-input/card-input";

export const title = "Errors";

export default function CardInputErrorsExample() {
  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col gap-8">
      <CardInput showErrors autoAdvance={false} defaultValue={{ number: "4242 4242 4242 4241", expiry: "10 / 24", cvc: "31" }} />
      <CardInput
        layout="inline"
        autoAdvance={false}
        defaultValue={{ number: "4242 4242 4242 4242", expiry: "08 / 29", cvc: "314" }}
        errors={{ cvc: "Your bank says this security code is wrong." }}
      />
    </div>
  );
}
