"use client";

import { TravelTicket, type TravelTicketMessages, type TravelTrip } from "@/components/ui/some-uiux/travel-ticket/travel-ticket";

export const title = "A family on a night train";
export const flush = true;

const passenger = (id: string, name: string, seat: string, travelClass: string) => ({ id, name, seat, coach: "5", travelClass, code: `ST7|20270212|SGN-DNG|5|${seat}|${id}` });
const TRAIN: TravelTrip = {
  id: "st7-2027-02-12",
  kind: "train",
  carrier: "Tàu Tết",
  number: "ST 7",
  from: { name: "Sài Gòn", place: "Ga Sài Gòn", time: "2027-02-12T19:25", timeZone: "Asia/Ho_Chi_Minh" },
  to: { name: "Đà Nẵng", place: "Ga Đà Nẵng", time: "2027-02-13T12:42", timeZone: "Asia/Ho_Chi_Minh" },
  gate: "3",
  boards: "2027-02-12T18:55",
  reference: "TET27-4410",
  passengers: [passenger("p1", "Đặng Thị Mai", "24", "Giường nằm khoang 4"), passenger("p2", "Trần Quốc Bảo", "25", "Giường nằm khoang 4"), passenger("p3", "Trần An Nhiên", "26", "Trẻ em")],
};

const VI: Partial<TravelTicketMessages> = {
  train: "Vé tàu",
  gateTrain: "Ke",
  coachTrain: "Toa",
  seat: "Chỗ",
  onTime: "Đúng giờ",
  boards: "Lên tàu từ",
  passenger: "Hành khách",
  reference: "Mã đặt chỗ",
  dayLong: "ngày hôm sau",
  hours: "{n} giờ",
  minutes: "{n} phút",
  of: "{n} / {total}",
  next: "Khách tiếp theo",
  previous: "Khách trước",
  print: "In vé",
  code: "Mã vé của {name}",
};

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-3xl p-3 sm:p-6">
      <TravelTicket trip={TRAIN} locale="vi-VN" messages={VI} actions={["print"]} />
    </div>
  );
}
