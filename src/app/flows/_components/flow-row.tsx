import { NextLink } from "@/components/docs/next-link";
import { Icon } from "@/components/site/icons";
import { groundVars } from "@/components/site/thing";
import { cn } from "@/lib/utils";
import type { FlowEntry } from "../_lib/data";
import { ScreenPic } from "./screen-pic";
import "../flows.css";

/** A flow on its ground: its name, what it does, and all of its screens from the first to the last; each opens the flow there. */
export function FlowRow({ flow, heading: Heading = "h2", first = false, className }: { flow: FlowEntry; heading?: "h2" | "h3"; first?: boolean; className?: string }) {
  const { slug, item, title, description, steps, ground, phone } = flow;
  return (
    <article className={cn("site-g flow-row", className)} style={groundVars(ground)}>
      <header>
        <Heading className="site-h3">
          <NextLink href={`/flows/${slug}`}>
            {title}
            {"\u00a0"}
            <Icon name="right" />
          </NextLink>
        </Heading>
        <p>
          {description} {!phone && "For a desktop."}
        </p>
      </header>
      <ol className="flow-path" data-steps={steps.length}>
        {steps.map((s, n) => (
          <li key={s.id}>
            <NextLink href={`/flows/${slug}?step=${n}`}>
              <ScreenPic item={item} n={n} sizes="(min-width: 1020px) 30vw, (min-width: 720px) 44vw, 78vw" first={first} />
              <span className="flow-step">
                <i>{n + 1}</i>
                <b>{s.label}</b>
                <span>{s.hint}</span>
              </span>
            </NextLink>
          </li>
        ))}
      </ol>
    </article>
  );
}
