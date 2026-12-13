"use client";

import { PromptRegistry } from "@/components/ui/some-uiux/prompt-registry/prompt-registry";
import { PROMPT } from "../demo";

export const title = "Read-only";

export default function ReadOnly() {
  return <PromptRegistry prompt={PROMPT} className="h-[36rem]" />;
}
