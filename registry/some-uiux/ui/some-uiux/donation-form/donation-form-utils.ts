/** @registry part-of="donation-form" */
/* The sums of a gift, without React. Amounts are in minor units (cents). */

export interface DonationFee {
  /** Share of the charge, such as 0.015. */
  rate: number;
  /** Added to every charge. */
  fixed: number;
}
/** Something a gift pays for. */
export interface DonationUnit {
  cost: number;
  one: string;
  many: string;
}

/** What the card company keeps of a charge. */
export const feeOn = (charge: number, fee?: DonationFee | null) => (fee && charge > 0 ? Math.min(charge, Math.round(charge * fee.rate) + fee.fixed) : 0);
export const arrives = (charge: number, fee?: DonationFee | null) => charge - feeOn(charge, fee);

/** The smallest charge that leaves `amount` after the fee. */
export function chargeToCover(amount: number, fee?: DonationFee | null): number {
  if (!fee || amount <= 0) return amount;
  let charge = Math.max(amount, Math.floor((amount + fee.fixed) / (1 - fee.rate)) - 2);
  while (arrives(charge, fee) < amount) charge++;
  return charge;
}

export interface DonationImpact {
  /** Whole things only, the dearest first, two kinds at most. */
  parts: { unit: DonationUnit; count: number }[];
  /** What is left over after them. */
  rest: number;
}
/** What the money that arrives pays for. */
export function impactOf(arrived: number, units: readonly DonationUnit[]): DonationImpact {
  const parts: DonationImpact["parts"] = [];
  let rest = Math.max(0, arrived);
  for (const unit of [...units].filter((u) => u.cost > 0).sort((a, b) => b.cost - a.cost)) {
    const count = Math.floor(rest / unit.cost);
    if (!count) continue;
    parts.push({ unit, count });
    rest -= count * unit.cost;
    if (parts.length === 2) break;
  }
  return { parts, rest };
}
/** "2 weeks of hay and 1 hoof trim", or null when it is less than the cheapest thing. */
export function impactText({ parts }: DonationImpact, locale: string): string | null {
  if (!parts.length) return null;
  return new Intl.ListFormat(locale, { type: "conjunction" }).format(parts.map((p) => `${p.count.toLocaleString(locale)} ${p.count === 1 ? p.unit.one : p.unit.many}`));
}

/** An amount in minor units as text, without ".00" on whole amounts. */
export function giftText(locale: string, currency: string): (minor: number) => string {
  const some = new Intl.NumberFormat(locale, { style: "currency", currency });
  const digits = some.resolvedOptions().maximumFractionDigits ?? 2;
  const whole = new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 0 });
  return (minor) => (minor % 10 ** digits ? some : whole).format(minor / 10 ** digits);
}
