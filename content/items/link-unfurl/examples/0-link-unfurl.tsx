"use client";

import { useRef, useState } from "react";
import { LinkUnfurl, type LinkUnfurlHandle, type LinkUnfurlMessage, type LinkUnfurlPreview } from "@/components/ui/some-uiux/link-unfurl/link-unfurl";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Link Unfurl";
export const flush = true;

const svg = (body: string, w = 382, h = 200) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`)}`;
const icon = (fill: string, glyph: string) => svg(`<rect width="16" height="16" rx="4" fill="${fill}"/><text x="8" y="12" font-family="sans-serif" font-size="10" font-weight="700" fill="white" text-anchor="middle">${glyph}</text>`, 16, 16);

/** Made-up pages on reserved .example domains, with drawn pictures. */
const PAGES: Record<string, LinkUnfurlPreview> = {
  "https://larchwood-cabins.example/stays/lakeside-17": {
    url: "",
    siteName: "Larchwood Cabins",
    title: "Lakeside cabin with a wood stove",
    description: "Sleeps six, a sauna by the jetty and a canoe to borrow. Twenty minutes on foot from the station.",
    image: svg(
      `<rect width="382" height="200" fill="#c9dbe8"/><circle cx="300" cy="52" r="22" fill="#f6e7c1"/><path d="M0 120 70 64l60 46 50-38 80 56 122-40v112H0Z" fill="#6f8b7a"/><rect y="138" width="382" height="62" fill="#7aa3bf"/><path d="M150 138v-30l26-20 26 20v30Z" fill="#8a5a3c"/><rect x="168" y="116" width="14" height="22" fill="#f3d9a4"/><path d="M0 152h382" stroke="#a9c6da" stroke-width="2"/>`,
    ),
    imageAlt: "Drawing of a small cabin on a lake shore under hills",
    favicon: icon("#4f7a63", "L"),
  },
  "https://quarry-notes.example/talks/clay-ovens": {
    url: "",
    siteName: "Quarry Notes",
    title: "Building a clay oven in one weekend",
    description: "Slides and a parts list from the Saturday workshop: sand, straw, clay and a lot of stamping.",
    image: svg(
      `<rect width="382" height="200" fill="#efe2d2"/><rect y="150" width="382" height="50" fill="#d8c2a6"/><path d="M110 150a81 81 0 0 1 162 0Z" fill="#b8683f"/><path d="M168 150a23 23 0 0 1 46 0Z" fill="#3b2a22"/><path d="M182 132c4-10 14-10 10-22 10 8 10 18 4 24" fill="#f2a541"/>`,
    ),
    imageAlt: "Drawing of a dome-shaped clay oven with a fire inside",
    favicon: icon("#b8683f", "Q"),
  },
  "https://kitchen-ledger.example/r/barley-and-leek-soup": {
    url: "",
    siteName: "Kitchen Ledger",
    title: "Barley and leek soup for twelve",
    description: "One pot, ninety minutes, and it keeps for three days.",
    favicon: icon("#6b5bb5", "K"),
  },
};
const PRIVATE = "https://wiki.internal.example/rota/march";
const SAMPLES = [
  { label: "Cabin", url: "https://larchwood-cabins.example/stays/lakeside-17" },
  { label: "Talk", url: "https://quarry-notes.example/talks/clay-ovens" },
  { label: "Recipe, no picture", url: "https://kitchen-ledger.example/r/barley-and-leek-soup" },
  { label: "No preview", url: PRIVATE },
];
const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

export default function LinkUnfurlExample() {
  const composer = useRef<LinkUnfurlHandle>(null);
  const [log, setLog] = useState<LinkUnfurlMessage[]>([]);
  return (
    <>
      <div className="mx-auto flex w-full max-w-[34rem] flex-col gap-4 px-4 py-10 sm:py-14">
        {log.length > 0 && (
          <ol aria-label="Sent" className="flex flex-col items-end gap-2">
            {log.map((m, i) => (
              <li key={i} className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-[13.5px] break-words text-primary-foreground">
                {m.text}
                {m.previews.length > 0 && <span className="mt-1 block text-[12px] opacity-75">{m.previews.map((p) => p.title).join(" · ")}</span>}
              </li>
            ))}
          </ol>
        )}
        <LinkUnfurl
          ref={composer}
          label="Message the pottery club"
          placeholder="Message the pottery club"
          resolve={async (url, signal) => {
            await wait(url === PRIVATE ? 700 : 1300, signal);
            const page = PAGES[url];
            return page ? { ...page, url } : null;
          }}
          onSend={async (m) => {
            await new Promise((r) => setTimeout(r, 400));
            setLog((l) => [...l.slice(-2), m]);
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Paste a link">
            <div className="flex flex-wrap gap-1.5">
              {SAMPLES.map((s) => (
                <Button key={s.label} variant="secondary" size="sm" onClick={() => composer.current?.paste(s.url)}>
                  {s.label}
                </Button>
              ))}
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
