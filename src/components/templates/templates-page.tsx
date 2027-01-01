import { NextLink } from "@/components/docs/next-link";
import { visiblePages } from "@/lib/docs";
import { thing } from "@/lib/grounds";
import { START_HREF } from "@/lib/kit-paths";
import { templateGroups } from "@/lib/templates";
import { TemplateBrowser } from "./template-browser";

/** /templates, and with `kind` one kind's page: the title over the browser. */
export function TemplatesPage({ kind }: { kind?: string }) {
  const groups = templateGroups().map((g) => ({ ...g, items: g.items.map((i) => ({ ...i, thing: thing(i.slug) })) }));
  const g = groups.find((x) => x.id === kind);
  const total = groups.reduce((n, x) => n + x.items.length, 0);
  return (
    <TemplateBrowser groups={groups} current={g?.id} items={visiblePages().filter((p) => p.section !== "Docs").length}>
      <h1>{g ? g.title : "Templates"}</h1>
      <p className="site-lead">
        {g ? g.blurb : `${total} whole sites and apps to copy and fill with your own words.`} A template adds one site and leaves your project’s colours and fonts alone. To set those too, take a{" "}
        <NextLink href={START_HREF} className="shelf-link">
          style kit
        </NextLink>
        .
      </p>
    </TemplateBrowser>
  );
}
