import { Separator } from "@/components/ui/some-uiux/separator";

export const title = "Separator";
export const flush = true;

export default function SeparatorExample() {
  return (
    <div className="flex justify-center px-4 pb-10 pt-7">
      <div className="w-full max-w-sm">
        <div className="py-3 text-[13px] leading-5">Researcher</div>
        <Separator />
        <div className="py-3 text-[13px] leading-5">Writer</div>
        <Separator />
        <div className="flex h-5 items-center gap-3 pt-3 text-[13px] text-muted-foreground box-content">
          <span>Docs</span>
          <Separator orientation="vertical" />
          <span>API</span>
          <Separator orientation="vertical" />
          <span>Changelog</span>
        </div>
      </div>
    </div>
  );
}
