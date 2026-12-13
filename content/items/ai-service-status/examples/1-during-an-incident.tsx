"use client";

import { useMemo } from "react";
import { AiServiceStatus } from "@/components/ui/some-uiux/ai-service-status/ai-service-status";
import { NOW, OPEN, PAST, makeServices } from "./0-ai-service-status";

export const title = "During an incident";

export default function AiServiceStatusIncident() {
  const incidents = useMemo(() => [OPEN, ...PAST], []);
  const services = useMemo(() => makeServices(incidents), [incidents]);
  return <AiServiceStatus title="Northwind AI" services={services} incidents={incidents} now={NOW} />;
}
