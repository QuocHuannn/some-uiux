"use client";

import { TearOffCalendar, type DayNote, type TearOffMessages } from "@/components/ui/some-uiux/tear-off-calendar/tear-off-calendar";

export const title = "Lịch bloc with lunar dates";

const VI: Partial<TearOffMessages> = {
  tear: "Xé tờ lịch",
  back: "Dán lại một tờ",
  today: "Hôm nay",
  behind: "Chậm {n} ngày",
  behindOne: "Tờ của hôm qua",
  lunar: "Tháng",
  leap: "nhuận",
  day: "Ngày",
  month: "Tháng",
  year: "Năm",
};
const TET: Record<string, DayNote | string> = {
  "2027-01-30": "Tiễn ông Táo về trời",
  "2027-02-04": "Gói bánh chưng",
  "2027-02-05": { text: "Giao thừa. Cả nhà về đủ.", holiday: true },
  "2027-02-06": { text: "Mùng một Tết cha", holiday: true },
  "2027-02-07": { text: "Mùng hai Tết mẹ", holiday: true },
  "2027-02-08": { text: "Mùng ba Tết thầy", holiday: true },
  "2027-02-09": "Khai bút đầu xuân",
};

export default function Example() {
  return (
    <div className="flex justify-center px-4 pt-6 pb-10">
      <TearOffCalendar defaultDate="2027-02-05" notes={TET} lunar locale="vi-VN" messages={VI} />
    </div>
  );
}
