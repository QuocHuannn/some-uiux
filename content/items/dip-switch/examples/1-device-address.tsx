"use client";

import { useState } from "react";
import { DipSwitch, dipNumber } from "@/components/ui/some-uiux/dip-switch/dip-switch";

export const title = "Sensor address with a locked bit";

const BITS = [
  { value: "a0", label: "Address bit 0" },
  { value: "a1", label: "Address bit 1" },
  { value: "a2", label: "Address bit 2" },
  { value: "a3", label: "Address bit 3" },
  { value: "a4", label: "Address bit 4" },
  { value: "a5", label: "Address bit 5" },
  { value: "a6", label: "Address bit 6" },
  { value: "base", label: "Reserved by the bus", disabled: true },
];

/** Addresses other nodes on this bus already answer to. */
const TAKEN = new Set([0x12, 0x2c, 0x40]);

export default function DeviceAddressExample() {
  const [on, setOn] = useState<string[]>(["a0", "a2", "a3"]);
  const address = dipNumber(BITS, on);
  const clash = TAKEN.has(address);
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-14">
      <section aria-labelledby="dip-node" className="grid w-full max-w-md gap-4 rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
        <div>
          <h3 id="dip-node" className="text-[14px] font-medium">
            Greenhouse humidity node
          </h3>
          <p className="text-[12.5px] text-muted-foreground">Set the address before you plug it into the bus. Switch 8 is fixed at the factory.</p>
        </div>
        <DipSwitch label="Node address" switches={BITS} value={on} onValueChange={setOn} groupSize={4} readout="hex" readoutLabel="Address" tone="black" legend={false} />
        <p role="status" className={clash ? "text-[13px] text-amber-700 dark:text-amber-400" : "text-[13px] text-muted-foreground"}>
          {address === 0 ? "Address 0 is the broadcast address. Pick another." : clash ? `Another node already answers to 0x${address.toString(16).toUpperCase()}.` : "Free on this bus."}
        </p>
      </section>
    </div>
  );
}
