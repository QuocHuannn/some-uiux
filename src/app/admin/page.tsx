import { CONTAINER } from "@/components/landing/section";
import { cn } from "@/lib/some-uiux/utils";
import { AdminApp } from "./_components/admin-app";

/** The admin dashboard. Static HTML holds only the frame: data and access checks happen in the browser against the auth Worker. */
export default function AdminPage() {
  return (
    <div className={cn(CONTAINER, "max-w-7xl py-10 sm:py-14")}>
      <header className="mb-8 flex flex-col gap-2">
        <p className="font-mono text-[11px] tracking-[0.1em] text-muted-foreground uppercase">some-uiux</p>
        <h1 className="text-[clamp(1.9rem,4vw,2.6rem)] leading-none font-semibold tracking-[-0.035em]">Admin</h1>
        <p className="max-w-[60ch] text-[14.5px] leading-6 text-muted-foreground">Sign-ups, copies, style kits and the star prompt, plus the people behind them.</p>
      </header>
      <AdminApp />
    </div>
  );
}
