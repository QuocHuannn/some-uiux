"use client";

import { useEffect, useState } from "react";
import { NotificationPanel, type NotificationItem } from "@/components/ui/some-uiux/blocks/application/notification-center";
import { Button } from "@/components/ui/some-uiux/button";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel } from "@/components/docs/example-kit";
import { LOCAL_TZ, OLDER, demoNow, seedItems } from "../data";

export const title = "Notification Center";
export const flush = true;

const NEW_ONES = [
  { title: "Run finished: nightly evals", body: "Eval agent: 48 of 48 cases passed." },
  { title: "Priya mentioned you in Cost per run", body: "Should the total include retries?" },
  { title: "Approval needed: send 120 emails", body: "Outreach agent is waiting for you." },
];

export default function NotificationCenterExample() {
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
  const [empty, setEmpty] = useState(false);
  const [more, setMore] = useState(true);
  const [added, setAdded] = useState(0);

  const add = () => {
    const n = NEW_ONES[added % NEW_ONES.length];
    setItems((prev) => [{ id: `new-${added}`, type: "agent", at: Date.now(), read: false, actor: { name: "Agent", agent: true }, ...n }, ...prev]);
    setAdded((a) => a + 1);
  };
  const reset = () => {
    setItems(seedItems(demoNow()));
    setAdded(0);
    setEmpty(false);
    setMore(true);
  };

  return (
    <>
      <div className="flex justify-center px-4 pt-[17px] pb-[44px]">
        <NotificationPanel
          now={now}
          timeZone={tz}
          items={empty ? [] : items}
          hasMore={more}
          onLoadMore={() => {
            setItems((prev) => [...prev, ...OLDER(demoNow())]);
            setMore(false);
          }}
          onRead={(id, read) => setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read } : n)))}
          onReadAll={(ids) => setItems((prev) => prev.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n)))}
          className="max-h-[560px] w-[440px] max-w-full rounded-2xl border bg-card"
        />
      </div>
      <ExamplePanel>
        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-2">
            <Toggle size="sm" variant="outline" pressed={empty} onPressedChange={setEmpty}>
              Empty
            </Toggle>
            <Toggle size="sm" variant="outline" pressed={more} onPressedChange={setMore}>
              More to load
            </Toggle>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={add}>
              Add notification
            </Button>
            <Button size="sm" variant="secondary" onClick={reset}>
              Reset
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
