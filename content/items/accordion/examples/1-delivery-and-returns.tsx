"use client";

import { useRef, useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/some-uiux/accordion";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Delivery and returns";
export const flush = true;

const DELIVERY = [
  { way: "Standard", when: "2 to 4 working days", price: "£3.50" },
  { way: "Next day", when: "Order before 2 pm, Monday to Thursday", price: "£6.95" },
  { way: "Collect in Leeds", when: "Ready the same afternoon", price: "Free" },
];

export default function DeliveryAndReturnsExample() {
  const [open, setOpen] = useState("delivery");
  const returns = useRef<HTMLDivElement>(null);
  return (
    <div className="mx-auto w-full max-w-xl p-3 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[17px] font-semibold tracking-tight">Wool blanket, river green</h3>
          <p className="mt-0.5 text-[13.5px] text-muted-foreground">£84. Free returns for 30 days.</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setOpen("returns");
            returns.current?.querySelector("button")?.focus();
          }}
        >
          Read the returns policy
        </Button>
      </div>
      <Accordion value={open} onValueChange={(v) => setOpen(v as string)} className="mt-4 border-t">
        <AccordionItem value="delivery">
          <AccordionTrigger>Delivery</AccordionTrigger>
          <AccordionContent>
            <dl className="grid gap-3">
              {DELIVERY.map((d) => (
                <div key={d.way} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4">
                  <dt className="font-medium text-foreground">{d.way}</dt>
                  <dd className="row-span-2 text-foreground tabular-nums">{d.price}</dd>
                  <dd className="text-[13px]">{d.when}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4">Orders over £75 go by standard delivery for nothing, so this blanket does.</p>
          </AccordionContent>
        </AccordionItem>
        <div ref={returns}>
          <AccordionItem value="returns">
            <AccordionTrigger>Returns and refunds</AccordionTrigger>
            <AccordionContent>
              <p>You have 30 days from the day it arrives. Unused, with its paper band still on.</p>
              <ol className="mt-3 list-decimal space-y-1.5 pl-5">
                <li>Open the order in your account and choose what goes back.</li>
                <li>Show the code we send you at any post office. They print the label.</li>
                <li>We refund the card you paid with within 5 days of the parcel reaching us.</li>
              </ol>
              <p className="mt-3">Arrived with a fault? Send a photo first. We pay for the return and do not ask for the band.</p>
            </AccordionContent>
          </AccordionItem>
        </div>
        <AccordionItem value="care">
          <AccordionTrigger>Washing it</AccordionTrigger>
          <AccordionContent>Air it outside rather than washing it. If you must, use the wool programme at 30°C and dry it flat, out of the sun.</AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
