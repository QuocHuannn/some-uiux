"use client";

import { Consequences } from "@/components/ui/some-uiux/consequences/consequences";

export const title = "Consequences";

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

/** What deleting a made-up studio project takes with it, and what it leaves alone. */
export default function ConsequencesExample() {
  return (
    <div className="mx-auto grid w-full max-w-[460px] px-4 py-10">
      <Consequences
        tone="destructive"
        subject="Mill House renovation"
        subjectDescription="Created by Ines Moreau · 214 files · last edited 3 days ago"
        title="Deleting this project removes"
        items={[
          { label: "Drawings and renders", count: 214, icon: <Icon d="M4 1.75h5l3 3v9.5H4zM9 1.75v3h3" />, description: "Moved to the trash for 30 days, then deleted for good." },
          { label: "Shared links", names: ["Client review", "Contractor set", "Planning portal", "Structural engineer", "Kitchen supplier"], icon: <Icon d="M6.5 9.5l3-3M5 7.5 3.75 8.75a2.5 2.5 0 0 0 3.5 3.5L8.5 11M7.5 5l1.25-1.25a2.5 2.5 0 0 1 3.5 3.5L11 8.5" />, description: "Anyone with these links loses access at once." },
          { label: "Comment threads", count: 58, names: ["Stair balustrade height", "Window reveal depth"], icon: <Icon d="M2.75 3.25h10.5v7.5H8l-3 2.5v-2.5H2.75z" /> },
          { label: "Project members", count: 6, icon: <Icon d="M6 7a2.25 2.25 0 1 0 0-4.5A2.25 2.25 0 0 0 6 7zM2 13.25c0-2.2 1.8-4 4-4s4 1.8 4 4M11 4.25a2 2 0 0 1 0 3.75M12.5 9.5c1 .5 1.5 1.75 1.5 3.25" />, description: "They keep their accounts; only this project goes." },
        ]}
        kept={[
          { label: "Invoices for this project", count: 12, description: "Kept in Billing for your records." },
          { label: "Templates made from it", names: ["Victorian terrace survey", "Loft conversion pack"] },
        ]}
      />
    </div>
  );
}
