import type { Metadata } from "next";
import { AuthProvider } from "@/components/auth/auth-provider";
import { VisitTrail } from "@/components/site/visits";
import { SITE_NAME, SITE_URL, SOCIAL_IMAGE } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME}: your agent’s UI kit`, template: `%s · ${SITE_NAME}` },
  description: "React and Tailwind components, blocks and templates for landing pages, dashboards, stores, docs sites and AI apps, copied into your repo by you or your coding agent with the shadcn CLI.",
  openGraph: { type: "website", siteName: SITE_NAME, url: "/", images: [SOCIAL_IMAGE] },
  twitter: { card: "summary_large_image", images: [SOCIAL_IMAGE.url] },
};

// Before first paint: sets the `dark` class from the saved choice (localStorage "theme"), else the system theme, also when
// the browser blocks storage. While the page is open it follows the system (with no saved choice) and a choice made in
// another tab; a preview frame given ?theme= keeps that one.
const THEME_JS = `(function(){var d=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)");function s(){try{return localStorage.getItem("theme")}catch(e){}}function a(){var t=s();d.classList.toggle("dark",t==="dark"||(t!=="light"&&m.matches))}a();if(/[?&]theme=/.test(location.search))return;m.addEventListener("change",function(){if(!s())a()});addEventListener("storage",function(e){if(e.key==="theme"&&e.newValue)a()})})()`;
// A gallery or templates address with a search or filters: marks <html data-filtered> so the unfiltered page in the static
// HTML never shows first. The page takes the mark off once it has read them; the timer does when its script never came.
const FILTERED_JS = `(function(){var p=location.pathname,q=location.search,d=document.documentElement;if((/^\\/docs\\/gallery\\/?$/.test(p)&&/[?&](q|section|cat|new|motion|saved)=/.test(q))||(/^\\/templates(\\/|$)/.test(p)&&/[?&]q=./.test(q))){d.dataset.filtered="";setTimeout(function(){delete d.dataset.filtered},6000)}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* A plain inline script, run where the HTML has it. next/script's beforeInteractive waits for Next's own bundle:
            every dark visitor saw the page white until that had loaded. */}
        <script id="theme-init" dangerouslySetInnerHTML={{ __html: `${THEME_JS};${FILTERED_JS}` }} />
      </head>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        {/* Sign-in dialog and star prompt for the copy gate; inert when NEXT_PUBLIC_AUTH_URL is unset. */}
        <AuthProvider>{children}</AuthProvider>
        {/* Anonymous daily totals (src/lib/hits.ts); inert on the same terms. */}
        <VisitTrail />
      </body>
    </html>
  );
}
