import { nameVars } from "@/components/site/thing";
import { visiblePages } from "@/lib/docs";
import { nameFit, thing } from "@/lib/grounds";
import { templateGroups } from "@/lib/templates";
import { TemplateBrowser } from "./template-browser";

/** /templates, and with `kind` one kind's page: the title over the browser. */
export function TemplatesPage({ kind }: { kind?: string }) {
  const groups = templateGroups().map((g) => ({ ...g, items: g.items.map((i) => ({ ...i, thing: thing(i.slug) })) }));
  const g = groups.find((x) => x.id === kind);
  const total = groups.reduce((n, x) => n + x.items.length, 0);
  const title = g ? g.title : "What are you building?";
  return (
    <TemplateBrowser groups={groups} current={g?.id} items={visiblePages().filter((p) => p.section !== "Docs").length}>
      <div className="site-fit lg:row-span-2">
        <h1 className="site-name" style={nameVars(nameFit(title))}>
          {title}
        </h1>
      </div>
      <p className="site-lead">{g ? g.blurb : `${total} whole sites and apps. Open one live, then copy it into your project and change the words.`}</p>
    </TemplateBrowser>
  );
}
