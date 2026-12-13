"use client";

import { SOCIAL_PROVIDERS, SocialButton } from "@/components/ui/some-uiux/social-button/social-button";

export const title = "Social Button";

export default function SocialButtonOutline() {
  return (
    <div className="grid max-w-[642px] gap-2 sm:grid-cols-3">
      {SOCIAL_PROVIDERS.map((p) => (
        <SocialButton key={p} provider={p} className="w-full" />
      ))}
    </div>
  );
}
