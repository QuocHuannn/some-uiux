"use client";

import { EnvironmentVariables, type EnvVariable } from "@/components/ui/some-uiux/environment-variables/environment-variables";

export const title = "Many variables, search";

const VARS: EnvVariable[] = [
  "API_BASE_URL=https://api.example.com",
  "API_TIMEOUT_MS=8000",
  "AUTH_SESSION_SECRET=example-session-secret-not-real",
  "CACHE_TTL_SECONDS=300",
  "EMAIL_FROM=Billing <billing@example.com>",
  "EMAIL_PROVIDER_TOKEN=tok_example_not_a_real_token",
  "MAX_UPLOAD_MB=25",
  "QUEUE_CONCURRENCY=4",
  "REDIS_URL=redis://cache.internal:6379/0",
  "ERROR_REPORTING_DSN=https://example-public-key@errors.example.com/42",
  "STORAGE_BUCKET=invoices-preview",
  "STORAGE_ACCESS_KEY=ak_example_EXAMPLEKEY",
  "TZ=UTC",
  "A_VERY_LONG_VARIABLE_NAME_THAT_A_FRAMEWORK_INVENTED_FOR_SOMETHING_SPECIFIC=yes",
].map((line) => {
  const i = line.indexOf("=");
  return { name: line.slice(0, i), value: line.slice(i + 1) };
});

export default function SearchExample() {
  return (
    <div className="mx-auto w-full max-w-[720px] py-4">
      <EnvironmentVariables title="Sandbox environment" variables={VARS} revealTimeout={10_000} />
    </div>
  );
}
