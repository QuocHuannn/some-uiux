"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";

export const title = "Events";
export const flush = true;

const EVENTS = [
  { id: "swim", name: "Cold water swim", day: "2027-01-16", from: "08:00", to: "09:00", place: "North slipway", host: "Bring a robe. Soup afterwards in the boathouse.", seats: 20, taken: 13 },
  { id: "repair", name: "Repair table", day: "2027-01-23", from: "10:30", to: "13:00", place: "Mill Lane library", host: "Lamps, toasters and zips. One thing each.", seats: 12, taken: 11 },
  { id: "film", name: "Harbour films, 1931", day: "2027-01-28", from: "19:30", to: "21:00", place: "Old customs house", host: "Forty silent minutes, with a pianist.", seats: 60, taken: 60 },
];
// The day is a calendar day at the venue, so it is read and printed in UTC: no visitor's time zone can move it.
const part = (day: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));

export default function EventsExample() {
  const [mine, setMine] = useState<string[]>([]);
  return (
    <ul className="mx-auto grid w-full max-w-3xl gap-4 p-3 sm:grid-cols-3 sm:py-8">
      {EVENTS.map((e) => {
        const going = mine.includes(e.id);
        const free = e.seats - e.taken - (going ? 1 : 0);
        const full = free === 0 && !going;
        return (
          <li key={e.id}>
            <Card className="flex h-full flex-col">
              <CardHeader className="flex-row items-start gap-3.5">
                <time dateTime={e.day} className="flex w-11 flex-none flex-col items-center rounded-lg border py-1.5 leading-none">
                  <span className="text-[11.5px] text-muted-foreground">{part(e.day, { month: "short" })}</span>
                  <span className="mt-1 text-lg font-semibold tabular-nums">{part(e.day, { day: "numeric" })}</span>
                </time>
                <div className="min-w-0">
                  <CardTitle>{e.name}</CardTitle>
                  <CardDescription className="mt-0.5 tabular-nums">
                    {part(e.day, { weekday: "long" })}
                    <br />
                    {e.from} to {e.to}
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="flex-1 leading-relaxed">
                <p className="font-medium">{e.place}</p>
                <p className="mt-0.5 text-muted-foreground">{e.host}</p>
              </CardContent>
              <CardFooter className="min-h-[53px] flex-wrap justify-between">
                <span role="status" className="text-[12.5px] text-muted-foreground tabular-nums">{going ? "You are going" : full ? "Full" : `${free} of ${e.seats} free`}</span>
                {full ? null : (
                  <Button size="sm" variant={going ? "secondary" : "primary"} aria-label={`${going ? "Cancel my place" : "Save a place"}: ${e.name}`} onClick={() => setMine(going ? mine.filter((m) => m !== e.id) : [...mine, e.id])}>
                    {going ? "Cancel" : "Save a place"}
                  </Button>
                )}
              </CardFooter>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
