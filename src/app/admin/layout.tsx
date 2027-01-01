import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/auth/auth-provider";
import { SiteFrame } from "@/components/site/site-frame";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

/** /admin: the site header, the role-gated dashboard (rendered in the browser), the site footer. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <SiteFrame mainClassName="overflow-x-clip">{children}</SiteFrame>
    </AuthProvider>
  );
}
