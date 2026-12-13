"use client";

import { useState } from "react";
import { LockKeyhole, PlugZap, ShieldAlert, UserRound } from "lucide-react";
import { useAuthUi } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/some-uiux/button";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/some-uiux/tabs";
import { ToastProvider } from "@/components/ui/some-uiux/toast";
import { isAdmin, refreshSession, useAuth } from "@/lib/auth/store";
import { AdminEvents } from "./admin-events";
import { AdminOverview } from "./admin-overview";
import { AdminUsers } from "./admin-users";

/** Who may see what: the dashboard for admins, a clear state for everyone else. */
export function AdminApp() {
  const { status, user } = useAuth();
  const ui = useAuthUi();

  if (status === "idle" || status === "loading") {
    return (
      <div role="status" aria-label="Checking your session" className="flex flex-col gap-4">
        <Skeleton className="h-9 w-72 rounded-xl" />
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

function Dashboard({ selfId }: { selfId: string }) {
  const [tab, setTab] = useState("overview");
  const [eventUser, setEventUser] = useState<{ id: string; email: string } | null>(null);

  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList aria-label="Admin sections">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="users">Users</TabsTrigger>
        <TabsTrigger value="events">Events</TabsTrigger>
      </TabsList>
      <TabsContent value="overview" className="pt-6">
        <AdminOverview />
      </TabsContent>
      <TabsContent value="users" className="pt-6">
        <AdminUsers
          selfId={selfId}
          onViewEvents={(u) => {
            setEventUser(u);
            setTab("events");
          }}
        />
      </TabsContent>
      <TabsContent value="events" className="pt-6">
        <AdminEvents user={eventUser} onUserChange={setEventUser} />
      </TabsContent>
    </Tabs>
  );
}
