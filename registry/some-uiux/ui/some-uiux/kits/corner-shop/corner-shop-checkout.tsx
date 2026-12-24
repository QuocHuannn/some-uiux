"use client";

import { useEffect, useRef, useState } from "react";
import { EMPTY_CARD, type CardDraft } from "../../blocks/checkout/checkout-utils";
import { OrderSummary } from "../../blocks/checkout/order-summary";
import { PaymentForm } from "../../blocks/checkout/payment-form";
import { CartFly } from "../../cart-fly/cart-fly";
import { ADDRESS, CUSTOMER, LINES, TOTAL, VAT } from "./corner-shop-content";
import { cn } from "@/lib/some-uiux/utils";
import { CornerShopFrame, PAPER, SECTION } from "./corner-shop-frame";

/** The checkout: where it goes, how it is paid, what is in it. Start the payment in onSubmit and go to the order. */
export function CornerShopCheckout() {
  const [card, setCard] = useState<CardDraft>({ ...EMPTY_CARD, ...CUSTOMER });
  const [paying, setPaying] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <CartFly count={LINES.length}>
      <CornerShopFrame>
        <div className={SECTION}>
          <h1 className="font-heading text-[34px] leading-[42px] font-semibold tracking-[-0.02em]">Checkout</h1>
          <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8">
            <div className="flex flex-col gap-6">
              <section aria-labelledby="to" className="rounded-2xl border bg-card px-5 py-4 text-card-foreground">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 id="to" className="font-heading text-[15px] leading-6 font-semibold tracking-tight">
                    Delivery
                  </h2>
                  <a href="#address" className="rounded-[4px] text-[13.5px] font-medium underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    Change
                  </a>
                </div>
                <p className="mt-2 text-[14.5px] leading-6">
                  {ADDRESS.name}
                  <br />
                  {ADDRESS.street}
                </p>
                <p className="mt-2 text-[14px] text-muted-foreground">{ADDRESS.when}</p>
              </section>
              <PaymentForm
                value={card}
                onChange={setCard}
                status={paying ? "processing" : "form"}
                onSubmit={() => {
                  setPaying(true);
                  timer.current = setTimeout(() => setPaying(false), 1500);
                }}
                amount={TOTAL}
                className="max-w-none shadow-none"
              />
            </div>
            <OrderSummary lines={LINES} currency="gbp" locale="en-GB" tax={VAT} totalLabel="Total" title="Your basket" note="Free delivery in town from £60." className={cn("shadow-none", PAPER)} />
          </div>
        </div>
      </CornerShopFrame>
    </CartFly>
  );
}
