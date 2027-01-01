import type { Metadata } from "next";
import { NextLink } from "@/components/docs/next-link";
import { nameVars } from "@/components/site/thing";
import { nameFit } from "@/lib/grounds";
import { FlowBrowser } from "./_components/flow-browser";
import { listFlows } from "./_lib/data";
import "./flows.css";

export const metadata: Metadata = {
  title: "Flows",
  description: "Whole user journeys built from the kit's blocks: every screen, every state and a phone layout, added with one command.",
  alternates: { canonical: "/flows" },
};

const ASK = [
  { name: "Connect once", text: "Add the registry to components.json and run the shadcn MCP server for your agent.", code: "npx shadcn@latest mcp init --client claude" },
  { name: "Ask in your words", text: "“Let people book an intro call with us from the pricing page, phone first.” The agent finds the flow by its title, blocks and steps.", code: "search the registry for flow-" },
  { name: "Add the journey", text: "It installs every block and one file with the screens wired, then points the callbacks at your API.", code: "npx shadcn@latest add …/r/flow-<slug>.json" },
];

/** /flows: every journey with all of its screens, and a way to ask an agent for one. */
export default async function FlowsPage() {
  const flows = await listFlows();
  const title = "Whole journeys";
  return (
    <div className="flow-page">
      <header className="flow-top">
        <div className="site-fit">
          <h1 className="site-name" style={nameVars(nameFit(title))}>
            {title}
          </h1>
        </div>
        <p className="site-lead">
          {flows.length} things people do in an app, from the first screen to done. Each one runs, and comes as its blocks plus one file that wires them to your code.
        </p>
      </header>

      <div id="sheet" className="scroll-mt-(--site-head)">
        <FlowBrowser flows={flows} />
      </div>

      <section aria-labelledby="ask-title" className="flow-ask">
        <div>
          <h2 id="ask-title" className="site-h2">
            Or ask your agent for one
          </h2>
          <p className="site-lead pt-3">
            Flows are in the registry like everything else. An agent with the shadcn MCP server finds them, reads their docs and installs the blocks.
          </p>
          <p className="flex flex-wrap gap-x-6 pt-1">
            <NextLink href="/docs/ai-and-mcp" className="site-link">
              Set up AI and MCP
            </NextLink>
            <NextLink href="/docs/group/flows" className="site-link">
              Read the flow docs
            </NextLink>
          </p>
        </div>
        <ol>
          {ASK.map((a) => (
            <li key={a.name}>
              <h3>{a.name}</h3>
              <p>{a.text}</p>
              <code>{a.code}</code>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
