/* Tall made-up pages drawn with HTML, standing in for full-page captures in the examples. */

const bar = (w: string, cls = "bg-foreground/15") => <span className={`block h-1.5 rounded-full ${cls}`} style={{ width: w }} />;

function Lines({ n = 3, cls }: { n?: number; cls?: string }) {
  return (
    <span className="grid gap-1.5">
      {Array.from({ length: n }, (_, i) => (
        <span key={i}>{bar(i === n - 1 ? "62%" : "100%", cls)}</span>
      ))}
    </span>
  );
}

/** A meal-kit shop: warm hero, a menu grid, steps, reviews and a footer. */
export function PantryPage() {
  return (
    <div className="bg-[color-mix(in_oklab,var(--color-amber-50)_70%,var(--background))] text-[color:var(--color-stone-900)] dark:bg-[color-mix(in_oklab,var(--color-amber-950)_40%,var(--background))] dark:text-[color:var(--color-stone-100)]">
      <div className="flex items-center justify-between px-[6%] py-[4%] text-[10px] font-semibold">
        <span>Little Pantry</span>
        <span className="flex gap-3 font-normal opacity-70">
          <span>Menu</span>
          <span>Plans</span>
          <span>Gift</span>
        </span>
      </div>
      <div className="grid gap-3 px-[6%] pt-[8%] pb-[10%]">
        <p className="text-[22px] font-semibold leading-[1.05] tracking-tight">Dinner, sorted by Thursday.</p>
        <p className="max-w-[80%] text-[10px] opacity-75">Six seasonal recipes a week, measured out and delivered cold.</p>
        <span className="mt-1 w-fit rounded-full bg-[color:var(--color-amber-600)] px-3 py-1.5 text-[10px] font-semibold text-white">Pick your box</span>
      </div>
      <div className="grid grid-cols-2 gap-3 px-[6%] pb-[10%]">
        {["var(--color-amber-300)", "var(--color-lime-300)", "var(--color-rose-300)", "var(--color-orange-300)"].map((c, i) => (
          <div key={i} className="grid gap-2 rounded-lg bg-white/70 p-2 dark:bg-white/5">
            <span className="block aspect-[4/3] rounded-md" style={{ background: `radial-gradient(circle at 40% 40%, ${c}, color-mix(in oklab, ${c} 60%, black))` }} />
            {bar("80%")}
            {bar("45%")}
          </div>
        ))}
      </div>
      <div className="grid gap-4 bg-[color:var(--color-amber-600)] px-[6%] py-[10%] text-white">
        <p className="text-[15px] font-semibold">How a week goes</p>
        {["Choose by Sunday", "Packed on Tuesday", "Cook in 25 minutes"].map((t, i) => (
          <div key={t} className="flex items-center gap-3">
            <span className="grid size-6 place-items-center rounded-full bg-white/20 text-[10px] font-semibold">{i + 1}</span>
            <span className="text-[11px]">{t}</span>
          </div>
        ))}
      </div>
      <div className="grid gap-3 px-[6%] py-[10%]">
        <p className="text-[15px] font-semibold">From the table</p>
        {[0, 1, 2].map((i) => (
          <div key={i} className="grid gap-2 rounded-lg border border-black/10 p-3 dark:border-white/10">
            <Lines n={2} />
            {bar("30%", "bg-[color:var(--color-amber-600)]/60")}
          </div>
        ))}
      </div>
      <div className="grid gap-2 bg-[color:var(--color-stone-900)] px-[6%] py-[8%] text-[color:var(--color-stone-300)]">
        <span className="text-[11px] font-semibold text-white">Little Pantry</span>
        <Lines n={3} cls="bg-white/20" />
      </div>
    </div>
  );
}

/** A design studio portfolio: big type, a project column and a contact block. */
export function StudioPage() {
  const tiles = ["var(--color-sky-400)", "var(--color-violet-400)", "var(--color-teal-400)", "var(--color-fuchsia-400)", "var(--color-indigo-400)"];
  return (
    <div className="bg-background text-foreground">
      <div className="flex items-center justify-between px-[6%] py-[4%] text-[10px] font-semibold">
        <span>north/field</span>
        <span className="opacity-60">Index</span>
      </div>
      <p className="px-[6%] pt-[10%] pb-[12%] text-[26px] font-semibold leading-[0.98] tracking-tight">
        Identity, type and motion for small brave teams.
      </p>
      <div className="grid gap-4 px-[6%] pb-[10%]">
        {tiles.map((c, i) => (
          <div key={i} className="grid gap-2">
            <span className="block aspect-[16/10] rounded-lg" style={{ background: `linear-gradient(135deg, ${c}, color-mix(in oklab, ${c} 40%, var(--background)))` }} />
            <span className="flex justify-between text-[10px]">
              <span className="font-semibold">Project {String(i + 1).padStart(2, "0")}</span>
              <span className="opacity-60">{2026 - i}</span>
            </span>
          </div>
        ))}
      </div>
      <div className="grid gap-2 border-t border-border px-[6%] py-[10%]">
        <span className="text-[15px] font-semibold">Say hello</span>
        <Lines n={2} />
      </div>
    </div>
  );
}

/** A product changelog: sidebar-less docs layout with dated entries. */
export function ChangelogPage() {
  const tags = ["bg-[color:var(--color-emerald-500)]", "bg-[color:var(--color-sky-500)]", "bg-[color:var(--color-violet-500)]"];
  return (
    <div className="bg-card text-card-foreground">
      <div className="flex items-center gap-2 border-b border-border px-[6%] py-[4%] text-[10px] font-semibold">
        <span className="size-3 rounded-sm bg-foreground" />
        <span>Ledgerline</span>
        <span className="ml-auto font-normal text-muted-foreground">Changelog</span>
      </div>
      <div className="grid gap-1 px-[6%] pt-[8%] pb-[6%]">
        <span className="text-[18px] font-semibold tracking-tight">What shipped</span>
        <span className="text-[10px] text-muted-foreground">Every change, newest first.</span>
      </div>
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} className="grid gap-2 border-t border-border px-[6%] py-[6%]">
          <span className="flex items-center gap-2 text-[10px]">
            <span className={`h-2 w-2 rounded-full ${tags[i % 3]}`} />
            <span className="font-semibold">v4.{12 - i}</span>
            <span className="text-muted-foreground">{["Dec 18", "Dec 11", "Dec 4", "Nov 27", "Nov 20", "Nov 13", "Nov 6"][i]}</span>
          </span>
          <Lines n={i % 2 ? 2 : 3} />
          {i % 3 === 0 && <span className="block aspect-[16/7] rounded-md bg-muted" />}
        </div>
      ))}
    </div>
  );
}
