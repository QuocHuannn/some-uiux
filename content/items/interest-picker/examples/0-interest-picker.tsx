"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { InterestPicker } from "@/components/ui/some-uiux/interest-picker/interest-picker";

export const title = "Interest Picker";
export const flush = true;

const SHELVES = ["Crime", "Nature writing", "Cookbooks", "Science fiction", "Poetry", "Local history", "Graphic novels", "Memoir", "Travel", "Short stories", "Popular science", "Folk tales", "Gardening", "Plays", "Books for reading aloud"].map((label) => ({ value: label.toLowerCase().replaceAll(" ", "-"), label }));

export default function InterestPickerExample() {
  const [picks, setPicks] = useState<string[]>(["crime"]);
  const [done, setDone] = useState(false);
  const note = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (done) note.current?.focus();
  }, [done]);
  return (
    <div className="mx-auto w-full max-w-lg p-3 sm:py-8">
      {done ? (
        <div className="rounded-2xl border bg-card p-5 shadow-xs">
          <h3 ref={note} tabIndex={-1} className="text-[17px] font-semibold tracking-[-0.01em] outline-none">
            Your card is ready at the desk
          </h3>
          <p className="mt-1 text-[13.5px] leading-relaxed text-pretty text-muted-foreground">We will put aside something new from {new Intl.ListFormat("en").format(picks.map((p) => SHELVES.find((s) => s.value === p)!.label.toLowerCase()))} on the first Monday of each month.</p>
          <Button variant="secondary" className="mt-4" onClick={() => setDone(false)}>
            Change my shelves
          </Button>
        </div>
      ) : (
        <InterestPicker
          title="What do you like to read?"
          description="Pick three to six shelves. Each month the library puts one new book from them aside for you."
          options={SHELVES}
          value={picks}
          onValueChange={setPicks}
          min={3}
          max={6}
          onContinue={async () => {
            await new Promise((r) => setTimeout(r, 900));
            setDone(true);
          }}
        />
      )}
    </div>
  );
}
