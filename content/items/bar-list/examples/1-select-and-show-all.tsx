"use client";

import { useState } from "react";
import { BarList, type BarListItem } from "@/components/ui/some-uiux/bar-list/bar-list";
import { Button } from "@/components/ui/some-uiux/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";

export const title = "Select and show all";

const PAGES: BarListItem[] = [
  { name: "/", value: 9214 },
  { name: "/pricing", value: 4380 },
  { name: "/docs/getting-started/installation", value: 3912 },
  { name: "/docs/guides/connecting-your-first-data-source-and-scheduling-a-sync", value: 2766 },
  { name: "/blog/release-notes-december", value: 2104 },
  { name: "/docs/api/authentication", value: 1890 },
  { name: "/changelog", value: 1522 },
  { name: "/docs/api/webhooks", value: 1288 },
  { name: "/customers", value: 1104 },
  { name: "/docs/guides/roles-and-permissions", value: 976 },
  { name: "/careers", value: 640 },
  { name: "/security", value: 512 },
  { name: "/legal/privacy", value: 301 },
  { name: "/status", value: 0 },
];

export default function SelectExample() {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="w-full max-w-[560px]">
      <Card>
        <CardHeader>
          <CardTitle>Top pages</CardTitle>
          <CardDescription>Pick a page to filter the dashboard by it</CardDescription>
        </CardHeader>
        <CardContent>
          <BarList
            label="Top pages, views in the last 30 days"
            data={PAGES}
            header={{ name: "Page", value: "Views" }}
            limit={6}
            selectedKey={selected}
            onSelect={(item) => setSelected((s) => (s === item.name ? null : item.name))}
          />
          <div className="mt-3 flex min-h-8 items-center gap-2 border-t pt-3 text-[12.5px] text-muted-foreground">
            <p role="status" className="min-w-0 flex-1 truncate">
              {selected ? (
                <>
                  Filtered by <span className="font-medium text-foreground">{selected}</span>
                </>
              ) : (
                "Showing every page"
              )}
            </p>
            {selected && (
              <Button variant="ghost" size="sm" className="-mr-3" onClick={() => setSelected(null)}>
                Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
