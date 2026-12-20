"use client";

import { useState } from "react";
import { AddressInput, emptyAddress, formatAddress, hasLayout, type Address } from "@/components/ui/some-uiux/address-input/address-input";

export const title = "Billing in more countries";

// A shop that bills these places: six have their own layout, the other three get the generic fields and say so.
const BILLS = ["BR", "CA", "CH", "GB", "IN", "KE", "NL", "NZ", "VN"];

export default function AnyCountryExample() {
  const [address, setAddress] = useState<Address>(() => ({ ...emptyAddress("CH"), line1: "Rue du Marché 8", city: "Genève", postalCode: "1204" }));
  const lines = formatAddress(address, { withCountry: false });
  return (
    <div className="mx-auto grid w-full max-w-lg gap-4 p-4 sm:p-5">
      <AddressInput aria-label="Billing address" section="billing" countries={BILLS} value={address} onValueChange={setAddress} />
      <div className="grid gap-1 rounded-xl border border-border p-3.5 text-[13px]">
        <p className="font-medium">{hasLayout(address.country) ? "Read back in local order" : "Read back as typed (no saved format)"}</p>
        <p className="break-words text-muted-foreground">{lines.length ? lines.join(" · ") : "Nothing typed yet."}</p>
      </div>
    </div>
  );
}
