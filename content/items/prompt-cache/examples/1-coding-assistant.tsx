"use client";

import { defaultFirstToken, PromptCache } from "@/components/ui/some-uiux/prompt-cache/prompt-cache";

export const title = "Coding assistant";

export default function PromptCacheCodingAssistant() {
  return (
    <PromptCache
      className="mx-auto"
      title="Repository cache"
      model={{ name: "Kestrel K2", inputPrice: 1.2, cacheWritePrice: 1.2, cacheReadPrice: 0.12 }}
      firstToken={defaultFirstToken}
      ttl={600}
      changeSegment="rules"
      messageLabel="Your question"
      segments={[
        { id: "rules", label: "Team rules", tokens: 1_200 },
        { id: "repo", label: "Repository map", tokens: 18_600 },
        { id: "files", label: "Open files", tokens: 9_400 },
      ]}
      requests={[
        { message: "Why does the build fail on the lint step?", tokens: 140 },
        { message: "Add a test for the date parser", tokens: 260, gap: 95 },
        { message: "Rename the config loader and update callers", tokens: 320, gap: 180 },
      ]}
    />
  );
}
