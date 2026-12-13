import { SkeletonList, SkeletonMediaGrid, SkeletonProfile, SkeletonText } from "@/components/ui/some-uiux/skeleton";

export const title = "One light, every block";
export const flush = true;

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section>
      <h4 className="mb-3 text-[12px] leading-4 tracking-[0.04em] text-muted-foreground uppercase">{label}</h4>
      {children}
    </section>
  );
}

export default function SkeletonSharedSweepExample() {
  return (
    <div className="grid grid-cols-1 gap-x-8 gap-y-8 p-8 sm:grid-cols-2">
      <Section label="Profile">
        <SkeletonProfile lines={3} className="max-w-none" />
      </Section>
      <Section label="List">
        <SkeletonList rows={3} />
      </Section>
      <Section label="Text">
        <SkeletonText lines={4} />
      </Section>
      <Section label="Media grid">
        <SkeletonMediaGrid items={4} columns={2} />
      </Section>
    </div>
  );
}
