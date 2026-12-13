"use client";

import { LogoCloud } from "@/components/ui/some-uiux/blocks/marketing/logo-cloud";
import { LOGOS } from "./logos";

export const title = "Logo Cloud";
export const flush = true;

export default function LogoCloudExample() {
  return <LogoCloud title="Connects to the tools your team already uses" logos={LOGOS} columns={6} />;
}
