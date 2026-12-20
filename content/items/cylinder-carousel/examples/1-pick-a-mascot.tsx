"use client";

import { useState } from "react";
import { Bird, Cat, Dog, Fish, Rabbit, Snail, Squirrel, Turtle } from "lucide-react";
import { CylinderCarousel } from "@/components/ui/some-uiux/cylinder-carousel/cylinder-carousel";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Pick a mascot";

const MASCOTS = [
  { name: "Otis the bird", Icon: Bird },
  { name: "Pepper the cat", Icon: Cat },
  { name: "Biscuit the dog", Icon: Dog },
  { name: "Finn the fish", Icon: Fish },
  { name: "Clover the rabbit", Icon: Rabbit },
  { name: "Sol the snail", Icon: Snail },
  { name: "Nutmeg the squirrel", Icon: Squirrel },
  { name: "Juniper the turtle", Icon: Turtle },
];

export default function PickMascotExample() {
  const [front, setFront] = useState(2);
  const [chosen, setChosen] = useState<number | null>(null);
  return (
    <div className="grid place-items-center px-4 py-8 sm:py-10">
      <section aria-labelledby="cc-mascot" className="grid w-full max-w-lg gap-4 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-6">
        <div className="text-center">
          <h3 id="cc-mascot" className="text-[15px] font-medium">
            Pick your team mascot
          </h3>
          <p className="text-[12.5px] text-muted-foreground">It appears on your workspace and in invites.</p>
        </div>
        <CylinderCarousel label="Mascots" itemLabel={(i, n) => `${MASCOTS[i].name}, ${i + 1} of ${n}`} variant="convex" defaultIndex={2} visibleItems={5} minScale={0.5} itemSize={112} onIndexChange={setFront}>
          {MASCOTS.map(({ name, Icon }) => (
            <div key={name} className="grid size-full place-items-center rounded-full border border-border bg-[radial-gradient(circle_at_35%_30%,var(--background),var(--muted))] shadow-[0_8px_20px_-10px_rgb(0_0_0/0.4)]">
              <Icon aria-hidden="true" className="size-[44%] text-foreground" strokeWidth={1.5} />
            </div>
          ))}
        </CylinderCarousel>
        <div className="grid justify-items-center gap-2">
          <p className="text-[13.5px] font-medium">{MASCOTS[front].name}</p>
          <Button size="sm" onClick={() => setChosen(front)} aria-describedby="cc-chosen">
            {chosen === front ? "Chosen" : "Choose this one"}
          </Button>
          <p id="cc-chosen" aria-live="polite" className="min-h-5 text-[12.5px] text-muted-foreground">
            {chosen === null ? "" : `${MASCOTS[chosen].name.split(" ")[0]} is now your mascot.`}
          </p>
        </div>
      </section>
    </div>
  );
}
