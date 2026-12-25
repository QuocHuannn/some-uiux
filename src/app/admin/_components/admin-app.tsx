"use client";

import { useState, useSyncExternalStore } from "react";
import { LockKeyhole, PlugZap, ShieldAlert, UserRound } from "lucide-react";
import { useAuthUi } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/some-uiux/button";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { ToastProvider } from "@/components/ui/some-uiux/toast";
import { isAdmin, refreshSession, useAuth } from "@/lib/auth/store";
import { AdminAudit } from "./admin-audit";
import { AdminEvents } from "./admin-events";
import { AdminItems } from "./admin-items";
import { AdminKits } from "./admin-kits";
import { AdminOverview } from "./admin-overview";
import { AdminRepo } from "./admin-repo";
import { AdminSystem } from "./admin-system";
import { AdminUsers } from "./admin-users";
import type { Range } from "./types";

/** Who may see what: the dashboard for admins, a clear state for everyone else. */
export function AdminApp() {
  const { status, user } = useAuth();
  const ui = useAuthUi();

  if (status === "idle" || status === "loading") {
    return (
      <div role="status" aria-label="Checking your session" className="flex flex-col gap-4">
        <Skeleton className="h-9 w-72 max-w-full rounded-xl" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }
  if (status === "disabled") {
    return (
      <Empty
        bordered
        icon={<PlugZap aria-hidden="true" />}
        title="Auth is not configured"
        description="This build has no NEXT_PUBLIC_AUTH_URL, so sign-in, the copy gate and this dashboard are off. Set it to /api/auth and deploy the auth Worker (auth/README.md)."
      />
    );
  }
  if (status === "unavailable") {
    return (
      <Empty
        bordered
        icon={<ShieldAlert aria-hidden="true" />}
        title="Can't reach the auth service"
        description="The session could not be read. Check that the auth Worker is deployed on /api/*, then try again."
        actions={<Button onClick={() => void refreshSession()}>Try again</Button>}
      />
    );
  }
  if (status === "signed-out" || !user) {
    return (
      <Empty
        bordered
        icon={<LockKeyhole aria-hidden="true" />}
        title="Sign in to continue"
        description="This page is for the site's admins."
        actions={ui && <Button onClick={() => ui.openSignIn("admin")}>Sign in</Button>}
      />
    );
  }
  if (!isAdmin(user)) {
    return (
      <Empty
        bordered
        icon={<UserRound aria-hidden="true" />}
        title="Admins only"
        description={`You're signed in as ${user.email}. This page is for the site's admins.`}
      />
    );
  }
  return (
    <ToastProvider>
      <Dashboard selfId={user.id} />
    </ToastProvider>
  );
}

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "users", label: "Users" },
  { id: "items", label: "Items" },
  { id: "kits", label: "Kits" },
  { id: "repo", label: "Repo" },
  { id: "events", label: "Events" },
  { id: "audit", label: "Audit" },
  { id: "system", label: "System" },
] as const;
type TabId = (typeof TABS)[number]["id"];

// The open tab lives in the address (?tab=users), so a reload or a shared link lands on it. Read in the browser only:
// the server snapshot is empty, so the static HTML and hydration always show the first tab.
const TAB_EVENT = "su-admin-tab";
function subscribeTab(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(TAB_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(TAB_EVENT, onChange);
  };
}
const readTab = () => new URLSearchParams(window.location.search).get("tab") ?? "";
function writeTab(tab: TabId) {
  const url = new URL(window.location.href);
  if (tab === "overview") url.searchParams.delete("tab");
  else url.searchParams.set("tab", tab);
  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new Event(TAB_EVENT));
}
function useTab(): TabId {
  const raw = useSyncExternalStore(subscribeTab, readTab, () => "");
  return TABS.some((t) => t.id === raw) ? (raw as TabId) : "overview";
}

function Dashboard({ selfId }: { selfId: string }) {
  const tab = useTab();
  const [range, setRange] = useState<Range>(30);
  const [eventUser, setEventUser] = useState<{ id: string; email: string } | null>(null);
  const viewEvents = (u: { id: string; email: string }) => {
    setEventUser(u);
    writeTab("events");
  };

  return (
    <Tabs value={tab} onValueChange={(v) => writeTab(v as TabId)}>
      <TabsList aria-label="Admin sections">
        {TABS.map((t) => (
          <TabsTrigger key={t.id} value={t.id}>
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="overview" className="pt-6">
        <AdminOverview range={range} onRangeChange={setRange} />
      </TabsContent>
      <TabsContent value="users" className="pt-6">
        <AdminUsers selfId={selfId} onViewEvents={viewEvents} />
      </TabsContent>
      <TabsContent value="items" className="pt-6">
        <AdminItems range={range} onRangeChange={setRange} />
      </TabsContent>
      <TabsContent value="kits" className="pt-6">
        <AdminKits range={range} onRangeChange={setRange} />
      </TabsContent>
      <TabsContent value="repo" className="pt-6">
        <AdminRepo />
      </TabsContent>
      <TabsContent value="events" className="pt-6">
        <AdminEvents user={eventUser} onUserChange={setEventUser} />
      </TabsContent>
      <TabsContent value="audit" className="pt-6">
        <AdminAudit />
      </TabsContent>
      <TabsContent value="system" className="pt-6">
        <AdminSystem />
      </TabsContent>
    </Tabs>
  );
}
