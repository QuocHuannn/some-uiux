"use client";

import { SocialButton } from "@/components/ui/some-uiux/social-button/social-button";

export const title = "Social Button 4";

export default function SocialButtonStates() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <SocialButton provider="github" size="sm" />
        <SocialButton provider="github" />
        <SocialButton provider="github" size="lg" />
        <SocialButton provider="github" loading />
        <SocialButton provider="github" disabled />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <SocialButton provider="apple" variant="brand" verb="Sign in with" />
        <SocialButton provider="google" variant="brand" verb="Sign in with" />
        <SocialButton provider="microsoft" variant="brand" verb="Sign in with" />
      </div>
    </div>
  );
}
