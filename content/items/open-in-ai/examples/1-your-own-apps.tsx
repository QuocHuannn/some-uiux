"use client";

import { OpenInAi, openInPresets, type OpenInProvider } from "@/components/ui/some-uiux/blocks/site/open-in-ai";
import { PROMPT } from "./relaybox";

export const title = "Your own apps";

const presets = openInPresets("claude", "cursor");
const acme: OpenInProvider = {
  id: "acme",
  label: "Acme Chat",
  href: (text) => `https://chat.acme.dev/new?prompt=${encodeURIComponent(text)}`,
  home: "https://chat.acme.dev/new",
};

export default function YourOwnAppsExample() {
  return (
    <div className="w-full max-w-[560px] px-4 py-8">
      <OpenInAi prompt={PROMPT} providers={[...presets, acme]} />
    </div>
  );
}
