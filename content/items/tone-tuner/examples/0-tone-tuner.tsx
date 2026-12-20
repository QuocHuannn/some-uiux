"use client";

import { useState } from "react";
import { ToneTuner, type ToneLevel, type ToneRequest } from "@/components/ui/some-uiux/tone-tuner/tone-tuner";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Tone Tuner";
export const flush = true;

/**
 * A stand-in for a model: the reply is built from pieces picked by the settings, after a short wait. A real app sends
 * request.instructions and request.draft to its model instead.
 */
const GREETING: Record<ToneLevel, string> = { 0: "Hi Halvard,", 1: "Hello Halvard,", 2: "Dear Mr. Moe," };
const OPENER: Record<string, Record<ToneLevel, string>> = {
  none: { 0: "Thanks for flagging the heating.", 1: "Thank you for letting us know about the heating.", 2: "Thank you for reporting the heating fault in flat 3B." },
  facts: { 0: "Quick update: the boiler gets fixed Thursday.", 1: "The boiler repair is booked for Thursday.", 2: "The repair of your boiler has been scheduled for Thursday." },
  apology: { 0: "Sorry the flat has been cold all week.", 1: "I'm sorry you've been without proper heating this week.", 2: "Please accept our apologies for the loss of heating this week." },
  cheer: { 0: "Good news on the heating front.", 1: "There's good news about your heating.", 2: "We are pleased to share good news about your heating." },
  book: { 0: "Here's where the heating repair stands.", 1: "Here is the status of the heating repair.", 2: "This message confirms the arrangements for the heating repair in flat 3B." },
};
const FACTS: Record<ToneLevel, Record<ToneLevel, string>> = {
  0: { 0: "Someone comes Thursday morning.", 1: "An engineer comes Thursday morning.", 2: "An engineer will visit on Thursday morning." },
  1: { 0: "Someone comes Thursday between 8 and 10 to swap the pressure valve.", 1: "An engineer comes on Thursday between 8 and 10 am to replace the pressure valve.", 2: "An engineer will visit on Thursday between 8 and 10 am to replace the pressure valve." },
  2: {
    0: "Someone comes Thursday between 8 and 10 to swap the pressure valve. The part came in yesterday and it takes about an hour. Grab two heaters from the caretaker till then.",
    1: "An engineer comes on Thursday between 8 and 10 am to replace the pressure valve. The part arrived yesterday, and the visit takes about an hour. Two heaters are waiting for you with the caretaker until then.",
    2: "An engineer will visit on Thursday between 8 and 10 am to replace the pressure valve. The part arrived yesterday, and the visit should take about an hour. In the meantime, two heaters are available from the caretaker.",
  },
};
const CLOSE: Record<ToneLevel, string> = { 0: "Shout if anything else comes up.", 1: "Let me know if anything else comes up.", 2: "Please do not hesitate to contact us should anything further arise." };
const SIGN: Record<ToneLevel, string> = { 0: "Cheers,\nPriya", 1: "Best,\nPriya", 2: "Kind regards,\nPriya Lund, Building management" };

const compose = (r: Pick<ToneRequest, "formality" | "detail" | "voice">) =>
  [GREETING[r.formality], `${OPENER[r.voice ?? "none"]![r.formality]} ${FACTS[r.detail][r.formality]}`, CLOSE[r.formality], SIGN[r.formality]].join("\n\n");

const DRAFT = compose({ formality: 1, detail: 1, voice: null });

export default function ToneTunerExample() {
  const [fails, setFails] = useState(false);
  return (
    <div className="flex justify-center px-4 py-10">
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Model">
            <Switch checked={fails} onCheckedChange={setFails} label="Times out" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
      <ToneTuner
        draft={DRAFT}
        recipient={{ name: "Halvard Moe", subject: "Re: Heating in flat 3B" }}
        redraft={(request, signal) =>
          new Promise<string>((resolve, reject) => {
            const t = setTimeout(() => (fails ? reject(new Error("The model took too long to answer.")) : resolve(compose(request))), 650);
            signal.addEventListener("abort", () => clearTimeout(t));
          })
        }
      />
    </div>
  );
}
