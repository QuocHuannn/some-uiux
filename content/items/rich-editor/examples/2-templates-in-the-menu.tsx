"use client";

import { RichEditor, type RichSlashItem } from "@/components/ui/some-uiux/rich-editor/rich-editor";

export const title = "Templates in the / menu";

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const today = () => new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

const slashItems: RichSlashItem[] = [
  {
    id: "meeting",
    label: "Meeting notes",
    keywords: ["sync", "standup", "minutes"],
    group: "Templates",
    icon: <svg {...S}><rect x="2.5" y="3" width="11" height="10.5" rx="1.5" /><path d="M2.5 6.5h11M5.5 1.75v2.5M10.5 1.75v2.5" /></svg>,
    run: (editor) => editor.chain().focus().insertContent("## Weekly sync\n\n**Attendees:** \n\n### Decisions\n\n- \n\n### Action items\n\n- [ ] ", { contentType: "markdown" } as never).run(),
  },
  {
    id: "incident",
    label: "Incident review",
    keywords: ["postmortem", "outage"],
    group: "Templates",
    icon: <svg {...S}><path d="M8 6v3M8 11.1v.05M7.1 2.6 1.9 11.6a1.04 1.04 0 0 0 .9 1.56h10.4a1.04 1.04 0 0 0 .9-1.56L8.9 2.6a1.04 1.04 0 0 0-1.8 0Z" /></svg>,
    run: (editor) => editor.chain().focus().insertContent("## Incident review\n\n**Impact:** \n\n**Timeline:**\n\n1. \n\n> [!NOTE]\n> Blameless: say what happened, not who.", { contentType: "markdown" } as never).run(),
  },
  { id: "date", label: "Today's date", order: 35, keywords: ["now", "day"], icon: <svg {...S}><circle cx="8" cy="8" r="5.75" /><path d="M8 5v3l2 1.5" /></svg>, run: (editor) => editor.chain().focus().insertContent(today()).run() },
];

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <RichEditor defaultValue="Type / and look for Templates at the end, or type “meet”." footer={false} minHeight="9rem" slashItems={slashItems} />
    </div>
  );
}
