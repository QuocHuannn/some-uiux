/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/lib/address-input-utils.ts @e12e427: per-country field rows, labels, required fields, postal patterns and autocomplete tokens, values kept across a country change. Rewritten: a district line (neighbourhood, ward), more countries, postal codes tidied on blur, the address read back as a postal label, and a generic layout that says it is generic. */

/**
 * Pure helpers behind AddressInput. A layout lists which fields a country uses, in the order its post office
 * writes them, what each is called there, which are required and what a postal code looks like. Countries without
 * a layout get the generic one, and the component says so: it never guesses a format it does not know.
 */

export interface Address {
  /** ISO 3166-1 alpha-2, upper case. */
  country: string;
  line1: string;
  line2: string;
  /** Neighbourhood, ward or commune, where a country writes one. */
  district: string;
  city: string;
  /** State, province, prefecture or county. */
  region: string;
  postalCode: string;
}

export type AddressField = Exclude<keyof Address, "country">;

export interface AddressLayout {
  /** Fields row by row, in the country's order. Fields on one row share it from 640px up. */
  rows: AddressField[][];
  required: AddressField[];
  labels?: Partial<Record<AddressField, string>>;
  /** Example text inside a field. */
  placeholders?: Partial<Record<AddressField, string>>;
  /** Autofill tokens that differ from the usual ones (a field that is not the admin level its slot implies). */
  autoComplete?: Partial<Record<AddressField, string>>;
  postalCode?: {
    /** Tested against the tidied code. */
    pattern: RegExp;
    /** Ends the sentence "Postcode should be …". */
    format: string;
    /** Spacing and case as the post office writes it, applied on blur. Return the input unchanged if unsure. */
    tidy?: (code: string) => string;
    /** Mobile keyboard. Default "text". */
    inputMode?: "numeric" | "text";
  };
  /**
   * The address as lines for a label, without the country. Default: street lines, district, then city, region and
   * postal code on one line.
   */
  label?: (a: Address) => string[];
}

export type AddressLayouts = Partial<Record<string, AddressLayout>>;

const DEFAULT_LABELS: Record<AddressField, string> = {
  line1: "Street address",
  line2: "Apartment, suite, floor",
  district: "District",
  city: "City",
  region: "State, province or region",
  postalCode: "Postal code",
};

const AUTOCOMPLETE: Record<AddressField | "country", string> = {
  country: "country",
  line1: "address-line1",
  line2: "address-line2",
  district: "address-level3",
  city: "address-level2",
  region: "address-level1",
  postalCode: "postal-code",
};

const STREET: AddressField[][] = [["line1"], ["line2"]];
/** Without spaces, dots and dashes of any kind (40.015-970, 060ー0042), upper case. */
const squash = (code: string) => code.replace(/[\s.\-‐‑‒–—―−ー]+/g, "").toUpperCase();
/** Joins the non-empty parts with `sep`. */
const join = (sep: string, ...parts: string[]) => parts.map((p) => p.trim()).filter(Boolean).join(sep);
const street = (a: Address) => [a.line1, a.line2];

export const GENERIC_LAYOUT: AddressLayout = {
  rows: [...STREET, ["city"], ["region", "postalCode"]],
  required: ["line1"],
  labels: { line2: "Address line 2" },
};

/** Layouts for a curated set of countries. Anything else uses GENERIC_LAYOUT; pass `layouts` to add or override. */
export const ADDRESS_LAYOUTS: AddressLayouts = {
  US: {
    rows: [...STREET, ["city", "region", "postalCode"]],
    required: ["line1", "city", "region", "postalCode"],
    labels: { region: "State", postalCode: "ZIP code" },
    postalCode: { pattern: /^\d{5}(-\d{4})?$/, format: "5 digits, like 30309", inputMode: "numeric", tidy: (c) => c.trim().replace(/^(\d{5})\s*-?\s*(\d{4})$/, "$1-$2") },
    label: (a) => [...street(a), join(" ", join(", ", a.city, a.region), a.postalCode)],
  },
  CA: {
    rows: [...STREET, ["city", "region", "postalCode"]],
    required: ["line1", "city", "region", "postalCode"],
    labels: { region: "Province or territory" },
    postalCode: {
      pattern: /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z] \d[ABCEGHJ-NPRSTV-Z]\d$/,
      format: "letter-digit-letter digit-letter-digit, like T2P 1J9",
      tidy: (c) => (/^[A-Z]\d[A-Z]\d[A-Z]\d$/.test(squash(c)) ? squash(c).replace(/^(...)(...)$/, "$1 $2") : c),
    },
    label: (a) => [...street(a), join(" ", a.city, a.region, a.postalCode)],
  },
  GB: {
    rows: [...STREET, ["city"], ["region"], ["postalCode"]],
    required: ["line1", "city", "postalCode"],
    labels: { city: "Town or city", region: "County", postalCode: "Postcode" },
    postalCode: {
      pattern: /^(GIR 0AA|[A-Z]{1,2}\d[A-Z\d]? \d[ABD-HJLNP-UW-Z]{2})$/,
      format: "a UK postcode, like LS1 4AP",
      tidy: (c) => (/^[A-Z\d]{5,7}$/.test(squash(c)) ? squash(c).replace(/^(.+)(...)$/, "$1 $2") : c),
    },
    label: (a) => [...street(a), a.city.toUpperCase(), a.region, a.postalCode],
  },
  AU: {
    rows: [...STREET, ["city", "region", "postalCode"]],
    required: ["line1", "city", "region", "postalCode"],
    labels: { city: "Suburb", region: "State or territory", postalCode: "Postcode" },
    postalCode: { pattern: /^\d{4}$/, format: "4 digits, like 4000", inputMode: "numeric", tidy: (c) => c.replace(/\s+/g, "") },
    label: (a) => [...street(a), join(" ", a.city.toUpperCase(), a.region.toUpperCase(), a.postalCode)],
  },
  DE: {
    rows: [...STREET, ["postalCode", "city"]],
    required: ["line1", "postalCode", "city"],
    labels: { line1: "Street and house number", line2: "Address addition", postalCode: "Postcode" },
    postalCode: { pattern: /^\d{5}$/, format: "5 digits, like 04109", inputMode: "numeric", tidy: (c) => c.replace(/\s+/g, "") },
    label: (a) => [...street(a), join(" ", a.postalCode, a.city)],
  },
  FR: {
    rows: [...STREET, ["postalCode", "city"]],
    required: ["line1", "postalCode", "city"],
    labels: { line1: "Number and street", line2: "Building, staircase, floor", postalCode: "Postcode" },
    postalCode: { pattern: /^\d{5}$/, format: "5 digits, like 69002", inputMode: "numeric", tidy: (c) => c.replace(/\s+/g, "") },
    label: (a) => [...street(a), join(" ", a.postalCode, a.city.toUpperCase())],
  },
  NL: {
    rows: [...STREET, ["postalCode", "city"]],
    required: ["line1", "postalCode", "city"],
    labels: { line1: "Street and house number", postalCode: "Postcode" },
    postalCode: {
      pattern: /^[1-9]\d{3} [A-Z]{2}$/,
      format: "4 digits and 2 letters, like 3511 LX",
      tidy: (c) => (/^\d{4}[A-Z]{2}$/.test(squash(c)) ? squash(c).replace(/^(\d{4})/, "$1 ") : c),
    },
    label: (a) => [...street(a), join("  ", a.postalCode, a.city.toUpperCase())],
  },
  JP: {
    rows: [["postalCode"], ["region"], ["city"], ...STREET],
    required: ["postalCode", "region", "city", "line1"],
    labels: { region: "Prefecture", city: "City, ward, town or village", line1: "Block and building number", line2: "Building name and room" },
    postalCode: {
      pattern: /^\d{3}-\d{4}$/,
      format: "7 digits, like 060-0042",
      inputMode: "numeric",
      tidy: (c) => (/^\d{7}$/.test(squash(c).replace(/^〒/, "")) ? squash(c).replace(/^〒/, "").replace(/^(\d{3})/, "$1-") : c),
    },
    label: (a) => [a.postalCode && `〒${a.postalCode}`, join(" ", a.region, a.city), ...street(a)],
  },
  IN: {
    rows: [...STREET, ["district"], ["city"], ["region", "postalCode"]],
    required: ["line1", "city", "region", "postalCode"],
    labels: { line1: "Flat, house no., building", line2: "Area, street", district: "Landmark", region: "State", postalCode: "PIN code" },
    // A landmark is a free-text line, not a locality: address-level3 would autofill a neighbourhood name into it.
    autoComplete: { district: "address-line3" },
    postalCode: { pattern: /^[1-9]\d{5}$/, format: "6 digits, not starting with 0, like 560001", inputMode: "numeric", tidy: (c) => c.replace(/\s+/g, "") },
    label: (a) => [...street(a), a.district, join(" ", a.city, a.postalCode), a.region],
  },
  BR: {
    rows: [["postalCode"], ...STREET, ["district"], ["city", "region"]],
    required: ["postalCode", "line1", "district", "city", "region"],
    labels: { postalCode: "CEP", line1: "Street and number", line2: "Complement", district: "Neighbourhood" },
    postalCode: {
      pattern: /^\d{5}-\d{3}$/,
      format: "8 digits, like 40015-970",
      inputMode: "numeric",
      tidy: (c) => (/^\d{8}$/.test(squash(c)) ? squash(c).replace(/^(\d{5})/, "$1-") : c),
    },
    label: (a) => [...street(a), a.district, join(" - ", a.city, a.region), a.postalCode],
  },
  VN: {
    rows: [...STREET, ["district"], ["region"], ["postalCode"]],
    required: ["line1", "district", "region"],
    labels: { line1: "House number and street", line2: "Building, floor, room", district: "Ward or commune", region: "Province or city", postalCode: "Postal code" },
    // Five digits since 2018, kept by the 2025 list for the 34 provinces (decision 2334/QĐ-BKHCN).
    postalCode: { pattern: /^\d{5}$/, format: "5 digits, like 70000", inputMode: "numeric", tidy: (c) => c.replace(/\s+/g, "") },
    label: (a) => [...street(a), join(", ", a.district, a.region), a.postalCode],
  },
};

export function layoutFor(country: string, layouts?: AddressLayouts): AddressLayout {
  return layouts?.[country] ?? ADDRESS_LAYOUTS[country] ?? GENERIC_LAYOUT;
}

/** Whether `country` has its own layout (built in or passed), as opposed to the generic one. */
export function hasLayout(country: string, layouts?: AddressLayouts): boolean {
  return !!(layouts?.[country] ?? ADDRESS_LAYOUTS[country]);
}

export function fieldsOf(layout: AddressLayout): AddressField[] {
  return layout.rows.flat();
}

export function labelFor(field: AddressField, layout: AddressLayout): string {
  return layout.labels?.[field] ?? DEFAULT_LABELS[field];
}

/** The autocomplete token, with the section ("shipping address-line1") when given; `layout` may override a field's token. */
export function autoCompleteFor(field: AddressField | "country", section?: "shipping" | "billing", layout?: AddressLayout): string {
  const token = (field !== "country" && layout?.autoComplete?.[field]) || AUTOCOMPLETE[field];
  return section ? `${section} ${token}` : token;
}

export function emptyAddress(country: string): Address {
  return { country, line1: "", line2: "", district: "", city: "", region: "", postalCode: "" };
}

/**
 * The address under a new country: fields both countries use keep their text; fields the new country does not use
 * are emptied, so no hidden value is submitted.
 */
export function changeCountry(address: Address, country: string, layouts?: AddressLayouts): Address {
  const next = emptyAddress(country);
  const before = fieldsOf(layoutFor(address.country, layouts));
  for (const field of fieldsOf(layoutFor(country, layouts))) if (before.includes(field)) next[field] = address[field];
  return next;
}

/**
 * The postal code as the country writes it ("sw1a1aa" → "SW1A 1AA"); unchanged when the country has no rule.
 * Full-width digits and letters typed with a CJK keyboard ("０６０－００４２") are read as plain ones first.
 */
export function tidyPostalCode(address: Address, layouts?: AddressLayouts): string {
  const rule = layoutFor(address.country, layouts).postalCode;
  const code = address.postalCode.normalize("NFKC").trim();
  return rule?.tidy && code ? rule.tidy(code) : code;
}

/** "Postcode should be …" when a non-empty code does not fit the country's pattern after tidying; else null. */
export function postalCodeProblem(address: Address, layouts?: AddressLayouts): string | null {
  const layout = layoutFor(address.country, layouts);
  const code = tidyPostalCode(address, layouts);
  if (!code || !layout.postalCode) return null;
  return layout.postalCode.pattern.test(code) ? null : `${labelFor("postalCode", layout)} should be ${layout.postalCode.format}.`;
}

/** Required fields of the country's layout that are still blank. */
export function missingFields(address: Address, layouts?: AddressLayouts): AddressField[] {
  return layoutFor(address.country, layouts).required.filter((f) => !address[f].trim());
}

/** Complete: no required field blank and the postal code (if any) fits. */
export function isAddressComplete(address: Address, layouts?: AddressLayouts): boolean {
  return missingFields(address, layouts).length === 0 && postalCodeProblem(address, layouts) === null;
}

/** The country's name in `locale` ("DE" → "Germany"), or the code when the runtime has no name for it. */
export function countryName(code: string, locale = "en"): string {
  try {
    return new Intl.DisplayNames([locale], { type: "region", fallback: "none" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/**
 * The address as a postal label: lines in the country's order, blanks dropped, and the country's name in capitals
 * last (as for mail sent from abroad) unless `withCountry` is false.
 */
export function formatAddress(address: Address, { layouts, locale = "en", withCountry = true }: { layouts?: AddressLayouts; locale?: string; withCountry?: boolean } = {}): string[] {
  const layout = layoutFor(address.country, layouts);
  const a = { ...address, postalCode: tidyPostalCode(address, layouts) };
  const lines = layout.label ? layout.label(a) : [...street(a), a.district, join(" ", a.city, a.region, a.postalCode)];
  const out = lines.map((l) => l.trim()).filter(Boolean);
  if (withCountry && out.length) out.push(countryName(address.country, locale).toLocaleUpperCase(locale));
  return out;
}
