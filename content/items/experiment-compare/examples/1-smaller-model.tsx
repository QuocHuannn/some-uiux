"use client";

import { ExperimentCompare } from "@/components/ui/some-uiux/experiment-compare/experiment-compare";
import { CASES, METRICS, RUNS } from "../demo";

export const title = "Smaller model against the baseline";

export default function SmallerModel() {
  return <ExperimentCompare title="Support reply" runs={RUNS} cases={CASES} metrics={METRICS} defaultBaseline="run-46" defaultCompared={["run-49"]} />;
}
