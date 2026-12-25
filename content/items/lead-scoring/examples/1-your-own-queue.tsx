"use client";

import { useEffect, useState } from "react";
import { LeadScoring, type Lead, type LeadSort } from "@/components/ui/some-uiux/lead-scoring/lead-scoring";
import { SAMPLE_LEADS } from "@/components/ui/some-uiux/lead-scoring/lead-scoring-data";

export const title = "Your own queue";

/** Sends after a pause; Northbank Clinics fails once to show Retry. */
const failed = new Set<string>();
function sendLead(lead: Lead, _destination: string, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const timer = setTimeout(() => {
    if (lead.id === "jonas" && !failed.has(lead.id)) {
      failed.add(lead.id);
      reject(new Error("The CRM rejected a duplicate email."));
    } else resolve();
  }, 700);
  signal.addEventListener("abort", () => {
    clearTimeout(timer);
    reject(signal.reason);
  });
  return promise;
}

export default function YourOwnQueueExample() {
  const [sort, setSort] = useState<LeadSort>("score");
  const [leads, setLeads] = useState<Lead[]>(SAMPLE_LEADS.slice(0, 4).map((l) => ({ ...l })));
  const [scoring, setScoring] = useState(false);
  // A pretend rescore: mark the leads as scoring, then bump one score.
  useEffect(() => {
    if (!scoring) return;
    const timer = setTimeout(() => {
      setLeads((list) => list.map((l) => ({ ...l, pending: false, score: l.id === "tom" ? 95 : l.score })));
      setScoring(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, [scoring]);
  return (
    <div className="mx-auto w-full max-w-[640px] space-y-3">
      <LeadScoring
        model={{ name: "Lumen 4 Pro" }}
        leads={leads}
        title="Trial sign-ups"
        sort={sort}
        onSortChange={setSort}
        destinations={[{ id: "crm", label: "CRM", action: "Create contact", doneLabel: "The CRM has a new contact" }]}
        onSend={sendLead}
        onRescore={() => {
          setLeads((list) => list.map((l) => ({ ...l, pending: true })));
          setScoring(true);
        }}
        defaultExpandedId="jonas"
      />
      <p className="text-center text-[12.5px] text-muted-foreground">
        Sorted by {sort === "score" ? "fit" : "arrival"}.
      </p>
    </div>
  );
}
