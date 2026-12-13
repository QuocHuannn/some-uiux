"use client";

import { useSyncExternalStore } from "react";
import { authUrl } from "./config";
import { fetchProviders, fetchSession, type AuthProviders, type AuthUser } from "./client";

/**
 * idle: not read yet (server render, first client paint). disabled: no auth URL, nothing is gated.
 * unavailable: the Worker could not be reached, so the gate stays open rather than blocking copies.
 */
export type AuthStatus = "idle" | "disabled" | "loading" | "signed-out" | "signed-in" | "unavailable";

export interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  /** Null until loaded (or when they could not be). */
  providers: AuthProviders | null;
  /**
   * The copy gate is enforced: the Worker offers a sign-in method every reader can use (a social provider, or public
   * email). Decided at runtime, so the owner turns the gate on by adding credentials, without a site rebuild.
   */
  gate: boolean;
}

const IDLE: AuthState = { status: "idle", user: null, providers: null, gate: false };
let state: AuthState = IDLE;
let started = false;
let sessionPending: Promise<void> | null = null;
let providersPending: Promise<void> | null = null;
const listeners = new Set<() => void>();

function set(next: Partial<AuthState>) {
  state = { ...state, ...next };
  for (const l of listeners) l();
}

/** Whether these methods let any reader sign in. */
function usable(p: AuthProviders | null): boolean {
  return !!p && (p.social.length > 0 || p.magicLink);
}

/** Reads the session again (after sign-out, or when another tab may have signed in). */
export function refreshSession(): Promise<void> {
  if (!authUrl()) {
    set({ status: "disabled", user: null, gate: false });
    return Promise.resolve();
  }
  if (state.status === "idle") set({ status: "loading" });
  const p = fetchSession()
    .then((user) => set({ status: user ? "signed-in" : "signed-out", user }))
    .catch(() => set({ status: "unavailable", user: null }))
    .finally(() => {
      if (sessionPending === p) sessionPending = null;
    });
  sessionPending = p;
  return p;
}

/** Reads the sign-in methods. Failing to read them leaves the gate off: copies go through. */
export function loadProviders(): Promise<void> {
  if (!authUrl()) return Promise.resolve();
  const p = fetchProviders()
    .then((providers) => set({ providers, gate: usable(providers) }))
    .catch(() => set({ providers: { social: [], magicLink: false, adminEmail: true }, gate: false }))
    .finally(() => {
      if (providersPending === p) providersPending = null;
    });
  providersPending = p;
  return p;
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  if (!authUrl()) {
    set({ status: "disabled" });
    return;
  }
  // Session and methods together: a copy waits for both before deciding.
  set({ status: "loading" });
  void refreshSession();
  void loadProviders();
  // Signing in or out in another tab shows up here when the reader comes back.
  window.addEventListener("focus", () => {
    if (state.status === "signed-out" || state.status === "signed-in") void refreshSession();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  start();
  return () => listeners.delete(listener);
}

/** Resolves once the session and the sign-in methods have been read (immediately when they have). */
export async function sessionReady(): Promise<AuthState> {
  start();
  while (sessionPending || providersPending) await Promise.all([sessionPending, providersPending]);
  return state;
}

export function getAuthState(): AuthState {
  return state;
}

/** The auth state, live. Server render and hydration see "idle", so markup never depends on the session. */
export function useAuth(): AuthState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => IDLE,
  );
}

export function isAdmin(user: AuthUser | null): boolean {
  return !!user?.role?.split(",").some((r) => r.trim() === "admin");
}
