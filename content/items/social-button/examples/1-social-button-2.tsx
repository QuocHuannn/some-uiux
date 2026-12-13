"use client";

import { SOCIAL_PROVIDERS, SocialButton } from "@/components/ui/some-uiux/social-button/social-button";

export const title = "Social Button 2";

export default function SocialButtonBrand() {
  return (
    <div className="grid max-w-[642px] gap-2 sm:grid-cols-3">
      {SOCIAL_PROVIDERS.map((p) => (
        <SocialButton key={p} provider={p} variant="brand" className="w-full" />
      ))}
    </div>
  );
}
