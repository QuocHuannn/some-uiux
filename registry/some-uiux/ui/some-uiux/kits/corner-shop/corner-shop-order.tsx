"use client";

import type { CSSProperties } from "react";
import { ReceiptCard } from "../../blocks/checkout/receipt-card";
import { CartFly } from "../../cart-fly/cart-fly";
import { DeliveryTracker } from "../../delivery-tracker/delivery-tracker";
import { LINES, NAME, ORDER, PAID_AT, REPLIES, RIDER, ROUTE, STAGES, STATUS, VAT } from "./corner-shop-content";
import { CornerShopFrame, SECTION } from "./corner-shop-frame";

/** A lamp, where the route starts. */
const LAMP = <path d="M-2.4 -4.5h4.8l1.8 4.2h-8.4zM0 -0.3v4.6M-2.4 4.3h4.8" className="stroke-foreground" strokeWidth="1.1" fill="none" strokeLinecap="round" strokeLinejoin="round" />;

/** "Paid" in the shop's own green. */
const SAGE = { "--color-emerald-500": "var(--primary)", "--color-emerald-700": "color-mix(in oklab, var(--primary) 85%, var(--foreground))", "--color-emerald-300": "color-mix(in oklab, var(--primary) 70%, var(--foreground))" } as CSSProperties;

/** The order after it is paid: where the parcel is, and the receipt. */
export function CornerShopOrder() {
  return (
    <CartFly count={0}>
      <CornerShopFrame>
        <div className={SECTION} style={SAGE}>
          <h1 className="font-heading text-[34px] leading-[42px] font-semibold tracking-[-0.02em]">Thank you, Imogen</h1>
          <p className="mt-2 text-[16px] leading-7 text-muted-foreground">Your lamp and your teapot are on their way.</p>
          <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-8">
            <DeliveryTracker status={STATUS} stages={STAGES} order={ORDER} courier={RIDER} route={ROUTE} startGlyph={LAMP} quickReplies={REPLIES} onMessage={async () => {}} onCall={async () => {}} className="max-w-none rounded-2xl border shadow-none [&_h3]:text-[15px] [&_h3]:[font-family:var(--font-heading,inherit)] [&_h3]:font-semibold" />
            <ReceiptCard
              lines={LINES}
              tax={VAT}
              currency="gbp"
              locale="en-GB"
              timeZone="UTC"
              result={{ receiptNumber: "NR-2214", paidAt: PAID_AT, method: { label: "Card ending in 4182" } }}
              merchant={NAME}
              email="imogen@example.com"
              onDownload={() => window.print()}
              onEmail={async () => {}}
              className="max-w-none shadow-none [&_img]:bg-[#d9d3c9] [&_.font-mono]:[font-family:inherit]! [&_.font-mono]:text-[12.5px]"
            />
          </div>
        </div>
      </CornerShopFrame>
    </CartFly>
  );
}
