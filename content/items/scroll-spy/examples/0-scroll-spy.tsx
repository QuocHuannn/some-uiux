"use client";

import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ScrollSpy, type ScrollSpyItem } from "@/components/ui/some-uiux/scroll-spy/scroll-spy";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Scroll Spy";

const ITEMS: ScrollSpyItem[] = [
  { id: "spy-doc-overview", label: "Overview" },
  { id: "spy-doc-endpoint", label: "Create an endpoint" },
  { id: "spy-doc-verify", label: "Verify signatures" },
  { id: "spy-doc-secret", label: "Signing secret", level: 2 },
  { id: "spy-doc-replay", label: "Replay protection", level: 2 },
  { id: "spy-doc-retries", label: "Retries and ordering" },
  { id: "spy-doc-local", label: "Test on your machine" },
  { id: "spy-doc-limits", label: "Limits" },
];

const P = ({ children }: { children: ReactNode }) => <p className="mt-2 text-[13.5px] leading-[22px] text-muted-foreground">{children}</p>;
const Code = ({ children }: { children: ReactNode }) => <code className="rounded-[5px] bg-muted px-1 py-px font-mono text-[12px] text-foreground">{children}</code>;
const H2 = ({ id, children }: { id: string; children: ReactNode }) => (
  <h2 id={id} className="mt-8 text-[16px] font-semibold tracking-tight text-foreground first:mt-0">
    {children}
  </h2>
);
const H3 = ({ id, children }: { id: string; children: ReactNode }) => (
  <h3 id={id} className="mt-6 text-[14px] font-semibold text-foreground">
    {children}
  </h3>
);

const WIDE = "(min-width: 640px)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

export default function ScrollSpyExample() {
  const article = useRef<HTMLDivElement>(null);
  const [hash, setHash] = useState(false);
  // Both navs track the article; only the one on screen writes the URL hash.
  const wide = useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => true);

  return (
    <div className="mx-auto w-full max-w-[760px]">
      <div className="overflow-hidden rounded-[12px] border border-border bg-card">
        <div className="grid sm:grid-cols-[minmax(0,1fr)_200px]">
          <div className="flex min-w-0 flex-col">
            {/* Phones: the same contents as a bar of tabs over the article. */}
            <div className="border-b border-border px-2 sm:hidden">
              <ScrollSpy orientation="horizontal" label="Sections" container={article} hash={hash && !wide} items={ITEMS.filter((i) => !i.level || i.level === 1)} className="[&_ul]:shadow-none" />
            </div>
            <div
              ref={article}
              role="region"
              aria-label="Webhooks guide"
              tabIndex={0}
              className="h-[440px] overflow-y-auto overscroll-contain px-5 py-5 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid sm:px-7"
            >
              <article>
                <H2 id="spy-doc-overview">Overview</H2>
                <P>A webhook sends an HTTP POST to your server each time something happens in your workspace: a payment settles, a report finishes, a member joins. You do not poll; the event comes to you within a few seconds.</P>
                <P>Each request carries one event as JSON, a timestamp and a signature. Answer with any 2xx status within ten seconds to confirm you have it.</P>

                <H2 id="spy-doc-endpoint">Create an endpoint</H2>
                <P>Open Settings, then Webhooks, and add the URL that should receive events. It must use HTTPS and answer from the public internet. Pick the event types you need; you can change them later without a new URL.</P>
                <P>
                  Start with <Code>report.finished</Code> and <Code>payment.settled</Code>. Subscribing to everything works, but your handler then has to ignore most of what it gets.
                </P>
                <P>The endpoint starts in test mode. Send a sample event from the same page and check that your server logs it before you switch it to live.</P>

                <H2 id="spy-doc-verify">Verify signatures</H2>
                <P>
                  Anyone who knows your URL can send it a request, so check that each one really came from us. The <Code>Signature</Code> header holds an HMAC of the raw body and the timestamp.
                </P>
                <H3 id="spy-doc-secret">Signing secret</H3>
                <P>Every endpoint has its own secret, shown once when you create it. Store it with your other credentials, never in the browser or in a repository.</P>
                <P>Compute the HMAC-SHA256 of the timestamp, a dot and the raw request body with that secret, then compare it to the header in constant time. Parse the JSON only after the check passes.</P>
                <H3 id="spy-doc-replay">Replay protection</H3>
                <P>Reject requests whose timestamp is more than five minutes old. A captured request then stops working long before anyone could send it again.</P>

                <H2 id="spy-doc-retries">Retries and ordering</H2>
                <P>When your server does not answer with a 2xx, we try again after one minute, then five, then thirty, and then every few hours for three days. After that the event is marked as failed and you can resend it by hand.</P>
                <P>
                  Events can arrive more than once and out of order. Keep the event id you have handled and skip repeats; compare <Code>created_at</Code> when the order matters.
                </P>

                <H2 id="spy-doc-local">Test on your machine</H2>
                <P>Your laptop is not reachable from the internet, so forward events to it through a tunnel while you build. Point a test endpoint at the tunnel URL and send sample events from the dashboard.</P>
                <P>Turn the test endpoint off when you are done. It keeps receiving events otherwise, and the retries pile up while your laptop is closed.</P>

                <H2 id="spy-doc-limits">Limits</H2>
                <P>Up to 16 endpoints per workspace and 256 KB per event.</P>
              </article>
            </div>
          </div>
          <aside className="hidden border-l border-border px-4 py-5 sm:block">
            <ScrollSpy title="On this page" container={article} hash={hash && wide} items={ITEMS} />
          </aside>
        </div>
      </div>
      <ExamplePanel>
        <label className="flex items-center gap-2 text-[13px]">
          <Switch aria-label="Update the URL hash" checked={hash} onCheckedChange={setHash} /> Update the URL hash
        </label>
      </ExamplePanel>
    </div>
  );
}
