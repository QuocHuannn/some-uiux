import type { TimelineEvent } from "@/components/ui/some-uiux/blocks/crm/record-timeline";

export const TODAY = "2026-11-20";

export const EVENTS: TimelineEvent[] = [
  {
    id: "e1",
    kind: "email",
    at: "2026-11-20T09:10:00Z",
    title: "Re: Renewal terms for next year",
    author: "Maya Okafor",
    detail: "Received",
    body: "Thanks for the revised quote. Finance would like to move from monthly to annual billing and asks whether the discount we discussed still applies if we add six more seats in January. They also need the security questionnaire answered before the 28th, so please send it over when you can. I will be out on Friday, but Daniel on my team can answer anything about the seat count in the meantime.",
  },
  { id: "n1", kind: "note", at: "2026-11-20T08:30:00Z", title: "Prep for the renewal call", author: "Theo Lindqvist", body: "Annual billing is fine. The extra seats can keep the discount if signed together." },
  { id: "c1", kind: "call", at: "2026-11-19T15:00:00Z", title: "Pricing call with Maya", author: "Theo Lindqvist", detail: "32 min", body: "Walked through the three seat tiers. She wants a written quote with annual billing." },
  { id: "s1", kind: "stage", at: "2026-11-19T10:00:00Z", title: "Stage changed", author: "Theo Lindqvist", from: "Proposal", to: "Negotiation" },
  { id: "m1", kind: "meeting", at: "2026-11-14T14:00:00Z", title: "Product walkthrough", author: "Sana Whitfield", detail: "3 attendees", body: "Showed the reporting views. Questions about export formats." },
  { id: "e2", kind: "email", at: "2026-11-10T11:20:00Z", title: "Proposal for Harbor Lane Studio", author: "Theo Lindqvist", detail: "Sent" },
  { id: "s2", kind: "stage", at: "2026-11-03T09:00:00Z", title: "Stage changed", from: "Qualified", to: "Proposal" },
];
