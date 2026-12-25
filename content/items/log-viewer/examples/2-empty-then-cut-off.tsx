"use client";

import { useEffect, useRef, useState } from "react";
import { LogViewer, type LogLine, type LogState } from "@/components/ui/some-uiux/log-viewer/log-viewer";

export const title = "Empty, then cut off";
export const flush = true;

const SAID = ["starting", "reading config from /etc/lantern/lantern.toml", "listening on port 8080", "first lamp answered: north pier", "second lamp answered: breakwater", "lamp 3 did not answer, trying again in 5 s"];

export default function CutOffExample() {
  const [lines, setLines] = useState<LogLine[]>([]);
  const [state, setState] = useState<LogState>("live");
  const said = useRef(0);

  // A service that has not said anything yet, says a few lines, then the connection drops. Reconnect goes on.
  useEffect(() => {
    if (state !== "live") return;
    const t = setInterval(() => {
      const text = SAID[said.current++ % SAID.length]!;
      setLines((all) => [...all, { at: Date.now(), level: text.includes("not answer") ? "warn" : "info", text }]);
      if (said.current % SAID.length === 0) setState("lost");
    }, 1500);
    return () => clearInterval(t);
  }, [state]);

  return (
    <div className="mx-auto w-full max-w-3xl p-3 sm:p-6">
      <LogViewer label="Harbour lights" lines={lines} state={state} onReconnect={() => setState("live")} hashPrefix={null} height={260} />
    </div>
  );
}
