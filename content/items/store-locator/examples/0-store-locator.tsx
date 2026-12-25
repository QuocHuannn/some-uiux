"use client";

import { StoreLocator, type LatLng, type StoreLocation } from "@/components/ui/some-uiux/store-locator/store-locator";
import type { WeeklyHoursRange } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";

export const title = "Store Locator";
export const flush = true;

const week = (start: string, end: string, sat: [string, string] | null, monday = true): WeeklyHoursRange[] => [...(["mon", "tue", "wed", "thu", "fri"] as const).filter((d) => monday || d !== "mon").map((day) => ({ day, start, end })), ...(sat ? [{ day: "sat" as const, start: sat[0], end: sat[1] }] : [])];
const HOLIDAYS = [
  { from: "2026-12-25", to: "2026-12-26", name: "Christmas" },
  { from: "2027-01-01", name: "New Year’s Day" },
];

const STORES: StoreLocation[] = (
  [
  { id: "ams-west", name: "Amsterdam West", address: "Kinkerstraat 114, 1053 ED Amsterdam", lat: 52.3677, lng: 4.8686, phone: "+31 20 555 0141", hours: week("08:30", "18:00", ["09:30", "17:00"]), services: ["Repairs", "E-bikes", "Cargo bikes"] },
  { id: "ams-oost", name: "Amsterdam Oost", address: "Javastraat 62, 1094 HK Amsterdam", lat: 52.3634, lng: 4.9365, phone: "+31 20 555 0177", hours: week("08:30", "18:00", ["09:30", "17:00"]), services: ["Repairs", "Children’s bikes"], note: "Workshop entrance is round the corner on Celebesstraat." },
  { id: "haarlem", name: "Haarlem", address: "Botermarkt 9, 2011 XJ Haarlem", lat: 52.3799, lng: 4.6335, phone: "+31 23 555 0120", hours: week("09:00", "17:30", ["09:30", "17:00"], false), services: ["Repairs", "E-bikes"] },
  { id: "leiden", name: "Leiden", address: "Haarlemmerstraat 201, 2312 DR Leiden", lat: 52.1626, lng: 4.4939, phone: "+31 71 555 0163", hours: week("09:00", "18:00", ["10:00", "17:00"]), services: ["Repairs", "Children’s bikes"] },
  { id: "den-haag", name: "The Hague", address: "Prins Hendrikplein 5, 2518 JA Den Haag", lat: 52.0799, lng: 4.2963, phone: "+31 70 555 0108", hours: week("08:30", "18:00", ["09:30", "17:00"]), services: ["Repairs", "E-bikes", "Cargo bikes", "Children’s bikes"] },
  { id: "rotterdam", name: "Rotterdam Noord", address: "Zwaanshals 330, 3035 KM Rotterdam", lat: 51.9335, lng: 4.4771, phone: "+31 10 555 0195", hours: week("08:00", "18:00", ["09:00", "17:00"]), services: ["Repairs", "Cargo bikes"], note: "Trailers and cargo bikes: ring the bell at number 332, the door is wider." },
  { id: "utrecht", name: "Utrecht", address: "Amsterdamsestraatweg 88, 3513 AJ Utrecht", lat: 52.1003, lng: 5.1003, phone: "+31 30 555 0132", hours: week("07:30", "19:00", ["09:00", "17:00"]), services: ["Repairs", "E-bikes", "Children’s bikes"] },
  ] satisfies StoreLocation[]
).map((s) => ({ ...s, holidays: HOLIDAYS }));

/** Stands in for your geocoder. Any service that answers with a point will do. */
const TOWNS: Record<string, LatLng & { label: string }> = {
  gouda: { label: "Gouda", lat: 52.0115, lng: 4.7105 },
  delft: { label: "Delft", lat: 52.0116, lng: 4.3571 },
  hilversum: { label: "Hilversum", lat: 52.2292, lng: 5.1669 },
  zaandam: { label: "Zaandam", lat: 52.442, lng: 4.8292 },
  amersfoort: { label: "Amersfoort", lat: 52.1561, lng: 5.3878 },
};
const geocode = async (query: string) => {
  await new Promise((r) => setTimeout(r, 500));
  return TOWNS[query.toLowerCase()] ?? null;
};

export default function StoreLocatorExample() {
  return (
    <div className="mx-auto w-full max-w-6xl p-3 sm:p-6">
      <div className="mb-4 px-1">
        <h3 className="text-[20px] font-semibold tracking-[-0.015em]">Our workshops</h3>
        <p className="mt-1 text-[13.5px] text-muted-foreground">Walk in with a flat tyre, walk out in half an hour. Try Gouda, or a town of your own.</p>
      </div>
      <StoreLocator label="Bicycle workshops" stores={STORES} timeZone="Europe/Amsterdam" locale="en-GB" geocode={geocode} />
    </div>
  );
}
