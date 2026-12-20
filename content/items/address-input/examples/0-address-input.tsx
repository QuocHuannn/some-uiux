"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { AddressInput, formatAddress, type Address } from "@/components/ui/some-uiux/address-input/address-input";

export const title = "Address Input";

export default function AddressInputExample() {
  const formRef = useRef<HTMLFormElement>(null);
  const [address, setAddress] = useState<Address | null>(null);
  const [saved, setSaved] = useState<string[] | null>(null);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    // checkValidity fires `invalid` on each bad field, which shows its message; then focus the first one.
    if (!form.checkValidity()) {
      form.querySelector<HTMLElement>(":invalid")?.focus();
      setSaved(null);
      return;
    }
    setSaved(address ? formatAddress(address) : null);
  };

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="mx-auto grid w-full max-w-lg gap-4 p-4 sm:p-5">
      <AddressInput
        aria-label="Delivery address"
        name="delivery"
        section="shipping"
        defaultValue={{ country: "JP", region: "Hokkaido", city: "Sapporo" }}
        onValueChange={(next) => {
          setAddress(next);
          setSaved(null);
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm">
          Save address
        </Button>
        <Button type="reset" variant="ghost" size="sm" onClick={() => setSaved(null)}>
          Reset
        </Button>
      </div>
      <div aria-live="polite">
        {saved && (
          <figure className="grid gap-1.5 rounded-xl border border-border bg-muted/40 p-3.5">
            <figcaption className="text-[12px] font-medium text-muted-foreground">On the parcel label</figcaption>
            <address className="text-[13.5px] leading-relaxed not-italic break-words">
              {saved.map((line, i) => (
                <span key={i} className="block">
                  {line}
                </span>
              ))}
            </address>
          </figure>
        )}
      </div>
    </form>
  );
}
