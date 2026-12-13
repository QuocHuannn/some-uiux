"use client";

import { SketchFrame } from "@/components/ui/some-uiux/hand-drawn-sketch/hand-drawn-sketch";

export const title = "Sketch frames";
export const flush = true;

const STEPS = [
  { n: "1", title: "Describe the job", text: "Say what the agent should do in plain words, with one or two examples of a good answer." },
  { n: "2", title: "Hand it the tools", text: "Connect search, your database or email. Each tool call is logged with its inputs and cost." },
  { n: "3", title: "Review the first runs", text: "Approve, correct or reject. Your notes become the eval set the next version must pass." },
];

export default function SketchFramesExample() {
  return (
    <div className="mx-auto grid max-w-4xl gap-6 px-6 py-10 sm:grid-cols-3 sm:px-8">
      {STEPS.map((s, i) => (
        <SketchFrame key={s.n} seed={i + 3} className="p-5">
          <span className="grid size-8 place-items-center rounded-full border-2 border-foreground/80 text-[14px] font-semibold">{s.n}</span>
          <h3 className="mt-3 text-[15px] font-semibold tracking-tight">{s.title}</h3>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{s.text}</p>
        </SketchFrame>
      ))}
    </div>
  );
}
