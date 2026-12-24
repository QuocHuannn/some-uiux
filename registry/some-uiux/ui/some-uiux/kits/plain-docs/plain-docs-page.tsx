"use client";

import type { ReactNode } from "react";
import { DocsCallout, DocsStep, DocsSteps } from "../../blocks/docs/docs-install";
import { DocsLayout, DocsPager } from "../../blocks/docs/docs-layout";
import { DocsPageHeader } from "../../blocks/docs/docs-page-header";
import { DocsSidebar } from "../../blocks/sidebar/sidebar-docs";
import { CodeBlock } from "../../code-block/code-block";
import { TocProgress } from "../../toc-progress/toc-progress";
import { CHECK, LIST, OPTIONS, PAGES, RESTORE, SWAP, TIMES, TOC, UNDO } from "./plain-docs-content";
import { PlainDocsFrame } from "./plain-docs-frame";

/** All pages in sight, under their headings: nobody has to guess which fold it is in. */
const LIST_OF_PAGES = [{ id: "docs", label: "Docs", categories: PAGES }];

const Code = ({ children }: { children: string }) => <code className="rounded-[5px] bg-muted px-1.5 py-0.5 font-mono text-[0.88em] text-foreground">{children}</code>;

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className="font-heading scroll-mt-20 text-[22px] leading-8 font-semibold tracking-[-0.015em]">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Plain Docs: a page people read with a problem on their hands. The words are in plain-docs-content.ts. */
export function PlainDocsPage() {
  return (
    <PlainDocsFrame active="/docs" wide>
      <DocsLayout
        className="px-4 sm:px-6 lg:px-10 [&_[role=note]]:border-foreground/45"
        sidebar={<DocsSidebar layout="flat" sections={LIST_OF_PAGES} current="restore" label="Docs" className="[&_h3]:text-muted-foreground" />}
        toc={
          <aside className="sticky top-22 hidden h-fit xl:block">
            <TocProgress items={TOC} offset={96} />
          </aside>
        }
        footer={<DocsPager prev={{ title: "Nightly checks", href: "#checks" }} next={{ title: "Restore one table", href: "#one-table" }} />}
      >
        <details className="mb-6 rounded-xl border bg-card lg:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between rounded-xl px-4 py-3 text-[14px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
            All pages
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4 text-muted-foreground in-open:rotate-180">
              <path d="M4 6l4 4 4-4" />
            </svg>
          </summary>
          <div className="border-t p-3">
            <DocsSidebar layout="flat" sections={LIST_OF_PAGES} current="restore" label="Docs, all pages" className="[&_h3]:text-muted-foreground" />
          </div>
        </details>
        <DocsPageHeader breadcrumb={[{ label: "Docs", href: "/docs" }, { label: "Restores", href: "#restores" }, { label: "Restore a database" }]} title="Restore a database" lead="Bring a database back as it was at any second of the last thirty days, next to the one that is running." />

        <article className="flex flex-col gap-12 pt-8 text-[15px] leading-7">
          <Section id="before" title="Before you start">
            <p>
              A restore makes a second database. The live one keeps running and is never written to, so you can look at the old data first and decide afterwards. You need free disk for a full copy, and a role that may create databases.
            </p>
          </Section>

          <Section id="steps" title="Bring it back">
            <DocsSteps className="[&>li]:pb-9 [&>li:last-child]:pb-0 [&>li>div]:text-[15px] [&>li>div]:leading-7">
              <DocsStep title="Find a moment before it broke">
                <p>
                  Any second after the oldest backup works. The list tells you how far back you can go, and that each backup was restored once as a test.
                </p>
                <CodeBlock code={LIST} language="bash" label="Terminal" />
              </DocsStep>
              <DocsStep title="Restore it under a new name">
                <p>
                  Give the time with <Code>--at</Code>. Dunlin takes the backup before it and replays every change up to that second.
                </p>
                <CodeBlock code={RESTORE} language="bash" label="Terminal" />
              </DocsStep>
              <DocsStep title="Look before you switch">
                <p>
                  Connect to <Code>shop_check</Code> and ask for something you know. Here the last order is from twelve seconds before the time we asked for.
                </p>
                <CodeBlock code={CHECK} language="sql" label="shop_check" />
              </DocsStep>
              <DocsStep title="Swap the names">
                <p>
                  Connect to the <Code>postgres</Code> database for this. The broken one stays on the server until you drop it.
                </p>
                <CodeBlock code={SWAP} language="sql" label="postgres" />
                <DocsCallout title="Stop your app first">Postgres will not rename a database while someone is connected to it. Orders made after 06:10 are only in <Code>shop_broken</Code>, so copy them over before you open again.</DocsCallout>
              </DocsStep>
            </DocsSteps>
          </Section>

          <Section id="options" title="Options">
            <dl className="divide-y border-y">
              {OPTIONS.map((o) => (
                <div key={o.name} className="grid gap-x-6 gap-y-1 py-3.5 sm:grid-cols-[10rem_minmax(0,1fr)]">
                  <dt className="font-mono text-[13.5px] leading-7 font-medium">
                    {o.name} <span className="font-normal text-muted-foreground">{o.value}</span>
                  </dt>
                  <dd className="text-[14.5px] leading-7 text-muted-foreground">{o.text}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section id="time" title="How long it takes">
            <p>Most of it is indexes. These are from a server with four cores and a fast disk, with one index for every table.</p>
            <table className="w-full text-left text-[14.5px] tabular-nums">
              <thead>
                <tr className="border-b text-[13px] text-muted-foreground">
                  <th scope="col" className="py-2 pr-4 font-medium">Database</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Reading</th>
                  <th scope="col" className="py-2 font-medium">Until it is ready</th>
                </tr>
              </thead>
              <tbody className="divide-y border-b">
                {TIMES.map((t) => (
                  <tr key={t.size}>
                    <th scope="row" className="py-2.5 pr-4 font-medium">{t.size}</th>
                    <td className="py-2.5 pr-4 text-muted-foreground">{t.read}</td>
                    <td className="py-2.5">{t.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>

          <Section id="undo" title="Go back again">
            <p>Changed your mind? As long as <Code>shop_broken</Code> is there, the same two lines in reverse put everything where it was.</p>
            <CodeBlock code={UNDO} language="sql" label="postgres" />
          </Section>
        </article>
      </DocsLayout>
    </PlainDocsFrame>
  );
}
