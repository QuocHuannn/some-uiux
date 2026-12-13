"use client";

import { ShowcaseStage } from "@/components/ui/some-uiux/illustrations/showcase-stage/showcase-stage";
import { RecordHeader } from "@/components/ui/some-uiux/blocks/crm/record-header";

export const title = "CRM record header";

const MAYA = {
  name: "Maya Okafor",
  role: "Head of Operations",
  company: "Harbor Lane Studio",
  stage: { label: "Negotiation", tone: "warning" as const },
  owner: { name: "Theo Lindqvist" },
  email: "maya@harborlane.studio",
  phone: "+14155550142",
  facts: [
    { label: "Last touch", value: "2 days ago" },
    { label: "Open deal", value: "$18,400" },
  ],
};

export default function CrmRecordHeaderExample() {
  return (
    <div className="w-full px-4 py-10 sm:px-8 sm:pt-14 sm:pb-[5.25rem]">
      <ShowcaseStage
        label="Record header, with notes"
        before={<div className="mx-auto w-[34rem] max-w-full"><RecordHeader as="h3" name="Daniel Reyes" role="CTO" company="Northwind Labs" stage={{ label: "Qualified", tone: "info" }} owner={{ name: "Theo Lindqvist" }} email="daniel@northwind.dev" facts={[{ label: "Last touch", value: "Yesterday" }, { label: "Open deal", value: "$42,000" }]} /></div>}
        after={<div className="mx-auto w-[34rem] max-w-full"><RecordHeader as="h3" name="Ines Duarte" role="Founder" company="Atlas Pottery" stage={{ label: "Won", tone: "success" }} owner={{ name: "Theo Lindqvist" }} email="ines@atlaspottery.com" facts={[{ label: "Last touch", value: "Today" }, { label: "Open deal", value: "$6,900" }]} /></div>}
        comments={[
          { target: "h1 + span", text: "Where the deal stands, one glance" },
          { target: "[role=group]", text: "The three things you do first" },
          { target: "dl", text: "Owner, last touch and value, no scrolling" },
        ]}
      >
        <div className="mx-auto w-[34rem] max-w-full">
          <RecordHeader {...MAYA} onNote={() => {}} />
        </div>
      </ShowcaseStage>
    </div>
  );
}
