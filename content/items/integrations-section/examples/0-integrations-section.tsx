"use client";

import { IntegrationsSection } from "@/components/ui/some-uiux/integrations-section/integrations-section";
import { CONNECTORS } from "./_data";

export const title = "Integrations section";
export const flush = true;

export default function IntegrationsSectionExample() {
  return (
    <IntegrationsSection
      eyebrow="Integrations"
      title="Connect the tools you already run on"
      lead="Agents read from and write to the systems your team uses every day, with the permissions you set."
      integrations={CONNECTORS}
      action={{ label: "Browse all 120 integrations", href: "#integrations" }}
      note="Missing one? Connect anything else with the REST API and webhooks."
    />
  );
}
