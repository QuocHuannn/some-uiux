"use client";

import { TokenAlternatives, type AnswerPiece, type TokenSlot } from "@/components/ui/some-uiux/token-alternatives/token-alternatives";

export const title = "Token Alternatives";

const SLOTS: TokenSlot[] = [
  { id: "greet", options: [{ text: "Sure", p: 0.58 }, { text: "Yes", p: 0.23 }, { text: "Good call", p: 0.12 }] },
  { id: "day", options: [{ text: "Thursday", p: 0.41 }, { text: "Friday", p: 0.34 }, { text: "next Monday", p: 0.17 }] },
  { id: "time", options: [{ text: "2pm", p: 0.38 }, { text: "10am", p: 0.31 }, { text: "after lunch", p: 0.22 }] },
  { id: "length", options: [{ text: "30 minutes", p: 0.52 }, { text: "an hour", p: 0.29 }, { text: "15 minutes", p: 0.13 }] },
];

const DAY_REASON: Record<string, string> = {
  Friday: " since the build lands Thursday night.",
  "next Monday": ", so we get the weekend to fix the last bugs.",
};

/** A stand-in for asking the model to continue from the picked words; a real one would stream from your API. */
function compose(c: Record<string, string>): Promise<AnswerPiece[]> {
  const { promise, resolve } = Promise.withResolvers<AnswerPiece[]>();
  setTimeout(
    () =>
      resolve([
        { slot: "greet" },
        ", ",
        { slot: "day" },
        " works better for me",
        DAY_REASON[c.day ?? ""] ?? ", and it gives design a day to finish the ",
        ...(DAY_REASON[c.day ?? ""] ? [] : [{ text: "flows", p: 0.71 }, "."]),
        " Want to do ",
        { slot: "time" },
        c.time === "after lunch" ? " when everyone is back" : "",
        "? Let’s keep it to ",
        { slot: "length" },
        c.length === "15 minutes" ? " and only go through the " : " and walk through the launch ",
        c.length === "15 minutes" ? { text: "blockers", p: 0.6 } : { text: "checklist", p: 0.57 },
        " together.",
      ]),
    280,
  );
  return promise;
}

export default function Example() {
  return (
    <div className="mx-auto flex w-full justify-center px-0 py-8">
      <TokenAlternatives prompt="Sam wants to push the launch review. Can you draft a quick reply?" slots={SLOTS} compose={compose} />
    </div>
  );
}
