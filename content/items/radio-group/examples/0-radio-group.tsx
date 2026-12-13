"use client";

import { RadioGroup } from "@/components/ui/some-uiux/radio-group";

export const title = "Radio Group";

export default function RadioGroupExample() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 sm:gap-8">
      <RadioGroup
        legend="Permission mode"
        defaultValue="ask"
        options={[
          { value: "ask", label: "Ask before acting", description: "The agent checks with you before every action." },
          { value: "safe", label: "Auto-approve safe actions", description: "Reads and drafts freely, asks before changes." },
          { value: "full", label: "Full access", description: "Acts without asking.", disabled: true },
        ]}
      />
      <div className="flex flex-col gap-6">
        <RadioGroup
          aria-label="Density"
          orientation="horizontal"
          size="sm"
          defaultValue="comfortable"
          options={[
            { value: "compact", label: "Compact" },
            { value: "comfortable", label: "Comfortable" },
            { value: "spacious", label: "Spacious" },
          ]}
        />
        <RadioGroup
          legend="Plan"
          variant="card"
          defaultValue="team"
          options={[
            { value: "solo", label: "Solo", description: "One agent, your own keys." },
            { value: "team", label: "Team", description: "Shared runs and approvals for up to 20 people." },
          ]}
        />
      </div>
    </div>
  );
}
