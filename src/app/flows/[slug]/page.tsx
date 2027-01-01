import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextLink } from "@/components/docs/next-link";
import { HeadGround } from "@/components/site/head-ground";
import { TakeIt } from "@/components/site/take-it";
import { Wall } from "@/components/site/wall";
import { exampleBoxes } from "@/lib/example-boxes";
import { nameFit, things } from "@/lib/grounds";
import { SITE_NAME, SOCIAL_IMAGE } from "@/lib/site";
import { takeIt } from "@/lib/take-it";
import { FlowTile } from "../_components/flow-browser";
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
  // The same subject first, then the next ones in order.
  const after = [...flows.slice(i + 1), ...flows.slice(0, i)];
  const more = [...after.filter((f) => f.domain === flow.domain), ...after.filter((f) => f.domain !== flow.domain)].slice(0, 3);
  const taken = await takeIt(flow.item);
  const built = things(flow.blocks.map((b) => b.name));
  const rest = flow.blocks.filter((b) => !built.some((t) => t.slug === b.name));

  return (
    <>
      <HeadGround ground={flow.ground} live over=".site-stage" />
      <FlowWalk
        key={slug}
        flow={flow}
        boxes={exampleBoxes(flow.item)}
        head={{
          crumbs: [
            { label: "Library", href: "/docs/gallery" },
            { label: "Flows", href: "/flows" },
          ],
          prev: { href: `/flows/${prev.slug}`, title: prev.title },
          next: { href: `/flows/${next.slug}`, title: next.title },
          place: [i + 1, flows.length],
          name: nameFit(flow.title),
          take: taken && <TakeIt item={taken} />,
        }}
      >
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
        <Wall things={built} />
        {rest.length > 0 && <p className="site-lead">And without a page of {rest.length === 1 ? "its" : "their"} own: {rest.map((b) => b.title).join(", ")}.</p>}
      </section>

      <section aria-labelledby="flow-more" className="flow-part">
        <div className="flex items-center justify-between gap-4">
          <h2 id="flow-more" className="site-h2">
            More flows
          </h2>
          <NextLink href="/flows" className="site-link">
            See all {flows.length}
          </NextLink>
        </div>
        <ul className="shelf" aria-labelledby="flow-more">
          {more.map((f) => (
            <FlowTile key={f.slug} flow={f} heading="h3" />
          ))}
        </ul>
      </section>
      </FlowWalk>
    </>
  );
}
