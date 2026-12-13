import type { ReplayRun } from "@/components/ui/some-uiux/run-replay-stage/run-replay-stage";

/** The run's clock: any epoch ms. */
const T = 1_767_000_000_000;
const s = (sec: number) => T + sec * 1000;

export const RUN: ReplayRun = {
  prompt: "Why did checkout conversion drop on Tuesday?",
  actors: [
    { id: "you", type: "human", label: "You" },
    { id: "analyst", type: "agent", label: "Analyst", model: "Atlas Max 5", root: true },
    { id: "events", type: "agent", label: "Events", model: "Atlas Mini 5" },
    { id: "warehouse", type: "tool", label: "warehouse.sql" },
    { id: "flags", type: "agent", label: "Flags", model: "Atlas Mini 5" },
    { id: "history", type: "tool", label: "flags.history" },
    { id: "rollout", type: "tool", label: "flags.rollout" },
  ],
  spans: [
    { id: "ask-events", from: "analyst", to: "events", startedAt: s(0), endedAt: s(14), outcome: "success", summary: "Split the drop by step" },
    { id: "funnel", from: "events", to: "warehouse", startedAt: s(1), endedAt: s(8), outcome: "success", summary: "Funnel by step, Mon to Wed", found: { title: "Funnel by step, Mon to Wed", text: "address step -31%, cart -1%" } },
    { id: "ask-flags", from: "analyst", to: "flags", startedAt: s(15), endedAt: s(27), outcome: "success", summary: "What changed on the address step" },
    { id: "history", from: "flags", to: "history", startedAt: s(16), endedAt: s(19), outcome: "success", summary: "Flags changed Tuesday", found: { title: "Flags changed Tuesday", text: "new-address-form went to 100% at 09:12" } },
    { id: "errors", from: "events", to: "warehouse", startedAt: s(17), endedAt: s(26), outcome: "success", summary: "Postcode errors by hour", found: { title: "Postcode errors by hour", text: "rejected postcodes rose from 0.4% to 18% at 09:12" } },
    { id: "rollback", from: "analyst", to: "rollout", startedAt: s(38), endedAt: s(52), outcome: "success", summary: "new-address-form to 0%" },
  ],
  approval: {
    actor: "analyst",
    at: s(33),
    title: "Turn off new-address-form for all traffic",
    detail: "$ flags rollout new-address-form --percent 0\nWhy: it rejects valid postcodes for 18% of sessions.",
    decidedAt: s(37),
    decision: "approved",
  },
  answer: {
    at: s(55),
    text: "The drop is the new address form. Since 09:12 on Tuesday it rejected valid postcodes in 18% of sessions, and the address step fell 31%. I turned the flag off at 0:52; conversion is back to 3.4% in the last hour.",
  },
  chart: {
    label: "Checkout conversion by day, percent",
    x: "day",
    series: [{ key: "conversion", label: "Conversion" }],
    data: [
      { day: "Sat", conversion: 3.5 },
      { day: "Sun", conversion: 3.6 },
      { day: "Mon", conversion: 3.4 },
      { day: "Tue", conversion: 2.3 },
      { day: "Wed", conversion: 2.4 },
      { day: "Now", conversion: 3.4 },
    ],
    landsWithAnswer: 1,
  },
  denied: {
    skip: ["rollback"],
    answer: "The drop is the new address form. Since 09:12 on Tuesday it rejected valid postcodes in 18% of sessions, and the address step fell 31%. You kept the flag on, so conversion is still 2.4% in the last hour.",
    chart: {
      data: [
        { day: "Sat", conversion: 3.5 },
        { day: "Sun", conversion: 3.6 },
        { day: "Mon", conversion: 3.4 },
        { day: "Tue", conversion: 2.3 },
        { day: "Wed", conversion: 2.4 },
        { day: "Now", conversion: 2.4 },
      ],
    },
  },
};
