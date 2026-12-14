import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InstallCommand } from "@/components/landing/install-command";
import { CONTAINER, FOCUS } from "@/components/landing/section";
import { SITE_NAME, SOCIAL_IMAGE } from "@/lib/site";
import { cn } from "@/lib/some-uiux/utils";
import { FilmStripLinks } from "../_components/film-strip";
import { FlowViewer } from "../_components/flow-viewer";
import { listFlows, pad2 } from "../_lib/data";
import { FLOW_DOMAIN_LABEL } from "../_lib/spec";

export const dynamicParams = false;

export const generateStaticParams = async () => (await listFlows()).map((f) => ({ slug: f.slug }));

export async function generateMetadata({ params }: PageProps<"/flows/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const flow = (await listFlows()).find((f) => f.slug === slug);
  if (!flow) return {};
  const title = `${flow.title} flow`;
  return {
    title,
    description: flow.description,
    alternates: { canonical: `/flows/${slug}` },
    openGraph: { type: "article", siteName: SITE_NAME, url: `/flows/${slug}`, title, description: flow.description, images: [SOCIAL_IMAGE] },
  };
}

const EYEBROW = "font-mono text-[11px] tracking-[0.1em] uppercase";
const BUTTON = cn("inline-flex h-10 items-center gap-2 rounded-[10px] px-4 text-[14px] font-medium transition-[background-color,color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-11", FOCUS);

export default async function FlowPage({ params }: PageProps<"/flows/[slug]">) {
  const { slug } = await params;
  const flows = await listFlows();
  const i = flows.findIndex((f) => f.slug === slug);
  if (i < 0) notFound();
  const flow = flows[i];
  const next = flows[(i + 1) % flows.length];
  const prev = flows[(i - 1 + flows.length) % flows.length];

  return (
    <div className={cn(CONTAINER, "flex flex-col gap-12 pt-8 pb-20 sm:pt-12 sm:pb-28")}>
      <header className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end lg:gap-12">
        <div className="flex min-w-0 flex-col gap-5">
          <nav aria-label="Breadcrumb" className={cn(EYEBROW, "text-muted-foreground")}>
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/flows" className={cn("rounded-sm text-foreground hover:underline", FOCUS)}>
                  ← The sheet
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>{FLOW_DOMAIN_LABEL[flow.domain]}</li>
              <li aria-hidden="true">/</li>
              <li>
                {pad2(flow.index)} of {pad2(flows.length)}
              </li>
            </ol>
          </nav>
          <h1 className="text-[clamp(2.4rem,6vw,4.6rem)] leading-[0.95] font-semibold tracking-[-0.04em] text-balance">{flow.title}</h1>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <p className="text-[15px] leading-6 text-muted-foreground text-pretty">{flow.description}</p>
          <p className={cn(EYEBROW, "flex flex-wrap items-center gap-2 text-muted-foreground")}>
            <span>
              {flow.steps.length} frames · {flow.states.length} states{flow.phone ? " · phone" : ""}
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/docs/${flow.item}`} className={cn(BUTTON, "bg-foreground text-background hover:bg-foreground/85")}>
              Read the docs
            </Link>
            <a href={`/preview/${flow.item}/0`} target="_blank" rel="noopener" className={cn(BUTTON, "border bg-card hover:bg-muted")}>
              Open live<span className="sr-only"> (opens a new tab)</span>
            </a>
          </div>
        </div>
      </header>

      <FlowViewer flow={flow} />

      <section aria-labelledby="flow-install" className="grid grid-cols-1 gap-8 border-t pt-10 lg:grid-cols-2 lg:gap-12">
        <div className="flex min-w-0 flex-col gap-3">
          <h2 id="flow-install" className={cn(EYEBROW, "text-muted-foreground")}>
            Install
          </h2>
          <InstallCommand command={flow.install} className="min-w-0" />
          <p className="max-w-[60ch] text-[13.5px] leading-6 text-muted-foreground">
            Adds {flow.blocks.map((b) => b.name).join(", ")}, plus one file, <code className="font-mono text-[12.5px] text-foreground">flows/{flow.slug}.tsx</code>, with the {flow.steps.length} screens wired to your{" "}
            {flow.callbacks} callbacks.
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <h2 className={cn(EYEBROW, "text-muted-foreground")}>Built from</h2>
          <ul className="flex flex-wrap gap-2">
            {flow.blocks.map((b) => (
              <li key={b.name}>
                {b.href ? (
                  <Link href={b.href} className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border bg-card px-3 text-[13px] hover:bg-muted pointer-coarse:h-10", FOCUS)}>
                    {b.title}
                  </Link>
                ) : (
                  <span className="inline-flex h-8 items-center gap-1.5 rounded-full border bg-card px-3 text-[13px]">
                    {b.title}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {flows.length > 1 && (
        <section aria-labelledby="flow-next" className="flex flex-col gap-5 border-t pt-10">
          <p className={cn(EYEBROW, "text-muted-foreground")}>Next on the sheet</p>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 id="flow-next" className="text-[clamp(1.6rem,3vw,2.2rem)] font-semibold tracking-[-0.03em]">
              <span className="text-muted-foreground tabular-nums">{pad2(next.index)}</span> {next.title}
            </h2>
            <Link href={`/flows/${next.slug}`} className={cn(BUTTON, "bg-foreground text-background hover:bg-foreground/85")}>
              Next flow <span aria-hidden="true">→</span>
            </Link>
          </div>
          <FilmStripLinks slug={next.slug} item={next.item} steps={next.steps} />
          <Link href={`/flows/${prev.slug}`} className={cn(EYEBROW, "w-fit rounded-sm text-muted-foreground hover:text-foreground", FOCUS)}>
            ← {pad2(prev.index)} {prev.title}
          </Link>
        </section>
      )}
    </div>
  );
}
