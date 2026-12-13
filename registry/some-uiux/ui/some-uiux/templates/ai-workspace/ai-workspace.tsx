"use client";

/**
 * AiWorkspaceTemplate: all five AI workspace screens on one shell and one made-up company. Agent home and chat,
 * workspace overview, revenue dashboard, customers with leads and records, and invoices, with working sidebar links
 * between them (in state, no router) and Quick chat on every screen with that screen's context.
 * `screen` / `onScreenChange` drive it from your own state; split it into routes, one template per page.
 */
import { useState } from "react";
import { WORKSPACES, customer } from "./ai-workspace-data";
import { ALL_SCREENS, WorkspaceShell, useRoute, type Route } from "./ai-workspace-shell";
import { AgentHomeScreen, agentsQuick } from "./agent-home";
import { CustomersScreen, customersQuick } from "./customers";
import { InvoicesScreen, invoicesQuick } from "./invoices";
import { RevenueDashboardScreen, dashboardQuick } from "./revenue-dashboard";
import { WorkspaceOverviewScreen, workspaceQuick } from "./workspace-overview";

export type { Route as AiWorkspaceRoute, Screen as AiWorkspaceScreen } from "./ai-workspace-shell";

export interface AiWorkspaceTemplateProps {
  /** The screen shown (controlled). */
  screen?: Route;
  /** The screen to open on. Default the agent home. */
  defaultScreen?: Route;
  onScreenChange?: (route: Route) => void;
  /** Opens with Quick chat showing. */
  defaultQuickOpen?: boolean;
  layout?: "page" | "fill";
  embedded?: boolean;
  labelPrefix?: string;
  className?: string;
}

export function AiWorkspaceTemplate({ screen, defaultScreen = { screen: "agents", view: "home" }, onScreenChange, defaultQuickOpen = false, layout = "page", embedded, labelPrefix, className }: AiWorkspaceTemplateProps) {
  const [route, navigate] = useRoute(defaultScreen, ALL_SCREENS, { route: screen, onRouteChange: onScreenChange });
  const [quick, setQuick] = useState(defaultQuickOpen);
  const crumb =
    route.screen === "agents" && route.view === "chat"
      ? (route.id ?? "Chat")
      : route.screen === "workspace"
        ? (WORKSPACES.find((w) => w.id === route.id) ?? WORKSPACES[0]).title
        : route.screen === "customers" && route.view === "record" && route.id
          ? customer(route.id).name
          : route.screen === "customers" && route.view === "leads"
            ? "Leads"
            : undefined;
  const config = { agents: agentsQuick(), workspace: workspaceQuick(route.id), dashboard: dashboardQuick(), customers: customersQuick(route), invoices: invoicesQuick() }[route.screen];

  return (
    <WorkspaceShell route={route} installed={ALL_SCREENS} onNavigate={navigate} crumb={crumb} quick={config} quickOpen={quick} onQuickOpenChange={setQuick} layout={layout} embedded={embedded} labelPrefix={labelPrefix} className={className}>
      {route.screen === "agents" && <AgentHomeScreen route={route} onNavigate={navigate} installed={ALL_SCREENS} />}
      {route.screen === "workspace" && <WorkspaceOverviewScreen route={route} onNavigate={navigate} onAsk={() => setQuick(true)} />}
      {route.screen === "dashboard" && <RevenueDashboardScreen onNavigate={navigate} />}
      {route.screen === "customers" && <CustomersScreen route={route} onNavigate={navigate} installed={ALL_SCREENS} />}
      {route.screen === "invoices" && <InvoicesScreen />}
    </WorkspaceShell>
  );
}

export default AiWorkspaceTemplate;
