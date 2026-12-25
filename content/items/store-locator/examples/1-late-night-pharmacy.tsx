"use client";

import { useState } from "react";
import { allDay } from "@/components/ui/some-uiux/opening-hours/opening-hours";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { StoreLocator, type LatLng, type StoreLocation } from "@/components/ui/some-uiux/store-locator/store-locator";
import { WEEKDAYS } from "@/components/ui/some-uiux/weekly-hours/weekly-hours-utils";

export const title = "Late-night pharmacy";
export const flush = true;

const daily = (start: string, end: string) => WEEKDAYS.map((day) => ({ day, start, end }));

const PHARMACIES: StoreLocation[] = [
  { id: "hai-ba-trung", name: "Hai Bà Trưng", address: "281 Hai Bà Trưng, District 3", lat: 10.7889, lng: 106.6903, phone: "+84 28 5550 0112", hours: WEEKDAYS.flatMap(allDay), services: ["Prescriptions", "Wheelchair access"], note: "After 22:00, ring the bell by the side window." },
  { id: "nguyen-trai", name: "Nguyễn Trãi", address: "402 Nguyễn Trãi, District 5", lat: 10.7553, lng: 106.6752, phone: "+84 28 5550 0128", hours: daily("06:30", "23:00"), services: ["Prescriptions", "Vaccines"] },
  { id: "le-van-sy", name: "Lê Văn Sỹ", address: "155 Lê Văn Sỹ, Phú Nhuận", lat: 10.7914, lng: 106.6717, phone: "+84 28 5550 0133", hours: daily("07:00", "22:00"), services: ["Prescriptions", "Vaccines", "Wheelchair access"] },
  { id: "thao-dien", name: "Thảo Điền", address: "36 Xuân Thủy, Thủ Đức", lat: 10.8033, lng: 106.7331, phone: "+84 28 5550 0149", hours: daily("08:00", "02:00"), services: ["Prescriptions"] },
  { id: "phu-my-hung", name: "Phú Mỹ Hưng", address: "18 Nguyễn Đức Cảnh, District 7", lat: 10.7268, lng: 106.7087, phone: "+84 28 5550 0156", hours: daily("07:30", "21:30"), services: ["Vaccines", "Wheelchair access"] },
];

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** What pressing Near me does here, so you can see each answer without changing your browser's settings. */
const ANSWERS: Record<string, () => Promise<LatLng>> = {
  allowed: () => wait(600).then(() => ({ lat: 10.7725, lng: 106.698 })),
  refused: () => wait(300).then(() => Promise.reject(Object.assign(new Error("denied"), { code: 1 }))),
  lost: () => wait(900).then(() => Promise.reject(Object.assign(new Error("no signal"), { code: 2 }))),
};

export default function PharmacyExample() {
  const [answer, setAnswer] = useState("allowed");
  return (
    <div className="mx-auto w-full max-w-5xl p-3 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 px-1">
        <h3 className="text-[20px] font-semibold tracking-[-0.015em]">Which pharmacy is open?</h3>
        <SegmentedControl
          size="sm"
          aria-label="Location answer in this demo"
          value={answer}
          onValueChange={setAnswer}
          options={[
            { value: "allowed", label: "Location on" },
            { value: "refused", label: "Refused" },
            { value: "lost", label: "No signal" },
          ]}
        />
      </div>
      <StoreLocator
        label="Pharmacies"
        stores={PHARMACIES}
        timeZone="Asia/Ho_Chi_Minh"
        locale="en-GB"
        locate={ANSWERS[answer]}
        messages={{ one: "1 pharmacy", many: "{n} pharmacies", filters: "Filter pharmacies", noMatch: "No pharmacy matches “{query}”", noMatchHint: "Try a street or a district.", noFilter: "No pharmacy offers all of that", showClosed: "Show closed ones too", pickPin: "Press a number to see the pharmacy.", denied: "Location is turned off for this site. Type a street or a district instead.", unavailable: "Your location didn’t come through. Try again, or type a street." }}
      />
    </div>
  );
}
