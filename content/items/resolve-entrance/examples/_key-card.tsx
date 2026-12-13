/** The demo object for Resolve Entrance: an issued agent key. Not an example of its own. */
export function KeyCard() {
  return (
    <div className="w-[min(300px,calc(100vw-5rem))] rounded-[20px] border bg-card p-5 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12.5px] text-muted-foreground">Key for</span>
        <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11.5px] font-medium text-emerald-700 dark:text-emerald-300">Active</span>
      </div>
      <p className="mt-1 text-[18px] font-semibold tracking-tight">Expense reviewer</p>
      <p className="mt-3 font-mono text-[12.5px] text-muted-foreground">sk_live_••••••••9c1e</p>
      <ul className="mt-3 flex flex-wrap gap-1.5 font-mono text-[11.5px]">
        {["receipts:read", "chat:post", "budget:read"].map((s) => (
          <li key={s} className="rounded-md bg-muted px-1.5 py-0.5">
            {s}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-between border-t pt-3 text-[12.5px] text-muted-foreground">
        <span>Expires in 30 days</span>
        <span className="tabular-nums">Limit $25.00</span>
      </div>
    </div>
  );
}
