"use client";

import { useId, useState, type ReactNode } from "react";
import { PhoneInput, type PhoneValueInfo } from "@/components/ui/some-uiux/phone-input/phone-input";

export const title = "Phone Input";

function Field({ label, hint, children }: { label: string; hint: ReactNode; children: (id: string, hintId: string) => ReactNode }) {
  const id = useId();
  const hintId = useId();
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      {children(id, hintId)}
      <p id={hintId} className="text-[12px] text-muted-foreground">
        {hint}
      </p>
    </div>
  );
}

export default function PhoneInputExample() {
  const [mobile, setMobile] = useState("");
  const [info, setInfo] = useState<PhoneValueInfo | null>(null);
  return (
    <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
      <Field
        label="Mobile for sign-in codes"
        hint={
          <>
            Stored as <span className="text-foreground tabular-nums">{mobile || "nothing yet"}</span>
            {info && mobile ? (info.complete ? " · complete" : " · keep typing") : ". Try +44 7911 123456 or 0912 345 678."}
          </>
        }
      >
        {(id, hint) => (
          <PhoneInput
            id={id}
            aria-describedby={hint}
            defaultCountry="US"
            preferredCountries={["US", "GB", "VN", "IN", "DE"]}
            value={mobile}
            onValueChange={(v, i) => {
              setMobile(v);
              setInfo(i);
            }}
          />
        )}
      </Field>
      <Field label="Escalation line" hint="Starts from +442079460958; the country comes from the number.">
        {(id, hint) => <PhoneInput id={id} aria-describedby={hint} defaultValue="+442079460958" />}
      </Field>
      <Field label="Store hotline" hint="Six markets only, codes instead of flags.">
        {(id, hint) => <PhoneInput id={id} aria-describedby={hint} countries={["VN", "SG", "TH", "MY", "ID", "PH"]} defaultCountry="VN" flags={false} />}
      </Field>
      <div className="grid grid-cols-1 gap-x-4 gap-y-6 min-[420px]:grid-cols-2">
        <Field label="Small" hint="Read-only.">
          {(id, hint) => <PhoneInput id={id} aria-describedby={hint} size="sm" readOnly defaultValue="+14155550132" />}
        </Field>
        <Field label="Locked" hint="Disabled.">
          {(id, hint) => <PhoneInput id={id} aria-describedby={hint} size="sm" disabled defaultValue="+6591234567" />}
        </Field>
      </div>
    </div>
  );
}
