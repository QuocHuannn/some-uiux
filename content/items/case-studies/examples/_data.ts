import type { CaseStudyStory } from "@/components/ui/some-uiux/case-studies/case-studies";

/** Invented customers: no real brands, every mark is a neutral monogram. */
export const STORIES: CaseStudyStory[] = [
  {
    id: "larkhollow-health",
    customer: "Larkhollow Health",
    industry: "Healthcare",
    title: "Triage agents answer patient messages in under two minutes",
    summary: "A 40-clinic network moved first-line patient questions to agents that hand anything clinical to a nurse.",
    metrics: [
      { value: "1m 48s", label: "median first reply", detail: "down from 9 hours" },
      { value: "62%", label: "resolved without a handoff", detail: "first 90 days" },
      { value: "0", label: "clinical answers sent unreviewed", detail: "every one goes to a nurse" },
    ],
    quote: { text: "The agent knows what it isn't allowed to answer. That's what got our medical director to say yes.", name: "Dana Whitlock", role: "VP Patient Experience", avatar: "/demo/avatars/ana-costa.svg" },
    href: "#stories/larkhollow-health",
  },
  {
    id: "vellumyard-freight",
    customer: "Vellumyard Freight",
    industry: "Logistics",
    title: "Exception handling went from a 12-person queue to three reviewers",
    summary: "Agents read carrier emails, match them to shipments and draft the fix; people approve the ones that cost money.",
    metrics: [
      { value: "4.1x", label: "exceptions closed per reviewer", detail: "after the queue went from 12 people to 3" },
      { value: "$1.3M", label: "detention fees avoided", detail: "in the first year" },
    ],
    quote: { text: "We stopped hiring for the queue and started hiring for the hard cases.", name: "Marcus Oyelaran", role: "Director of Operations", avatar: "/demo/avatars/jonah-feld.svg" },
    href: "#stories/vellumyard-freight",
  },
  {
    id: "ledgerly",
    customer: "Ledgerly",
    industry: "Fintech",
    title: "Month-end close is two days shorter with reconciliation agents",
    summary: "Agents match 98% of transactions overnight and leave a written trail for every one they can't.",
    metrics: [
      { value: "2 days", label: "faster month-end close" },
      { value: "98.4%", label: "transactions matched overnight" },
    ],
    quote: { text: "Auditors asked for the agent's notes by name. That has never happened with a tool before.", name: "Priya Raman", role: "Controller", avatar: "/demo/avatars/aiko-tanaka.svg" },
    href: "#stories/ledgerly",
  },
  {
    id: "quillstack",
    customer: "Quillstack",
    industry: "Developer tools",
    title: "Support engineers close tickets with the trace already attached",
    summary: "Agents reproduce the bug from the ticket, attach the failing run and suggest the fix before a person opens it.",
    metrics: [{ value: "37%", label: "less time per ticket", detail: "across 6,200 tickets" }],
    href: "#stories/quillstack",
  },
  {
    id: "harbor-insurance",
    customer: "Harbor Mutual",
    industry: "Insurance",
    title: "Claims intake reads 30-page reports in seconds, with citations",
    metrics: [{ value: "11x", label: "faster claim intake" }],
    href: "#stories/harbor-mutual",
  },
  {
    id: "fernway",
    customer: "Fernway Clinics",
    industry: "Healthcare",
    title: "Referral letters are drafted before the visit ends",
    metrics: [{ value: "26 min", label: "saved per clinician per day" }],
  },
];
