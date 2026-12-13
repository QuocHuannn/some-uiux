"use client";

import { CaseStudy } from "@/components/ui/some-uiux/case-studies/case-studies";
import { STORIES } from "./_data";

export const title = "Story page";
export const flush = true;

export default function CaseStudyExample() {
  return (
    <CaseStudy
      story={STORIES[0]}
      back={{ label: "All stories", href: "#stories" }}
      action={{ label: "Talk to our team", href: "#contact" }}
      facts={[
        { label: "Company size", value: "2,400 staff, 40 clinics" },
        { label: "Region", value: "United States (Midwest)" },
        { label: "Team", value: "Patient experience" },
        { label: "Used", value: "Agents, Approvals, Audit log" },
        { label: "Live in", value: "6 weeks" },
      ]}
      sections={[
        {
          title: "The challenge",
          body: (
            <>
              <p>Patients sent 18,000 portal messages a month. Most asked about parking, refills or test results that were already in the record, but each one waited in the same queue as the urgent ones.</p>
              <p>Nurses spent the first two hours of every shift sorting. Replies took nine hours at the median, and longer on Mondays.</p>
            </>
          ),
        },
        {
          title: "What they built",
          body: (
            <>
              <p>The team gave an agent read access to scheduling, the pharmacy queue and the patient handbook, and a hard rule: anything that reads as clinical goes to a nurse with a drafted summary.</p>
              <ul>
                <li>An intake agent that answers logistics and refill status on its own.</li>
                <li>A handoff step that drafts a summary and routes it to the right clinic.</li>
                <li>A weekly review of 200 sampled replies, scored by two nurses.</li>
              </ul>
            </>
          ),
        },
        {
          title: "Results",
          body: (
            <p>
              Within 90 days, <strong>62% of messages were resolved without a handoff</strong>, the median reply fell to under two minutes, and nurses got their first two hours back. The weekly review has not found an unreviewed clinical answer.
            </p>
          ),
        },
      ]}
    />
  );
}
