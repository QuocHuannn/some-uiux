"use client";

import { ComparePage, type CompareGroup } from "@/components/ui/some-uiux/compare-page/compare-page";

export const title = "Compare page";
export const flush = true;

/** A generic alternative on purpose: never name a real competitor in demo data. */
const GROUPS: CompareGroup[] = [
  {
    name: "Agents",
    rows: [
      { feature: "Visual agent builder", values: [true, true] },
      { feature: "Human approval steps", values: [true, { value: "partial", note: "Approvals only by email, not in chat or the app." }] },
      { feature: "Replay a run from any step", values: [true, false] },
      { feature: "Agents per workspace", values: ["Unlimited", { value: "25", note: "Raised to 100 on the top plan." }] },
    ],
  },
  {
    name: "Models",
    rows: [
      { feature: "Models available", values: ["40+ from 9 providers", "6 from 1 provider"] },
      { feature: "Bring your own key", values: [true, true] },
      { feature: "Automatic fallback on errors", values: [true, false] },
    ],
  },
  {
    name: "Security",
    rows: [
      { feature: "SSO and SCIM", values: [{ value: true, note: "SSO on Team, SCIM on Enterprise." }, { value: "Add-on", note: "Sold separately at $4 per seat per month." }] },
      { feature: "EU data residency", values: [true, false] },
      { feature: "Audit log retention", values: ["7 years", "90 days"] },
    ],
  },
  {
    name: "Pricing",
    rows: [
      { feature: "Free plan", values: [true, true] },
      { feature: "Billed by", values: ["Usage, per run", "Seat, per month"] },
    ],
  },
];

export default function ComparePageExample() {
  return (
    <ComparePage
      eyebrow="Compare"
      title="Corvalyn vs a typical agent platform"
      lead="Both build agents. Here is where they differ once those agents run on real work."
      columns={[{ name: "Corvalyn", ours: true }, { name: "Typical platform" }]}
      groups={GROUPS}
      footnote="Compared against public docs and pricing pages on 1 December 2026. Spot something out of date? Tell us."
      reasons={[
        { title: "Runs you can replay", description: "Step back to any point in a failed run, change the input and run it forward again." },
        { title: "Any model, one bill", description: "Switch providers per agent without new contracts, keys or code." },
        { title: "Approvals where people are", description: "Approve a risky step in chat, the app or email, with the context attached." },
        { title: "Priced by the work done", description: "Pay per run, not per seat, so the whole team can watch without a license." },
      ]}
      migration={[
        { title: "Export your agents", description: "Download them as JSON from the other platform's settings. Takes a minute." },
        { title: "Import and map tools", description: "We read the export, recreate each agent and match its tools to our connectors." },
        { title: "Run both side by side", description: "Shadow mode sends the same inputs to both and shows where the answers differ." },
        { title: "Switch over", description: "Flip traffic when the results match. Most teams are done in a week." },
      ]}
      action={{ label: "Book a migration call", href: "#contact" }}
      secondaryAction={{ label: "Read the migration guide", href: "#docs/migrate" }}
    />
  );
}
