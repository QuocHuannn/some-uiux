"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";

export const title = "Products";
export const flush = true;

const GOODS = [
  { id: "notebook", name: "Linen notebook", note: "160 pages, dotted, lies flat", pence: 1450, left: 24, photo: "A green cloth notebook with an elastic band" },
  { id: "ink-bottle", name: "Night blue ink", note: "50 ml, washes out of cotton", pence: 1200, left: 2, photo: "A square glass bottle of dark blue ink" },
  { id: "washi-tape", name: "Paper tape, three rolls", note: "15 mm wide, lifts off cleanly", pence: 875, left: 0, photo: "Three rolls of paper tape in green, yellow and pink" },
];
const pounds = (pence: number) => `£${(pence / 100).toFixed(2)}`;

export default function ProductsExample() {
  const [basket, setBasket] = useState<Record<string, number>>({});
  const [told, setTold] = useState(false);
  const count = Object.values(basket).reduce((a, b) => a + b, 0);
  const total = GOODS.reduce((sum, g) => sum + g.pence * (basket[g.id] ?? 0), 0);

  return (
    <div className="mx-auto w-full max-w-3xl p-3 sm:py-8">
      <p role="status" className="mb-3 text-[13px] text-muted-foreground tabular-nums">
        {count ? `Basket: ${count} ${count === 1 ? "item" : "items"}, ${pounds(total)}` : "Your basket is empty"}
      </p>
      <ul className="grid gap-4 sm:grid-cols-3">
        {GOODS.map((g) => {
          const inBasket = basket[g.id] ?? 0;
          const left = g.left - inBasket;
          return (
            <li key={g.id}>
              <Card className="flex h-full flex-col overflow-hidden">
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element -- must work outside Next.js */}
                  <img src={`/demo/stationery/${g.id}.webp`} alt={g.photo} width={480} height={480} className="aspect-4/3 w-full object-cover sm:aspect-square" />
                  {g.left === 0 ? (
                    <Badge variant="overlay" className="absolute top-3 left-3">
                      Sold out
                    </Badge>
                  ) : left <= 2 ? (
                    <Badge variant="overlay" tone="warning" className="absolute top-3 left-3">
                      {left ? `${left} left` : "Last ones are yours"}
                    </Badge>
                  ) : null}
                </div>
                <CardHeader>
                  <CardTitle>{g.name}</CardTitle>
                  <CardDescription>{g.note}</CardDescription>
                </CardHeader>
                <CardContent className="mt-auto text-[15px] font-semibold tabular-nums">{pounds(g.pence)}</CardContent>
                <CardFooter className="justify-between">
                  {g.left === 0 ? (
                    <Button variant="secondary" size="sm" aria-label={`${told ? "We will email you" : "Tell me when it is back"}: ${g.name}`} onClick={() => setTold(!told)}>
                      {told ? "We will email you" : "Tell me when it is back"}
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="secondary"
                        size="sm"
                        aria-label={`Add to basket: ${g.name}`}
                        aria-disabled={!left || undefined}
                        className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                        onClick={() => left && setBasket((b) => ({ ...b, [g.id]: inBasket + 1 }))}
                      >
                        Add to basket
                      </Button>
                      {inBasket > 0 && <span className="text-[12.5px] text-muted-foreground tabular-nums">{inBasket} in basket</span>}
                    </>
                  )}
                </CardFooter>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
