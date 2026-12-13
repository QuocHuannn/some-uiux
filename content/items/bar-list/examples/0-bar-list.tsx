"use client";

import { useState } from "react";
import { Globe, Link2, Mail, Megaphone, Search, Users } from "lucide-react";
import { BarList, type BarListItem } from "@/components/ui/some-uiux/bar-list/bar-list";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Bar List";

const SOURCES: BarListItem[] = [
  { name: "Direct", value: 4812, icon: <Globe /> },
  { name: "Search", value: 3906, icon: <Search /> },
  { name: "Newsletter", value: 1874, icon: <Mail /> },
  { name: "Referrals", value: 1203, icon: <Link2 /> },
  { name: "Community forum", value: 868, icon: <Users /> },
  { name: "Campaigns", value: 412, icon: <Megaphone /> },
];

export default function BarListExample() {
  const [sort, setSort] = useState<"descending" | "ascending" | "none">("descending");
  const [share, setShare] = useState("on");
  const [data, setData] = useState("sample");

  return (
    <>
      <div className="w-full max-w-[520px]">
        <Card>
          <CardHeader>
            <CardTitle>Top sources</CardTitle>
            <CardDescription>Visitors in the last 7 days</CardDescription>
          </CardHeader>
          <CardContent>
            <BarList
              label="Top sources, visitors in the last 7 days"
              data={data === "sample" ? SOURCES : []}
              sortOrder={sort}
              share={share === "on"}
              header={{ name: "Source", value: "Visitors", share: "Share" }}
              empty="No visitors in this range"
            />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Sort">
            <SegmentedControl
              aria-label="Sort"
              size="sm"
              value={sort}
              onValueChange={(v) => setSort(v as typeof sort)}
              options={[
                { value: "descending", label: "Descending" },
                { value: "ascending", label: "Ascending" },
                { value: "none", label: "As given" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Share">
            <SegmentedControl aria-label="Share" size="sm" value={share} onValueChange={setShare} options={[{ value: "on", label: "Column" }, { value: "off", label: "Tooltip only" }]} />
          </PanelRow>
          <PanelRow label="Data">
            <SegmentedControl aria-label="Data" size="sm" value={data} onValueChange={setData} options={[{ value: "sample", label: "Sample" }, { value: "empty", label: "Empty" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
