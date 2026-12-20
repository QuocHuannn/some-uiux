"use client";

import { useState } from "react";
import { AnimatedUnderline } from "@/components/ui/some-uiux/animated-underline/animated-underline";

export const title = "Nav and prose";

const NAV = ["Crossings", "Fares", "Notices", "Contact"];

export default function AnimatedUnderlineTextExample() {
  const [current, setCurrent] = useState("Crossings");

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-8 px-6 py-12">
      <nav aria-label="Ferry office">
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-medium">
          {NAV.map((item) => (
            <li key={item}>
              <AnimatedUnderline
                as="button"
                variant="center"
                thickness={0.1}
                touchRest={false}
                active={item === current}
                aria-current={item === current ? "page" : undefined}
                onClick={() => setCurrent(item)}
                className={item === current ? "text-foreground" : "text-muted-foreground hover:text-foreground"}
              >
                {item}
              </AnimatedUnderline>
            </li>
          ))}
        </ul>
      </nav>
      <p className="text-[16px] leading-relaxed text-muted-foreground">
        The first boat leaves the north pier at six. If the wind turns, the crossing moves to the sheltered quay and{" "}
        <AnimatedUnderline href="#notices" variant="redraw" className="text-foreground">
          the notice board by the ticket hall shows the new departure times within ten minutes
        </AnimatedUnderline>
        . Bicycles travel free on weekdays, and{" "}
        <AnimatedUnderline href="#fares" variant="fill" thickness={0.06} className="text-foreground">
          season passes
        </AnimatedUnderline>{" "}
        cover every route.
      </p>
    </div>
  );
}
