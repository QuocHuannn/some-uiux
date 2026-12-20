"use client";

import type { CSSProperties } from "react";
import { Building2 } from "lucide-react";
import { DnsResolution } from "@/components/ui/some-uiux/dns-resolution/dns-resolution";

export const title = "Short TTL";

export default function ShortTtlExample() {
  return (
    <DnsResolution
      className="mx-auto"
      title="Office lookup, one-minute TTL"
      domain="status.orchard.coop"
      address="192.0.2.118"
      ttl={60}
      lookupMs={118}
      cachedMs={1}
      nodes={{ resolver: { label: "Office DNS", meta: "10.0.0.53", icon: <Building2 /> } }}
      style={{ "--su-dns-accent": "var(--chart-4)" } as CSSProperties}
    />
  );
}
