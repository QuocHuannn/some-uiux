"use client";

import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { PagePortal, PagePortalBack, PagePortalDoor, PagePortalWindow } from "@/components/ui/some-uiux/page-portal/page-portal";

export const title = "Whole window, with a router";
export const flush = true;

/** Goes in a layout, around {children}. In Next.js, import both hooks from "next/navigation"; this is all there is to write. */
function AppPortal({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <PagePortal
      location={pathname}
      navigate={(href, signal) => {
        // A visitor who turns back on the way takes the router along.
        signal.addEventListener("abort", () => router.replace(pathname, { scroll: false }));
        router.push(href);
      }}
    >
      {children}
    </PagePortal>
  );
}

function FrontPage() {
  return (
    <div className="flex min-h-[24rem] items-center justify-center px-4 py-10">
      <PagePortalDoor href="/observatory" label="The observatory" className="flex w-full max-w-[480px] items-center gap-5 rounded-[28px] p-4">
        <PagePortalWindow world="night" className="size-32 shrink-0 rounded-full sm:size-40" />
        <div>
          <h2 className="text-[20px] font-semibold tracking-tight">The observatory</h2>
          <p className="mt-1 text-[14px] text-pretty text-muted-foreground">Open on clear nights, from ten until the last bus.</p>
        </div>
      </PagePortalDoor>
    </div>
  );
}

function Observatory() {
  return (
    <div className="flex min-h-[24rem] flex-col items-start justify-center gap-5 px-6 py-10 sm:px-14">
      <h2 className="text-[44px] leading-none font-semibold tracking-tight">Clear tonight</h2>
      <p className="max-w-[44ch] text-[17px] leading-relaxed text-muted-foreground">The dome opens at ten. Saturn is up first, then the double star everyone asks for.</p>
      <PagePortalBack href="/" label="The front page">
        Leave the way you came
      </PagePortalBack>
    </div>
  );
}

export default function WholeWindow() {
  return (
    <DemoRouter>
      <AppPortal>
        <Page />
      </AppPortal>
    </DemoRouter>
  );
}

const Page = () => (usePathname() === "/" ? <FrontPage /> : <Observatory />);

/* A stand-in for the router of an app, so that the example does not leave this page. */

interface DemoRoute {
  pathname: string;
  push: (href: string) => void;
  replace: (href: string, options?: { scroll?: boolean }) => void;
}
const Router = createContext<DemoRoute>({ pathname: "/", push: () => {}, replace: () => {} });
const useRouter = () => useContext(Router);
const usePathname = () => useContext(Router).pathname;

function DemoRouter({ children }: { children: ReactNode }) {
  const [pathname, setPathname] = useState("/");
  const coming = useRef(0);
  const router = useMemo(() => {
    const go = (href: string) => {
      window.clearTimeout(coming.current);
      coming.current = window.setTimeout(() => setPathname(href), 250);
    };
    return { pathname, push: go, replace: go };
  }, [pathname]);
  return <Router value={router}>{children}</Router>;
}
