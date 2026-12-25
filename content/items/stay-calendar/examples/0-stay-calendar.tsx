"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { StayCalendar } from "@/components/ui/some-uiux/stay-calendar/stay-calendar";

export const title = "Stay Calendar";
export const flush = true;

export default function StayCalendarExample() {
  const [held, setHeld] = useState(false);
  return (
    <div className="mx-auto w-full max-w-5xl px-3 py-6 sm:py-10">
      <StayCalendar
        noun="cabin"
        onValueChange={() => setHeld(false)}
        footer={
          <Button size="lg" onClick={() => setHeld(true)}>
            {held ? "Held for you until 8 pm" : "Hold these nights"}
          </Button>
        }
      />
    </div>
  );
}
