"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";

export const title = "Terms with an error";
export const flush = true;

const ASKS = [
  { id: "swim", label: "Everyone in my group can swim 50 metres", error: "Tick this to book. Non-swimmers can join the harbour tour instead." },
  { id: "weather", label: "I know the trip may move to another day if the wind is over 15 knots", error: "Tick this so a change of day is no surprise." },
];

export default function TermsWithAnErrorExample() {
  const [ticked, setTicked] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  const [booked, setBooked] = useState(false);
  const boxes = useRef<Record<string, HTMLInputElement | null>>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const missing = ASKS.find((a) => !ticked.includes(a.id));
    setTried(true);
    setBooked(!missing);
    if (missing) boxes.current[missing.id]?.focus();
  };

  return (
    <form noValidate onSubmit={submit} className="mx-auto w-full max-w-md p-3 sm:py-8">
      <h3 className="text-[17px] font-semibold tracking-tight">Sea kayak morning, 4 people</h3>
      <p className="mt-1 text-[13.5px] text-muted-foreground">Two things before we hold your boats.</p>
      <div className="mt-5 grid gap-4">
        {ASKS.map((a) => {
          const missing = tried && !ticked.includes(a.id);
          return (
            <div key={a.id}>
              <Checkbox
                ref={(el) => {
                  boxes.current[a.id] = el;
                }}
                label={a.label}
                required
                checked={ticked.includes(a.id)}
                aria-invalid={missing || undefined}
                aria-describedby={missing ? `kayak-${a.id}-error` : undefined}
                onChange={(e) => {
                  setTicked(e.target.checked ? [...ticked, a.id] : ticked.filter((t) => t !== a.id));
                  setBooked(false);
                }}
              />
              {missing && (
                <p id={`kayak-${a.id}-error`} className="mt-1 pl-6.5 text-[12.5px] text-red-700 dark:text-red-300">
                  {a.error}
                </p>
              )}
            </div>
          );
        })}
        <Checkbox label="Send me photos from the trip" description="Optional. One email, the evening after." />
      </div>
      <Button type="submit" className="mt-6">
        Hold our boats
      </Button>
      <p role="status" className="mt-3 min-h-5 text-[13px] text-muted-foreground">
        {booked ? "Held for you until 6 pm. Pay at the slipway." : ""}
      </p>
    </form>
  );
}
