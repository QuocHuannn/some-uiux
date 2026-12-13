"use client";

import { Breadcrumb, type BreadcrumbItem } from "@/components/ui/some-uiux/breadcrumb";

export const title = "Breadcrumb";

const Home = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
    <path d="M2.5 7 8 2.5 13.5 7v6a.5.5 0 0 1-.5.5h-3v-4h-4v4H3a.5.5 0 0 1-.5-.5z" />
  </svg>
);

const short: BreadcrumbItem[] = [
  { label: "Acme", href: "#", icon: <Home /> },
  { label: "Projects", href: "#" },
  { label: "Pricing v3" },
];

const long: BreadcrumbItem[] = [
  { label: "Acme", href: "#", icon: <Home /> },
  { label: "Projects", href: "#" },
  { label: "Pricing v3", href: "#" },
  { label: "Research", href: "#" },
  { label: "Competitors", href: "#" },
  { label: "Kestrel" },
];

export default function BreadcrumbExample() {
  return (
    <div className="grid gap-6 py-2">
      <Breadcrumb items={short} />
      <Breadcrumb items={long} />
      <Breadcrumb items={long} separator="slash" size="sm" maxItems={3} keepEnd={1} />
      <p className="text-[12.5px] text-muted-foreground">Open the … menu: hidden levels are links in a Menu, with arrow keys and typeahead.</p>
    </div>
  );
}
