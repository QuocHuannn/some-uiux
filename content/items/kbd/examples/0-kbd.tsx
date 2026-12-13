import { Kbd } from "@/components/ui/some-uiux/kbd";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Kbd";

export default function KbdExample() {
  return (
    <div className="flex flex-col items-center gap-7 pb-[21px] pt-[22px] text-[13px]">
      <div className="flex flex-col items-center gap-2.5">
        <p className="text-muted-foreground">Keys and combinations</p>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            Search <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            New line <Kbd>Shift</Kbd>
            <Kbd>↵</Kbd>
            <Kbd className="ml-1">Esc</Kbd>
          </span>
        </div>
      </div>
      <div className="flex flex-col items-center gap-3">
        <p className="text-muted-foreground">Inside buttons</p>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm">
            Decline <Kbd size="sm">Esc</Kbd>
          </Button>
          <Button size="sm">
            Allow <Kbd size="sm" tone="inverse">↵</Kbd>
          </Button>
        </div>
      </div>
    </div>
  );
}
