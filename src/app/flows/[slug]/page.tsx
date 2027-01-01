import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextLink } from "@/components/docs/next-link";
import { HeadGround } from "@/components/site/head-ground";
import { Icon } from "@/components/site/icons";
import { fullRows } from "@/components/kits/full-rows";
import { TakeIt } from "@/components/site/take-it";
import { nameVars } from "@/components/site/thing";
import { Tile } from "@/components/site/tile";
import { nameFit, things } from "@/lib/grounds";
import { SITE_NAME, SOCIAL_IMAGE } from "@/lib/site";
import { takeIt } from "@/lib/take-it";
import { FlowRow } from "../_components/flow-row";
import { FlowWalk } from "../_components/flow-walk";
import { listFlows } from "../_lib/data";
import { FLOW_STATE_LABEL } from "../_lib/spec";
import "../flows.css";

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

/** /flows/<slug>: the journey to walk through, its screens one by one, what it is built from, and the next journey. */
export default async function FlowPage({ params }: PageProps<"/flows/[slug]">) {
  const { slug } = await params;
  const flows = await listFlows();
  const i = flows.findIndex((f) => f.slug === slug);
  if (i < 0) notFound();
  const flow = flows[i];
  const next = flows[(i + 1) % flows.length];
  const prev = flows[(i - 1 + flows.length) % flows.length];
  const taken = await takeIt(flow.item);
  const built = things(flow.blocks.map((b) => b.name));
  const rows = fullRows(built.map((t) => t.merit));
  const rest = flow.blocks.filter((b) => !built.some((t) => t.slug === b.name));

  return (
    <>
      <HeadGround ground={flow.ground} />
      <FlowWalk
        key={slug}
        flow={flow}
        head={
          <>
            <nav aria-label="Where this is" className="site-crumb">
              <NextLink href="/flows">Flows</NextLink>
              <span className="ml-1 flex items-center max-[719px]:ml-auto">
                <NextLink href={`/flows/${prev.slug}`} className="site-ib" aria-label={`Previous: ${prev.title}`} title={prev.title}>
                  <Icon name="left" />
                </NextLink>
                <span className="whitespace-nowrap">
                  {i + 1} of {flows.length}
                </span>
                <NextLink href={`/flows/${next.slug}`} className="site-ib" aria-label={`Next: ${next.title}`} title={next.title}>
                  <Icon name="right" />
                </NextLink>
              </span>
            </nav>
            <div className="site-fit">
              <h1 className="site-name" style={nameVars(nameFit(flow.title))}>
                {flow.title}
              </h1>
            </div>
            <p className="site-what mt-4">{flow.description}</p>
          </>
        }
      >
        {taken && <TakeIt item={taken} />}
      </FlowWalk>

      <section aria-labelledby="built-from" className="flow-part">
        <div className="flow-built">
          <h2 id="built-from" className="site-h2">
            Built from
          </h2>
          <p className="site-lead">
            One command adds {flow.blocks.length} {flow.blocks.length === 1 ? "block" : "blocks"} and one file, <code>flows/{flow.slug}.tsx</code>, with the {flow.steps.length} screens wired to {flow.callbacks} {flow.callbacks === 1 ? "callback" : "callbacks"} of yours. Its states: {flow.states.map((s) => FLOW_STATE_LABEL[s].toLowerCase()).join(", ")}. {flow.phone ? "It has a phone layout." : "It is laid out for a desktop."}
          </p>
          <NextLink href={`/docs/${flow.item}`} className="site-link">
            Read the docs
          </NextLink>
        </div>
        <ul className="site-full" style={rows.style}>
          {built.map((t, k) => (
            <li key={t.slug} data-big={rows.cells[k].big ? "" : undefined} style={rows.cells[k].style}>
              <Tile thing={t} />
            </li>
          ))}
        </ul>
        {rest.length > 0 && <p className="site-lead">And without a page of {rest.length === 1 ? "its" : "their"} own: {rest.map((b) => b.title).join(", ")}.</p>}
      </section>

      {flows.length > 1 && (
        <section aria-labelledby="flow-next" className="flow-part">
          <h2 id="flow-next" className="site-h2">
            The next journey
          </h2>
          <FlowRow flow={next} heading="h3" />
        </section>
      )}
    </>
  );
}
