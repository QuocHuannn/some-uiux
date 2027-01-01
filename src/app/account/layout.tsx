import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/auth/auth-provider";
import { SiteFrame } from "@/components/site/site-frame";

export const metadata: Metadata = {
  title: "Account and privacy",
  description: "Your some-uiux account, and what signing in stores.",
  alternates: { canonical: "/account" },
  robots: { index: false, follow: true },
};

/** /account: the site header, the account panel and the privacy note, the site footer. */
export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <SiteFrame mainClassName="overflow-x-clip">{children}</SiteFrame>
    </AuthProvider>
  );
}
