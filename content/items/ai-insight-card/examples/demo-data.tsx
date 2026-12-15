import type { Insight } from "@/components/ui/some-uiux/ai-insight-card/ai-insight-card";

/** Trial sign-ups for a note-taking app, 14 days. */
export const SIGNUPS = {
  title: "Trial sign-ups",
  period: "Mar 3 – Mar 16",
  value: 1842,
  previous: 1516,
  comparisonLabel: "vs the two weeks before",
  series: [104, 98, 112, 121, 109, 116, 152, 166, 128, 74, 131, 138, 144, 149],
  range: ["Mar 3", "Mar 16"] as [string, string],
  reference: { value: 108, label: "daily average of the two weeks before" },
};

export const SIGNUPS_INSIGHT: Insight = {
  segments: [
    { text: "Most of the lift came from the referral link added to the welcome email on Mar 9, which brought in about 212 extra trials. ", driver: "referral" },
    { text: "The weekend student discount added another 164, mostly from campus networks. ", driver: "student" },
    { text: "That would have been more if the phone sign-up form had not failed for six hours on Mar 12, costing roughly 50.", driver: "outage" },
  ],
  drivers: [
    { id: "referral", label: "Referral link in welcome email", detail: "Live since Mar 9", impact: 212, index: 7 },
    { id: "student", label: "Weekend student discount", detail: "Mar 9 and Mar 10", impact: 164, index: 6 },
    { id: "outage", label: "Phone sign-up form outage", detail: "Six hours on Mar 12", impact: -50, index: 9 },
  ],
};

export const SIGNUPS_ALT: Insight = {
  segments: [
    { text: "Two launches did most of the work: invites from the welcome email (+212) ", driver: "referral" },
    { text: "and the student weekend (+164). ", driver: "student" },
    { text: "A six-hour outage of the phone form took back about 50 trials on Mar 12.", driver: "outage" },
  ],
  drivers: SIGNUPS_INSIGHT.drivers,
};

/** Median first reply in a help desk, minutes: lower is better. */
export const REPLY = {
  title: "Median first reply",
  period: "This week",
  value: 47,
  previous: 31,
  comparisonLabel: "vs last week",
  series: [29, 33, 41, 58, 62, 51, 55],
  range: ["Monday", "Sunday"] as [string, string],
  reference: { value: 31, label: "last week's median" },
};

export const REPLY_INSIGHT: Insight = {
  segments: [
    { text: "Replies slowed after the shipping-delay notice on Thursday, when billing questions tripled. ", driver: "notice" },
    { text: "Two agents were out on Friday, ", driver: "staff" },
    { text: "and the new auto-triage rule sent fewer tickets to the wrong queue, which won back a few minutes.", driver: "triage" },
  ],
  drivers: [
    { id: "notice", label: "Shipping-delay notice", detail: "Billing questions up 3x", impact: 12, index: 3 },
    { id: "staff", label: "Two agents out", detail: "Friday shift", impact: 7, index: 4 },
    { id: "triage", label: "Auto-triage rule", detail: "Fewer misrouted tickets", impact: -3, index: 5 },
  ],
};

/** Long labels and five causes. */
export const LONG_INSIGHT: Insight = {
  segments: [
    { text: "Sign-ups rose across the board, but the clearest single cause is the redesigned pricing page that went live with a side-by-side plan comparison and an annual toggle defaulting to monthly. ", driver: "pricing" },
    { text: "Search traffic for the template gallery kept climbing. ", driver: "search" },
    { text: "A partner newsletter mention landed mid-week. ", driver: "partner" },
    { text: "Paid social was paused for budget review, ", driver: "paid" },
    { text: "and a broken redirect from the old blog domain lost a small number of visits.", driver: "redirect" },
  ],
  drivers: [
    { id: "pricing", label: "Redesigned pricing page with a side-by-side plan comparison and a monthly-first billing toggle", impact: 140, index: 8 },
    { id: "search", label: "Template gallery search traffic", impact: 96, index: 11 },
    { id: "partner", label: "Partner newsletter mention", impact: 61, index: 5 },
    { id: "paid", label: "Paid social paused", impact: -38, index: 2 },
    { id: "redirect", label: "Broken redirect from the old blog domain", impact: -12, index: 12 },
  ],
};

export const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
