"use client";

import { useState } from "react";
import { RibbonButton, type RibbonButtonStatus } from "@/components/ui/some-uiux/ribbon-button/ribbon-button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";

export const title = "Refused until everything is ready";
export const flush = true;

const STEPS = ["Prices checked", "Photos in place", "Opening hours set"];

export default function OpenTheDoorsExample() {
  const [ready, setReady] = useState([true, true, false]);
  const [status, setStatus] = useState<RibbonButtonStatus>("idle");
  const left = ready.filter((r) => !r).length;
  return (
    <div className="mx-auto grid w-full max-w-[380px] gap-5 px-5 py-8 sm:py-10">
      <div>
        <h3 className="text-[17px] font-semibold tracking-[-0.015em]">Opening day</h3>
        <ul className="mt-3 grid gap-2.5">
          {STEPS.map((step, i) => (
            <li key={step}>
              <Checkbox
                label={step}
                checked={ready[i]}
                onChange={(e) => {
                  const on = e.target.checked;
                  setReady(ready.map((r, j) => (j === i ? on : r)));
                  setStatus("idle");
                }}
              />
            </li>
          ))}
        </ul>
      </div>
      <RibbonButton
        className="max-w-none"
        status={status}
        error={`Not yet: ${left} ${left === 1 ? "thing" : "things"} left above.`}
        doneLabel="The shop is open"
        onFinish={() => setStatus(left ? "error" : "done")}
      >
        Open the shop
      </RibbonButton>
    </div>
  );
}
