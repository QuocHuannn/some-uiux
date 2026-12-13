import { RecordHeader } from "@/components/ui/some-uiux/blocks/crm/record-header";

export const title = "Too many facts";

export default function RecordHeaderTooManyFacts() {
  return (
    <div className="p-4">
      <RecordHeader
        name="Ivo Brandt"
        role="CTO"
        company="Quill Mill"
        stage={{ label: "Qualified", tone: "info" }}
        owner={{ name: "Sana Whitfield" }}
        facts={[
          { label: "Last touch", value: "2 days ago" },
          { label: "Open deal", value: "$18,400" },
          { label: "Source", value: "Referral" },
          { label: "Seats", value: "24" },
          { label: "Renewal", value: "Jan 31" },
        ]}
        maxFacts={2}
        as="h3"
      />
    </div>
  );
}
