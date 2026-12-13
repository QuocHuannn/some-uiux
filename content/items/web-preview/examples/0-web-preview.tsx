"use client";

import { useEffect, useState } from "react";
import { WebPreview, type ConsoleEntry } from "@/components/ui/some-uiux/web-preview/web-preview";
import { demoPage } from "../demo-site";

export const title = "Web Preview";

const ORIGIN = "https://hillside-tea.preview.example.app";

export default function WebPreviewExample() {
  const [url, setUrl] = useState(`${ORIGIN}/`);
  const [logs, setLogs] = useState<ConsoleEntry[]>([]);

  // The demo page talks to us with postMessage: navigation and console lines.
  useEffect(() => {
    let n = 0;
    const onMessage = (e: MessageEvent) => {
      const d = e.data as { __suPreview?: boolean; type?: string; path?: string; level?: ConsoleEntry["level"]; message?: string; source?: string };
      if (!d?.__suPreview) return;
      if (d.type === "nav" && d.path) setUrl(`${ORIGIN}${d.path}`);
      if (d.type === "log" && d.level && d.message) {
        const entry: ConsoleEntry = { id: String(++n), level: d.level, message: d.message, source: d.source };
        setLogs((l) => [...l.slice(-199), entry]);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <div className="mx-auto w-full max-w-[880px] py-4">
      <WebPreview title="Storefront preview" url={url} onNavigate={setUrl} srcDoc={demoPage(url)} logs={logs} onClearLogs={() => setLogs([])} defaultConsoleOpen />
    </div>
  );
}
