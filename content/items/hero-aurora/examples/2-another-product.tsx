"use client";

import { HeroAurora, type HeroAuroraBudget, type HeroAuroraIncoming, type HeroAuroraInvoice, type HeroAuroraLabels } from "@/components/ui/some-uiux/hero-aurora/hero-aurora";

export const title = "Another product";
export const flush = true;

const TEAMS: HeroAuroraBudget[] = [
  { id: "rides", name: "Rides", color: "var(--chart-1)" },
  { id: "repairs", name: "Repairs", color: "var(--chart-2)" },
  { id: "money", name: "Refunds", color: "var(--chart-3)" },
];

const MESSAGES: HeroAuroraInvoice[] = [
  { id: "T-880", vendor: "Ines Carvalho", ref: "from the app", amount: "2 min", budget: "repairs", approver: "Tomasz", age: "3m", reasons: ["She sent a photo of a flat tyre", "The bike is 200 metres from the workshop"] },
  { id: "T-879", vendor: "Paul Achterberg", ref: "by email", amount: "4 min", budget: "money", approver: "", age: "9m", reasons: ["The dock was out of order for eleven minutes", "Under €5, so it was paid back at once"] },
  { id: "T-878", vendor: "Hana Sato", ref: "from the app", amount: "1 min", budget: "rides", approver: "", age: "14m", reasons: ["Asked where the nearest free dock is", "Answered with the map"] },
  { id: "T-877", vendor: "Dele Okafor", ref: "by phone", amount: "6 min", budget: "rides", approver: "Marta", age: "26m", reasons: ["Wants bikes for forty people in June", "Groups over ten go to a person"] },
  { id: "T-876", vendor: "Signe Holm", ref: "from the app", amount: "3 min", budget: "repairs", approver: "", age: "41m", reasons: ["The bell is missing", "On the list for tonight's round"] },
  { id: "T-875", vendor: "Rui Teixeira", ref: "by email", amount: "2 min", budget: "money", approver: "Marta", age: "1h", reasons: ["Charged twice for one ride", "The second charge has no ride behind it"] },
];

const ARRIVING: HeroAuroraIncoming[] = [
  { vendor: "Lotte Brandt", ref: "from the app", amount: "1 min", budget: "repairs", approver: "Tomasz", reasons: ["The brakes squeal, she says", "Same bike was reported on Tuesday"] },
  { vendor: "Amir Haddad", ref: "by phone", amount: "3 min", budget: "rides", approver: "", reasons: ["Forgot to lock the bike at the dock", "Locked from here, and told him so"] },
];

const LABELS: Partial<HeroAuroraLabels> = {
  window: "{product} messages, sample",
  list: "Messages",
  counter: "sorted today",
  status: "Answering now",
  reading: "Reading the message…",
  matching: "Finding who",
  noPo: "",
  reasons: "Why it went there",
  next: "{approver} takes it from here",
  detail: "Message from {vendor}",
  arrived: "New message from {vendor}, reading.",
  booked: "The message from {vendor} went to {budget}.",
};

/** The same window for a product with no invoices in it: every word in it is a prop. */
export default function HeroAuroraAnotherProductExample() {
  return (
    <HeroAurora
      as="h2"
      title="Every rider gets an answer"
      description="Spokely reads what riders write, sorts it, and answers what it can. The rest reaches the right person with the reason beside it."
      startLabel="See it with your messages"
      startHref="#start"
      sampleLabel="Send a message"
      shortcut="m"
      footnote="For bike shares of any size."
      product="Spokely"
      workspace="Porto Bikes"
      menu={[{ label: "New" }, { label: "With a person", count: 3 }, { label: "Answered" }, { label: "Riders" }]}
      labels={LABELS}
      budgets={TEAMS}
      invoices={MESSAGES}
      incoming={ARRIVING}
      bookedToday={212}
    />
  );
}
