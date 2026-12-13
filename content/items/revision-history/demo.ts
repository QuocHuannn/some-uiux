import type { Revision } from "@/components/ui/some-uiux/blocks/content/revision-history-utils";

/** The fixed clock of the demo, so "Today 16:48" reads the same on every run. */
export const NOW = Date.UTC(2026, 10, 27, 17, 0, 0);
const at = (day: number, h: number, m: number) => Date.UTC(2026, 10, day, h, m, 0);

const INTRO = "Our harbour guide is out. It covers where to eat, where to stay and which ferries run all";
const SECOND = "The guide was written by people who live here. We checked every timetable twice, and added a map of the quiet beaches that locals use.";

export const REVISIONS: Revision[] = [
  { id: "r1", createdAt: at(26, 13, 0), author: "Mira Okafor", kind: "manual", label: "First draft", text: `Our harbour guide is coming. It covers where to eat and where to stay.\n\n${SECOND}\n\nWe will add the ferry times later.` },
  { id: "r2", createdAt: at(26, 15, 0), author: "Mira Okafor", kind: "autosave", text: `Our harbour guide is coming. It covers where to eat, where to stay and which ferries run.\n\n${SECOND}\n\nWe will add the ferry times later.` },
  { id: "r3", createdAt: at(27, 13, 40), author: "Tomas Reyes", kind: "manual", text: `${INTRO} summer.\n\n${SECOND}\n\nWe will update it each spring.` },
  { id: "r4", createdAt: at(27, 14, 0), author: "Tomas Reyes", kind: "autosave", text: `${INTRO} summer long.\n\n${SECOND}\n\nWe will update it each spring.` },
  { id: "r5", createdAt: at(27, 16, 20), author: "Mira Okafor", kind: "manual", label: "Final draft", text: `${INTRO} year round.\n\n${SECOND}\n\nWe will update it each spring.` },
  { id: "r6", createdAt: at(27, 16, 48), author: "Mira Okafor", kind: "autosave", text: `${INTRO} year.\n\n${SECOND}\n\nWe will update it each spring.` },
];

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
