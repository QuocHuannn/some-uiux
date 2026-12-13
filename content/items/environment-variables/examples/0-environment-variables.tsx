"use client";

import { EnvironmentVariables, type EnvVariable } from "@/components/ui/some-uiux/environment-variables/environment-variables";

export const title = "Environment Variables";

const VARS: EnvVariable[] = [
  { name: "DATABASE_URL", value: "postgres://app:example-password@db.internal:5432/billing", secret: true, required: true, source: ".env.local" },
  { name: "PAYMENTS_SECRET_KEY", value: "sec_example_not_a_real_key", required: true, description: "Server-side key for charges and refunds" },
  { name: "WEBHOOK_SIGNING_SECRET", required: true, description: "Verifies incoming payment events" },
  { name: "NEXT_PUBLIC_APP_URL", value: "https://preview-1842.example.app", source: "Project settings" },
  { name: "LOG_LEVEL", value: "debug" },
  { name: "FEATURE_PRORATION_V2", value: "true", description: "Rounds prorated invoices once, on the total" },
];

export default function EnvironmentVariablesExample() {
  return (
    <div className="mx-auto w-full max-w-[720px] py-4">
      <EnvironmentVariables variables={VARS} environment="Preview" />
    </div>
  );
}
