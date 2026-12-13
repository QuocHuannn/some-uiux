"use client";

import { SOCIAL_PROVIDERS, SocialButton } from "@/components/ui/some-uiux/social-button/social-button";

export const title = "Social Button 3";

export default function SocialButtonIcons() {
  return (
    <div className="flex max-w-[642px] flex-wrap gap-2">
      {SOCIAL_PROVIDERS.map((p) => (
        <SocialButton key={p} provider={p} variant="icon" />
      ))}
    </div>
  );
}
