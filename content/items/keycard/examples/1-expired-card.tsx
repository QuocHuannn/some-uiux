"use client";

import { Keycard } from "@/components/ui/some-uiux/keycard/keycard";

export const title = "A valid and an expired card";

export default function ExpiredCardExample() {
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-14">
      <div className="grid w-full max-w-3xl gap-8 sm:grid-cols-2">
        <section aria-labelledby="kc-valid" className="grid gap-3">
          <h3 id="kc-valid" className="text-[13px] font-medium text-muted-foreground">
            Tool crib, valid until March
          </h3>
          <Keycard holder="Tomás Ilunga" detail="Fitter, grade 2" issuer="North Yard" code="2286" tone="teal" labels={{ granted: "Crib unlocked" }} />
        </section>
        <section aria-labelledby="kc-expired" className="grid gap-3">
          <h3 id="kc-expired" className="text-[13px] font-medium text-muted-foreground">
            Tool crib, expired last week
          </h3>
          <Keycard
            holder="Wren Abara"
            detail="Visitor"
            issuer="North Yard"
            code="9051"
            tone="plum"
            onSwipe={() => false}
            labels={{ denied: "Card expired, see the gate" }}
          />
        </section>
      </div>
    </div>
  );
}
