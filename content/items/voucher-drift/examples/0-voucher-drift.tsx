"use client";

import { VoucherDrift, type Voucher, type VoucherLine } from "@/components/ui/some-uiux/voucher-drift/voucher-drift";

export const title = "Voucher Drift";
export const flush = true;

/** A booking at a neighbourhood bike workshop. Prices and codes are invented; amounts are cents. */
const LINES: VoucherLine[] = [
  { label: "Full service", amount: 8900 },
  { label: "Chain and cassette clean", amount: 2400 },
  { label: "Pick-up from your door", amount: "Free" },
];
const CODES: Voucher[] = [
  { code: "SPOKES12", saving: 1200 },
  { code: "WINTERFIX", saving: 2000 },
  { code: "PEDAL5", saving: 500 },
];

export default function VoucherDriftExample() {
  return (
    <div className="mx-auto grid w-full max-w-[420px] justify-items-center gap-3 px-4 py-10">
      <VoucherDrift lines={LINES} vouchers={CODES} currency="USD" title="Workshop coupons" />
      <p className="text-center text-[12px] text-muted-foreground">One coupon per booking. Remove it to try another.</p>
    </div>
  );
}
