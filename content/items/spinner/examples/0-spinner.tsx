import { Spinner } from "@/components/ui/some-uiux/spinner";

export const title = "Spinner";
export const flush = true;

export default function SpinnerExample() {
  return (
    <div className="flex flex-col items-center gap-2.5 px-4 py-10">
      <span className="text-[13px] text-muted-foreground">Sizes and colours</span>
      <div className="flex items-center gap-3 text-[13px]">
        <Spinner className="size-3.5" label="Loading, small" />
        <Spinner className="size-4 text-muted-foreground" label="Loading, medium" />
        <Spinner className="size-6 text-indigo-500" label="Loading, large" />
        <span className="flex items-center gap-2 text-muted-foreground">
          <Spinner className="size-3.5" label="" />
          Reading 6 sources
        </span>
      </div>
    </div>
  );
}
