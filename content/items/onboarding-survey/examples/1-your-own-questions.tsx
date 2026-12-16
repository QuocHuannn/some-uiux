"use client";

import { useRef, useState } from "react";
import { Bike, Car, Footprints, Hammer, Leaf, Sprout, TrainFront, Users } from "lucide-react";
import { OnboardingSurvey, type SurveyAnswers, type SurveyQuestion } from "@/components/ui/some-uiux/onboarding-survey/onboarding-survey";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own questions";

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => (clearTimeout(t), reject(new DOMException("Aborted", "AbortError"))));
  });

const glyph = (G: typeof Leaf) => <G className="size-4" strokeWidth={1.75} />;

// Common Ground, a fictional allotment society, matches new members to a plot.
const QUESTIONS: SurveyQuestion[] = [
  {
    id: "grow",
    title: "What would you like to grow first?",
    summary: "First crop",
    options: [
      { value: "veg", label: "Vegetables", detail: "Beds near the water tap", icon: glyph(Sprout) },
      { value: "flowers", label: "Cut flowers", detail: "Sunny south edge", icon: glyph(Leaf) },
    ],
  },
  {
    id: "time",
    title: "How much time can you give it?",
    note: "Be honest, plots can be shared.",
    summary: "Time",
    options: [
      { value: "solo", label: "A few hours a week", detail: "A plot of your own", icon: glyph(Hammer) },
      { value: "shared", label: "An hour or two", detail: "Half a plot with a partner", icon: glyph(Users) },
    ],
  },
  {
    id: "travel",
    title: "How will you get to the site?",
    summary: "Getting there",
    options: [
      { value: "walk", label: "On foot", icon: glyph(Footprints) },
      { value: "bike", label: "By bike", icon: glyph(Bike) },
      { value: "bus", label: "Bus or tram", icon: glyph(TrainFront) },
      { value: "car", label: "By car", detail: "Parking is limited", icon: glyph(Car) },
    ],
  },
];

export default function OnboardingSurveyOwnQuestions() {
  const [log, setLog] = useState<string[]>([]);
  const tries = useRef(0);

  const prepare = async (answers: SurveyAnswers, signal: AbortSignal) => {
    await sleep(1600, signal);
    tries.current += 1;
    if (tries.current === 1) throw new Error("The plot map is being edited by the committee. Try again.");
  };

  return (
    <>
      <OnboardingSurvey
        className="mx-auto"
        questions={QUESTIONS}
        checklist={(a) => [a.grow === "flowers" ? "Finding a sunny plot" : "Finding a plot near water", a.time === "shared" ? "Pairing you with a plot partner" : "Holding a full plot", "Booking your welcome walk"]}
        onPick={(id, value) => setLog((l) => [`${id} = ${value ?? "skipped"}`, ...l].slice(0, 4))}
        onPrepare={prepare}
        onDone={() => sleep(900)}
        summaryTitle="Your plot request"
        summaryText="The committee reads these. Change anything before you send it."
        doneLabel="Send request"
        aria-label="Join Common Ground"
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="onPick">
            <span className="text-[12.5px] text-muted-foreground tabular-nums">{log.length ? log.join(" · ") : "nothing yet; the first setup fails on purpose"}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
