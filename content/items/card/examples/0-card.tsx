import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/some-uiux/card";

export const title = "Card";

const tile = "grid size-6 place-items-center rounded-md border bg-card shadow-xs";

export default function CardExample() {
  return (
    <div className="mx-auto w-full max-w-[384px] py-6">
      <Card>
        <CardHeader>
          <CardTitle>Pricing research</CardTitle>
          <CardDescription>Three agents, 42 tool calls, finished 4 minutes ago.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <div className="flex gap-1.5" role="img" aria-label="3 agents">
            <span className={tile}>
              <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden><path d="M8 1.5c.5 3.3 2.7 5.5 6.5 6.5-3.8 1-6 3.2-6.5 6.5C7.5 11.2 5.3 9 1.5 8 5.3 7 7.5 4.8 8 1.5Z" fill="#4f8df5" /></svg>
            </span>
            <span className={tile}>
              <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden><path d="M8 2v12M2.8 5l10.4 6M2.8 11l10.4-6" stroke="#d9704f" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </span>
            <span className={tile}>
              <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden><circle cx="8" cy="8" r="5.2" stroke="currentColor" strokeWidth="1.5" fill="none" /><circle cx="8" cy="8" r="1.6" fill="currentColor" /></svg>
            </span>
          </div>
          <Badge tone="success" dot>Done</Badge>
        </CardContent>
        <CardFooter className="justify-end">
          <Button variant="quiet" size="sm" className="pr-3">Dismiss</Button>
          <Button size="sm" iconRight={<ArrowRight strokeWidth={2.25} />}>
            Open report
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
