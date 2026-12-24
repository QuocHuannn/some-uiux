"use client";

import { useState } from "react";
import { Newsletter } from "../../blocks/marketing/newsletter";
import { buttonClass } from "../../button";
import { CartFly, CartFlyAdd } from "../../cart-fly/cart-fly";
import { ProductGallery } from "../../product-gallery/product-gallery";
import { QuantityMorph } from "../../quantity-morph/quantity-morph";
import { Rating, RatingBreakdown } from "../../rating/rating";
import { cn } from "@/lib/some-uiux/utils";
import { HERO, HERO_LAMPS, PRODUCTS, REVIEWS, SHOP, STARS, TEAPOT } from "./corner-shop-content";
import { CornerShopFrame, PAPER, pounds, SECTION, SPACE } from "./corner-shop-frame";

/** The form's field and button at the size of the page's other buttons. */
const FULL_SIZE = "[&_form_button]:h-9 [&_form_button]:rounded-[10px] [&_form_button]:px-4.5 [&_form_button]:text-sm [&_form_span:has(>input)]:h-9 [&_form_span:has(>input)]:rounded-[10px]";
const H2 = "font-heading text-[28px] leading-9 font-semibold tracking-[-0.015em] text-balance sm:text-[34px] sm:leading-[42px]";

/** Corner Shop: one room with a few good things in it. The words are in corner-shop-content.ts. */
export function CornerShopPage() {
  const [basket, setBasket] = useState<Record<string, number>>({});
  const count = Object.values(basket).reduce((a, b) => a + b, 0);
  const put = (id: string, quantity: number) => setBasket((b) => ({ ...b, [id]: quantity }));
  return (
    <CartFly count={count}>
      <CornerShopFrame>
        <section className="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 pt-8 pb-12 sm:px-6 sm:pt-12 sm:pb-16 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-14">
          <div>
            <h1 className="font-heading text-[42px] leading-[1.06] font-semibold tracking-[-0.025em] text-balance sm:text-[56px]">Good things for the table you already have</h1>
            <p className="mt-5 max-w-md text-[17px] leading-7 text-pretty text-muted-foreground">Lamps and teapots from eleven makers. If one breaks, we mend it.</p>
            <a href="#lamps" className={buttonClass("primary", "lg", false, "mt-7")}>
              See the lamps
            </a>
          </div>
          <div className="grid grid-cols-[2fr_1fr] gap-3 sm:gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- the kit is framework-neutral */}
            <img src={HERO.src} alt={HERO.alt} width={1200} height={800} className="row-span-2 size-full min-h-0 rounded-2xl object-cover object-[62%_50%]" />
            {HERO_LAMPS.map((l) => (
              // eslint-disable-next-line @next/next/no-img-element -- the kit is framework-neutral
              <img key={l.src} src={l.src} alt={l.alt} width={320} height={320} className="aspect-square w-full rounded-2xl object-cover" />
            ))}
          </div>
        </section>

        <section id="lamps" className={SECTION}>
          <h2 className={H2}>On the shelf this week</h2>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-4">
            {PRODUCTS.map((p) => (
              <li key={p.id} className="flex min-w-0 flex-col">
                {/* eslint-disable-next-line @next/next/no-img-element -- the kit is framework-neutral */}
                <img src={p.image} alt="" width={320} height={320} loading="lazy" className="aspect-square w-full rounded-2xl bg-muted object-cover" />
                <h3 className="font-heading mt-3.5 text-[17px] leading-6 font-semibold">{p.name}</h3>
                <p className="mt-0.5 text-[13.5px] leading-5 text-muted-foreground">{p.note}</p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                  <span className="text-[15px] font-medium tabular-nums">
                    {pounds(p.price)}
                    {p.left ? <span className="font-normal text-muted-foreground max-sm:text-[13px]">{`, ${p.left} left`}</span> : null}
                  </span>
                  <QuantityMorph name={p.name} value={basket[p.id] ?? 0} onValueChange={(n) => put(p.id, n)} max={p.left ?? 9} className="[&>div]:rounded-[9px] [&_button]:after:rounded-[6px]" />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="teapot" className={SECTION}>
          <ProductGallery
            colors={TEAPOT.glazes}
            label={TEAPOT.name}
            aspectRatio={1}
            className={PAPER}
            header={
              <div>
                <h2 className={H2}>{TEAPOT.name}</h2>
                <p className="mt-2 text-[20px] leading-7 font-medium tabular-nums">{pounds(TEAPOT.price)}</p>
                <p className="mt-4 max-w-md text-[15px] leading-7 text-pretty text-muted-foreground">{TEAPOT.text}</p>
              </div>
            }
            footer={
              <div className="flex flex-col gap-6">
                <CartFlyAdd name={TEAPOT.name} label="Add to basket" doneLabel="In your basket" size="lg" className="self-start" onAdd={() => put(TEAPOT.id, (basket[TEAPOT.id] ?? 0) + 1)} />
                <dl className="divide-y border-y text-[14px]">
                  {TEAPOT.facts.map((f) => (
                    <div key={f.label} className="flex justify-between gap-6 py-2.5">
                      <dt className="text-muted-foreground">{f.label}</dt>
                      <dd className="font-medium">{f.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            }
          />
        </section>

        <section className={SECTION}>
          <h2 className={H2}>What people tell us</h2>
          <div className="mt-8 grid gap-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-16">
            <RatingBreakdown counts={STARS} animate={false} />
            <ul className="divide-y border-y">
              {REVIEWS.map((r) => (
                <li key={r.name} className="py-5">
                  <Rating readOnly value={r.stars} size="sm" aria-label={`${r.stars} of 5 stars`} />
                  <p className="mt-2 max-w-2xl text-[16px] leading-7 text-pretty">{r.text}</p>
                  <p className="mt-1.5 text-[13.5px] text-muted-foreground">{`${r.name}, ${r.item}`}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={SECTION}>
          <h2 className="sr-only">The shop</h2>
          <ul className="grid gap-8 sm:grid-cols-3">
            {SHOP.map((s) => (
              <li key={s.id} id={s.id} className="scroll-mt-20">
                <h3 className="font-heading text-[20px] leading-7 font-semibold">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-7 text-pretty text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <Newsletter title="One letter a month" text="What came out of the kiln, and what we learned to mend." placeholder="you@example.com" submitLabel="Send it to me" note={false} onSubscribe={() => {}} className={cn(SPACE, FULL_SIZE, "border-b-0 xl:max-w-[69rem] xl:px-0")} />
      </CornerShopFrame>
    </CartFly>
  );
}
