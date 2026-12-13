"use client";

import { WeatherCard } from "@/components/ui/some-uiux/weather-card/weather-card";
import { CITIES } from "./_cities";

export const title = "Cities and atmospheric states";
export const flush = true;

// Each card opens on a different day, so the three skies (clear, rain, storm) show side by side.
const START = [0, 1, 0];

export default function WeatherCardCities() {
  return (
    <div className="flex flex-wrap items-start justify-center gap-5 px-4 py-10">
      {CITIES.map((c, i) => (
        <WeatherCard key={c.id} place={c.place} days={c.days} defaultValue={START[i]} />
      ))}
    </div>
  );
}
