import type { Metadata } from "next";
import Script from "next/script";
import { AuthProvider } from "@/components/auth/auth-provider";
import { SITE_NAME, SITE_URL, SOCIAL_IMAGE } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME}: your agent’s UI kit`, template: `%s · ${SITE_NAME}` },
  description: "React and Tailwind components, blocks and templates for landing pages, dashboards, stores, docs sites and AI apps, copied into your repo by you or your coding agent with the shadcn CLI.",
  openGraph: { type: "website", siteName: SITE_NAME, url: "/", images: [SOCIAL_IMAGE] },
  twitter: { card: "summary_large_image", images: [SOCIAL_IMAGE.url] },
};

// Sets the `dark` class before first paint from the saved choice (localStorage "theme"), else the system theme.
const THEME_SCRIPT = `try{var t=localStorage.getItem("theme");if(t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <Script id="theme-init" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* Sign-in dialog and star prompt for the copy gate; inert when NEXT_PUBLIC_AUTH_URL is unset. */}
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
