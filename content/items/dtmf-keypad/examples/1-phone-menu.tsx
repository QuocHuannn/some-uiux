"use client";

import { useEffect, useRef, useState } from "react";
import { DtmfKeypad, type DtmfKey } from "@/components/ui/some-uiux/dtmf-keypad/dtmf-keypad";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "In a phone menu";

type Step = "menu" | "pin" | "done" | "person";
const PROMPT: Record<Step, string> = {
  menu: "Press 1 for billing, 2 to track an order, or 0 to talk to a person.",
  pin: "Billing. Enter your four-digit account PIN, then press pound.",
  done: "Thanks. Your balance is $42.18, due on March 3. Press star for the menu.",
  person: "Connecting you to a person. The wait is about two minutes.",
};

/** A phone menu an agent dials into: each key is sent as it is pressed, and the menu answers. */
export default function PhoneMenuExample() {
  const [step, setStep] = useState<Step>("menu");
  const [pin, setPin] = useState("");
  const [lines, setLines] = useState<{ who: "Menu" | "You"; text: string }[]>([{ who: "Menu", text: PROMPT.menu }]);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [lines]);

  const say = (who: "Menu" | "You", text: string) => setLines((l) => [...l, { who, text }].slice(-30));
  const go = (next: Step) => {
    setPin("");
    setStep(next);
    say("Menu", PROMPT[next]);
  };

  const onPress = (key: DtmfKey) => {
    say("You", key === "#" ? "Pound" : key === "*" ? "Star" : key);
    if (step === "menu") {
      if (key === "1") go("pin");
      else if (key === "2") say("Menu", "Order tracking is closed tonight. Press 1 for billing or 0 for a person.");
      else if (key === "0") go("person");
      else say("Menu", "Sorry, that is not an option. " + PROMPT.menu);
    } else if (step === "pin") {
      if (key === "#") {
        if (pin.length === 4) go("done");
        else {
          setPin("");
          say("Menu", "That PIN has four digits. Please enter it again, then press pound.");
        }
      } else if (key === "*") {
        setPin("");
        go("menu");
      } else setPin((p) => (p + key).slice(0, 8));
    } else if (key === "*") go("menu");
  };

  return (
    <div className="flex justify-center px-4 py-10">
      <div className="grid w-full max-w-2xl gap-4 rounded-2xl border bg-card p-4 sm:grid-cols-[1fr_auto] sm:p-5">
        <section aria-labelledby="menu-title" className="flex min-w-0 flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h3 id="menu-title" className="text-[14px] font-medium">
              Support line
            </h3>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => {
                setPin("");
                setStep("menu");
                setLines([{ who: "Menu", text: PROMPT.menu }]);
              }}
            >
              Call again
            </Button>
          </div>
          <ol ref={list} aria-live="polite" className="flex max-h-64 min-h-40 flex-col gap-2 overflow-y-auto">
            {lines.map((l, i) => (
              <li key={i} className={l.who === "You" ? "self-end rounded-[10px] bg-muted px-2.5 py-1 text-[12.5px] font-medium tabular-nums" : "max-w-[34ch] text-[13px] text-foreground"}>
                {l.who === "Menu" ? <span className="text-muted-foreground">Menu: </span> : <span className="sr-only">You pressed </span>}
                {l.text}
              </li>
            ))}
          </ol>
          {step === "pin" && <p className="text-[12px] text-muted-foreground">PIN digits entered: {pin.length}</p>}
        </section>
        <DtmfKeypad mode="immediate" size="sm" onPress={onPress} disabled={step === "person"} className="mx-auto sm:w-60" />
      </div>
    </div>
  );
}
