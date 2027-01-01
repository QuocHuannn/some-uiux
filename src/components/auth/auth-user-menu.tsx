"use client";

import { LayoutDashboard, UserRound } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { UserMenu, type UserMenuItem } from "@/components/ui/some-uiux/user-menu";
import { signOut } from "@/lib/auth/client";
import { AUTH_IN_BUILD } from "@/lib/auth/config";
import { isAdmin, refreshSession, useAuth } from "@/lib/auth/store";
import { cn } from "@/lib/some-uiux/utils";
import { useAuthUi } from "./auth-provider";
import "@/components/docs/kit.css";

/**
 * The header's account control, one 32px square like the icon buttons beside it: the avatar menu (Account, Admin for
 * admins, Sign out) when signed in, a "Sign in" icon button when signed out and the gate is on, empty otherwise.
 */
export function AuthUserMenu({ className }: { className?: string }) {
  const { status, user, gate } = useAuth();
  const ui = useAuthUi();
  // A build without auth has no slot at all (server and client agree). A build with auth always keeps the square,
  // empty while loading or when the gate is off, so the header never moves.
  if (!AUTH_IN_BUILD && (status === "idle" || status === "disabled")) return null;
  const signedIn = status === "signed-in" && !!user;
  const offerSignIn = status === "signed-out" && gate && !!ui;

  const items: UserMenuItem[] = [
    { id: "account", label: "Account", href: "/account", icon: <UserRound aria-hidden="true" /> },
    ...(isAdmin(user) ? [{ id: "admin", label: "Admin", href: "/admin", icon: <LayoutDashboard aria-hidden="true" /> }] : []),
  ];

  return (
    <div className={cn("site-kit grid size-8 flex-none place-items-center pointer-coarse:size-11", className)}>
      {signedIn ? (
        <UserMenu
          compact
          user={{ name: user.name || user.email, email: user.email, image: user.image ?? undefined }}
          items={items}
          onSignOut={async () => {
            await signOut().catch(() => {});
            await refreshSession();
          }}
        />
      ) : offerSignIn ? (
        <Tooltip content="Sign in">
          <Button variant="ghost" aria-label="Sign in" data-tip="Sign in" icon={<UserRound aria-hidden="true" />} onClick={() => ui.openSignIn()} className="pointer-coarse:size-11" />
        </Tooltip>
      ) : null}
    </div>
  );
}
