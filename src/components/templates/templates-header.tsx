"use client";

import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { LandingHeader } from "@/components/landing/landing-header";

/** The site header, marking the kind of template the address names. */
export function TemplatesHeader(props: Omit<ComponentProps<typeof LandingHeader>, "currentHref">) {
  return <LandingHeader {...props} currentHref={usePathname().replace(/\/+$/, "")} />;
}
