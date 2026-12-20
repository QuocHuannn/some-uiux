"use client";
/** @registry name="address-input" type="ui" title="Address Input" description="Postal address fields that follow the chosen country: its field order (postcode before the city in Germany, first in Japan), its names (ZIP code, PIN code, CEP, Prefecture), which fields are required and what a postal code looks like, tidied on blur (sw1a1aa → SW1A 1AA). Ships eleven countries and says so when it falls back to generic fields. Autofill tokens, form reset and a postal-label readback included." */
/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/ui/address-input.tsx @e12e427: a country select that swaps in that country's fields, labels, required marks and postal check, with values kept across the switch. Rebuilt on the kit Field, Input and Select: container-width rows, postal codes tidied on blur, messages for missing fields after a submit, form reset, a polite note when the fields change and focus kept when a field goes away. */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Field, Input } from "../input";
import { Select } from "../select";
import {
  ADDRESS_LAYOUTS,
  autoCompleteFor,
  changeCountry,
  countryName,
  emptyAddress,
  fieldsOf,
  hasLayout,
  labelFor,
  layoutFor,
  postalCodeProblem,
  tidyPostalCode,
  type Address,
  type AddressField,
  type AddressLayouts,
} from "./address-utils";

export {
  ADDRESS_LAYOUTS,
  GENERIC_LAYOUT,
  autoCompleteFor,
  changeCountry,
  countryName,
  emptyAddress,
  fieldsOf,
  formatAddress,
  hasLayout,
  isAddressComplete,
  labelFor,
  layoutFor,
  missingFields,
  postalCodeProblem,
  tidyPostalCode,
} from "./address-utils";
export type { Address, AddressField, AddressLayout, AddressLayouts } from "./address-utils";

export interface AddressInputProps {
  value?: Address;
  /** Starting address; missing fields are blank. */
  defaultValue?: Partial<Address>;
  onValueChange?: (address: Address) => void;
  /** Country when defaultValue has none. Default "US". */
  defaultCountry?: string;
  /** ISO codes offered in the country select. Default: every country with a layout. Codes without one get generic fields. */
  countries?: readonly string[];
  /** Add or override country layouts. */
  layouts?: AddressLayouts;
  /** Language of country names. Default "en". */
  locale?: string;
  /** Autofill section, so a browser keeps shipping and billing apart. */
  section?: "shipping" | "billing";
  /** Prefix for field names in a form: "shipping" submits shipping.country, shipping.line1… */
  name?: string;
  /** Label of the country select. Default "Country or region". */
  countryLabel?: string;
  disabled?: boolean;
  /** Say which fields appeared when the country changes (a polite live region). Default true. */
  announce?: boolean;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

/** Share of a row each field takes when fields sit side by side. */
const WEIGHT: Record<AddressField, number> = { line1: 3, line2: 3, district: 2, city: 2, region: 1.6, postalCode: 1.2 };

function sameAddress(a: Address, b: Address) {
  return (Object.keys(a) as (keyof Address)[]).every((k) => a[k] === b[k]);
}

export function AddressInput({
  value: valueProp,
  defaultValue,
  onValueChange,
  defaultCountry = "US",
  countries,
  layouts,
  locale = "en",
  section,
  name,
  countryLabel = "Country or region",
  disabled,
  announce = true,
  className,
  ...aria
}: AddressInputProps) {
  // What a form reset goes back to: the first controlled value, else the starting address.
  const [initial] = useState<Address>(() => {
    const start = { ...emptyAddress(defaultCountry), ...(valueProp ?? defaultValue) };
    return { ...start, country: (start.country || defaultCountry).toUpperCase() };
  });
  const [own, setOwn] = useState(initial);
  const address = valueProp ?? own;
  // Fields whose problem is shown: after blur (postal code) or after a submit found them invalid.
  const [shown, setShown] = useState<ReadonlySet<AddressField>>(new Set());
  const [note, setNote] = useState("");
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const countryRef = useRef<HTMLSelectElement>(null);
  const postalRef = useRef<HTMLInputElement>(null);
  const focusInside = useRef(false);

  const commit = (next: Address) => {
    if (sameAddress(next, address)) return;
    if (valueProp === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const show = (field: AddressField) => setShown((s) => (s.has(field) ? s : new Set(s).add(field)));

  const layout = layoutFor(address.country, layouts);
  const known = hasLayout(address.country, layouts);
  const postalProblem = postalCodeProblem(address, layouts);

  const options = useMemo(() => {
    const codes = [...new Set([...(countries ?? [...Object.keys(ADDRESS_LAYOUTS), ...Object.keys(layouts ?? {})]).map((c) => c.toUpperCase()), address.country])];
    const collator = new Intl.Collator(locale);
    return codes.map((code) => ({ value: code, label: countryName(code, locale) })).sort((a, b) => collator.compare(a.label, b.label));
  }, [countries, layouts, locale, address.country]);

  // The browser blocks a submit with a bad postal code too, not only our message.
  useEffect(() => {
    postalRef.current?.setCustomValidity(postalProblem ?? "");
  });

  // A form reset puts the starting address back (React state would otherwise keep the typed text).
  useEffect(() => {
    const form = rootRef.current?.closest("form");
    if (!form) return;
    const onReset = () => {
      setShown(new Set());
      setNote("");
      if (valueProp === undefined) setOwn(initial);
      onValueChange?.(initial);
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [initial, valueProp, onValueChange]);

  // When the country changes from outside while a field that went away had focus, focus the country select.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (focusInside.current && root && !root.contains(document.activeElement)) countryRef.current?.focus();
  }, [address.country]);

  const pickCountry = (country: string) => {
    const next = changeCountry(address, country, layouts);
    // A postal code carried over from the old country is checked against the new one at once.
    setShown(new Set<AddressField>(next.postalCode ? ["postalCode"] : []));
    commit(next);
    if (announce) {
      const nextLayout = layoutFor(country, layouts);
      const names = fieldsOf(nextLayout).map((f) => labelFor(f, nextLayout));
      setNote(`${countryName(country, locale)}${hasLayout(country, layouts) ? "" : ", generic fields"}: ${names.join(", ")}.`);
    }
  };

  const fieldName = (f: AddressField | "country") => (name ? `${name}.${f}` : undefined);

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={aria["aria-labelledby"] ? undefined : (aria["aria-label"] ?? "Address")}
      aria-labelledby={aria["aria-labelledby"]}
      data-slot="address-input"
      className={cn("@container grid w-full gap-3", className)}
      onFocus={() => (focusInside.current = true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) focusInside.current = false;
      }}
    >
      <Field
        id={`${id}-country`}
        label={countryLabel}
        hint={known ? undefined : `No saved format for ${countryName(address.country, locale)} yet. Fill in the lines that apply, the way they are written there.`}
      >
        <Select
          ref={countryRef}
          id={`${id}-country`}
          name={fieldName("country")}
          value={address.country}
          onChange={(e) => pickCountry(e.target.value)}
          autoComplete={autoCompleteFor("country", section)}
          disabled={disabled}
          options={options}
        />
      </Field>
      {layout.rows.map((row) => {
        const cols = row.map((f) => `minmax(0,${WEIGHT[f]}fr)`).join(" ");
        return (
          <div
            key={row.join("-")}
            className={cn("grid items-start gap-3", row.length === 2 && "@sm:grid-cols-(--su-addr-cols)", row.length >= 3 && "@md:grid-cols-(--su-addr-cols)")}
            style={{ "--su-addr-cols": cols } as CSSProperties}
          >
            {row.map((field) => {
              const inputId = `${id}-${field}`;
              const required = layout.required.includes(field);
              const label = labelFor(field, layout);
              const isPostal = field === "postalCode";
              const error = !shown.has(field)
                ? undefined
                : isPostal && postalProblem
                  ? postalProblem
                    : required && !address[field].trim()
                      ? // Lower case mid-sentence, but an acronym (ZIP code, CEP, PIN code) keeps its capitals.
                        `Enter the ${/^\p{Lu}{2}/u.test(label) ? label : label.charAt(0).toLowerCase() + label.slice(1)}.`
                      : undefined;
              return (
                <Field key={field} id={inputId} label={label} required={required} optional={!required} error={error}>
                  <Input
                    ref={isPostal ? postalRef : undefined}
                    id={inputId}
                    name={fieldName(field)}
                    value={address[field]}
                    placeholder={layout.placeholders?.[field]}
                    onChange={(e) => commit({ ...address, [field]: e.target.value })}
                    onBlur={
                      isPostal
                        ? () => {
                            const tidy = tidyPostalCode(address, layouts);
                            if (tidy !== address.postalCode) commit({ ...address, postalCode: tidy });
                            if (tidy) show(field);
                          }
                        : undefined
                    }
                    onInvalid={() => show(field)}
                    autoComplete={autoCompleteFor(field, section, layout)}
                    autoCapitalize={isPostal ? "characters" : undefined}
                    inputMode={isPostal ? (layout.postalCode?.inputMode ?? "text") : undefined}
                    spellCheck={isPostal ? false : undefined}
                    required={required}
                    disabled={disabled}
                    invalid={!!error}
                  />
                </Field>
              );
            })}
          </div>
        );
      })}
      {announce && (
        <span role="status" className="sr-only">
          {note}
        </span>
      )}
    </div>
  );
}
