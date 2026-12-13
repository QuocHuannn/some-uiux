"use client";

import { AnnouncementPill } from "@/components/ui/some-uiux/blocks/site/announcement-pill";

export const title = "Click only";
export const flush = true;

export default function AnnouncementPillClickOnlyExample() {
  return (
    <div className="flex min-h-[340px] justify-center px-4 py-8">
      <AnnouncementPill
        label="Guide"
        text="Self-hosting on your own cloud"
        preview={false}
        card={{
          title: "Self-hosting guide",
          description: "Run the collector and the dashboard in your own VPC with one Helm chart. Traces never leave your network.",
          items: ["Helm chart and Terraform module", "Bring your own Main DB", "SSO through your identity provider"],
          link: { label: "Open the guide", href: "#self-host" },
        }}
      />
    </div>
  );
}
