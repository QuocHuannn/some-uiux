"use client";

import { useEffect, useState } from "react";
import { NotificationCenter, type NotificationItem } from "@/components/ui/some-uiux/blocks/application/notification-center";
import { LOCAL_TZ, demoNow, seedItems } from "../data";

export const title = "Bell and popover";
export const flush = true;

export default function BellExample() {
  const [now, setNow] = useState<number>();
  const [tz, setTz] = useState<string>();
  const [items, setItems] = useState<NotificationItem[]>([]);
  // The clock and the time zone are the visitor's, so they are read after mount and the server render matches.
  useEffect(() => {
    const t = demoNow();
    /* eslint-disable react-hooks/set-state-in-effect -- the clock is read after mount so the server render matches */
    setNow(t);
    setTz(LOCAL_TZ());
    setItems(seedItems(t));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  return (
    <div className="px-4 py-4">
      <div className="flex items-center justify-between rounded-2xl border bg-card px-4 py-3">
        <span className="text-[15px] font-medium">Northwind</span>
        <NotificationCenter
          now={now}
          timeZone={tz}
          items={items}
          onRead={(id, read) => setItems((p) => p.map((n) => (n.id === id ? { ...n, read } : n)))}
          onReadAll={(ids) => setItems((p) => p.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n)))}
        />
      </div>
    </div>
  );
}
