import { visiblePages } from "@/lib/docs";
import { templateGroups } from "@/lib/templates";
import { TemplateBrowser } from "./template-browser";

/** /templates, and with `kind` one kind's page: the title over the browser. */
export function TemplatesPage({ kind }: { kind?: string }) {
  const groups = templateGroups();
  const g = groups.find((x) => x.id === kind);
  const total = groups.reduce((n, x) => n + x.items.length, 0);
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-7 px-5 pt-10 pb-24 sm:pt-14 lg:gap-10 lg:px-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-[34px] leading-[1.1] font-semibold tracking-[-0.035em] text-balance sm:text-[42px]">{g ? g.title : "What are you building?"}</h1>
        <p className="max-w-[62ch] text-[15.5px] leading-relaxed text-pretty text-muted-foreground">
          {g ? g.blurb : `${total} whole sites and apps, sorted by what they are for. Open one to use it live, then you or your agent copy it into your project and change the words.`}
        </p>
      </header>
      <TemplateBrowser groups={groups} current={g?.id} items={visiblePages().filter((p) => p.section !== "Docs").length} />
    </div>
  );
}
