import type { TldrArticle, TldrRequest, TldrTakeaway } from "@/components/ui/some-uiux/tldr-toggle/tldr-toggle";

export const FERRY_POST: TldrArticle = {
  title: "One winter of running a ferry at 11 at night",
  source: { name: "Harbor Line field notes" },
  author: { name: "Teodora Vass" },
  date: "Feb 3, 2027",
  paragraphs: [
    {
      id: "before",
      text: "Until last October the final boat across the bay left at 9:40, and anyone on a late shift took two buses and a long walk around the water. Riders had asked for a later sailing for years. Our question was whether enough of them would use it in the dark, through a winter, to pay for a crew.",
    },
    {
      id: "trial",
      text: "We ran it as a trial: one extra crossing at 11:05 from the city pier, back at 11:40, from November to the end of February. The smaller of our two boats took the route so the morning timetable stayed untouched, and three deckhands volunteered for a rota of four nights each.",
    },
    {
      id: "riders",
      text: "Ridership started slow. The first week averaged 23 passengers a night, mostly hospital and kitchen staff who heard about it from colleagues. By January the average was 71, and on two Friday nights the boat had to turn people away at the gangway.",
    },
    {
      id: "trouble",
      text: "Not everything worked. Fog cancelled nine crossings, and we found out too late that cancellation texts only reached people subscribed to the morning service. The ticket machine on the city pier also shut at ten, so most riders paid on board, which added about four minutes to every departure.",
    },
    {
      id: "money",
      text: "Fares covered 62 percent of crew and fuel over the whole trial, against a target of half. The transport committee has read the figures and will fund the 11:05 sailing for two more years from April. Before then we will start one alert list for late services, keep the pier machine open until midnight and try a second Friday crossing at 12:20.",
    },
  ],
};

/** Sentences for the TL;DR, most important first; a level takes as many as fit its word budget. */
const BRIEF = [
  "A trial ferry at 11:05 pm ran across the bay all winter, on the smaller boat so mornings stayed the same.",
  "Nightly riders climbed from 23 to 71, and two Friday sailings were full.",
  "Fares paid 62 percent of running costs, above the 50 percent goal, so the committee funded it for two more years.",
  "Fog cancelled nine trips, and alerts and an early-closing ticket machine caused avoidable trouble.",
  "Next come a single late alert list, a machine open until midnight and a 12:20 Friday test.",
  "Before this, late workers faced two buses and a walk after the 9:40 boat.",
];

const TAKEAWAYS: TldrTakeaway[] = [
  { source: "riders", text: "Riders tripled: 23 a night in the first week, 71 by January." },
  { source: "money", text: "Fares covered 62 percent of crew and fuel, beating the 50 percent goal." },
  { source: "money", text: "The 11:05 sailing is funded for two more years from April." },
  { source: "trouble", text: "Fog cancelled nine trips, and cancellation texts missed late riders." },
  { source: "trial", text: "Running it on the smaller boat left the morning timetable alone." },
  { source: "trouble", text: "Paying on board added about four minutes to each departure." },
];

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

const words = (s: string) => s.split(/\s+/).length;

/**
 * A stand-in model for the demo: written answers for the ferry post, streamed a few words at a time after a short
 * pause. Nothing is sent. `fail` makes this call fail after the pause.
 */
export async function* demoSummarize({ mode, words: budget, count, signal }: TldrRequest, fail = false): AsyncGenerator<string | TldrTakeaway> {
  await wait(650, signal);
  if (fail) throw new Error("The model timed out after 20 seconds.");
  if (mode === "takeaways") {
    for (const t of TAKEAWAYS.slice(0, count)) {
      yield { source: t.source, text: "" };
      for (const part of t.text.match(/\S+\s*/g) ?? []) {
        await wait(18, signal);
        yield part;
      }
    }
    return;
  }
  const picked: string[] = [];
  let total = 0;
  for (const s of BRIEF) {
    if (picked.length && total + words(s) > budget) continue;
    picked.push(s);
    total += words(s);
  }
  for (const part of picked.join(" ").match(/\S+\s*/g) ?? []) {
    await wait(18, signal);
    yield part;
  }
}
