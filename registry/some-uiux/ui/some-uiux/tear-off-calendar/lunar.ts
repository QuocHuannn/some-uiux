/** The Vietnamese lunar date of any day, worked out for the meridian of Hanoi (UTC+7). No table, no request. */

export interface LunarDate {
  day: number;
  month: number;
  year: number;
  /** The second of two months with the same number. */
  leap: boolean;
  /** Julian day number of the solar day. */
  jd: number;
}

/* Adapted from RinNguyens/senui (MIT, Copyright (c) 2026 Nguyễn Văn Rin) components/tear-off-calendar.tsx at 91eea5d:
   the calendar maths, which follows the algorithm Hồ Ngọc Đức published. Rewritten for some-uiux: ISO dates in, no Date object. */

const RAD = Math.PI / 180;
const ZONE = 7 / 24;
const MONTH = 29.530588853;
const EPOCH = 2415021.076998695;

const julian = (d: number, m: number, y: number) => {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
};

/** The day (in Hanoi) on which new moon number `k` since 1900 falls. */
function newMoonDay(k: number): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const mean = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3 + 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * RAD);
  const M = (359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3) * RAD;
  const Mp = (306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3) * RAD;
  const F = (21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3) * RAD;
  const s = Math.sin;
  const shift =
    (0.1734 - 0.000393 * T) * s(M) + 0.0021 * s(2 * M) - 0.4068 * s(Mp) + 0.0161 * s(2 * Mp) - 0.0004 * s(3 * Mp) + 0.0104 * s(2 * F) - 0.0051 * s(M + Mp) - 0.0074 * s(M - Mp) + 0.0004 * s(2 * F + M) - 0.0004 * s(2 * F - M) - 0.0006 * s(2 * F + Mp) + 0.001 * s(2 * F - Mp) + 0.0005 * s(2 * Mp + M);
  const drift = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2;
  return Math.floor(mean + shift - drift + 0.5 + ZONE);
}

/** Which twelfth of its yearly path the sun is in at the start of a day in Hanoi, 0 from the March equinox. */
function sunTwelfth(jd: number): number {
  const T = (jd - 2451545.5 - ZONE) / 36525;
  const T2 = T * T;
  const M = (357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2) * RAD;
  const mean = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  const more = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.00029 * Math.sin(3 * M);
  const L = (((mean + more) % 360) + 360) % 360;
  return Math.floor(L / 30);
}

/** The first day of the eleventh month, the one with the winter solstice in it. */
function eleventh(year: number): number {
  const k = Math.floor((julian(31, 12, year) - 2415021) / MONTH);
  const day = newMoonDay(k);
  return sunTwelfth(day) >= 9 ? newMoonDay(k - 1) : day;
}

/** How many months after the eleventh the leap month comes: the first one the sun does not enter a new twelfth in. */
function leapAfter(start: number): number {
  const k = Math.floor((start - EPOCH) / MONTH + 0.5);
  let last = -1;
  let i = 1;
  let twelfth = sunTwelfth(newMoonDay(k + i));
  while (twelfth !== last && i < 14) {
    last = twelfth;
    i++;
    twelfth = sunTwelfth(newMoonDay(k + i));
  }
  return i - 1;
}

/** `date` is "2027-02-06". */
export function lunarDate(date: string): LunarDate {
  const [y = 2000, m = 1, d = 1] = date.split("-").map(Number);
  const jd = julian(d, m, y);
  // The mean month points at the right moon or the one after it; a late moon in 2054 is two off.
  let k = Math.floor((jd - EPOCH) / MONTH) + 1;
  let start = newMoonDay(k);
  while (start > jd) start = newMoonDay(--k);
  let from = eleventh(y);
  let to = from;
  let year = y;
  if (from >= start) from = eleventh(y - 1);
  else {
    year = y + 1;
    to = eleventh(y + 1);
  }
  const after = Math.floor((start - from) / 29);
  let month = after + 11;
  let leap = false;
  if (to - from > 365) {
    const at = leapAfter(from);
    if (after >= at) {
      month = after + 10;
      leap = after === at;
    }
  }
  if (month > 12) month -= 12;
  if (month >= 11 && after < 4) year -= 1;
  return { day: jd - start + 1, month, year, leap, jd };
}

const CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
const CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];

/** The names of the day, the month and the year in the cycle of sixty: "Đinh Mùi". */
export const canChi = (l: LunarDate) => ({
  day: `${CAN[(l.jd + 9) % 10]} ${CHI[(l.jd + 1) % 12]}`,
  month: `${CAN[(l.year * 12 + l.month + 3) % 10]} ${CHI[(l.month + 1) % 12]}`,
  year: `${CAN[(l.year + 6) % 10]} ${CHI[(l.year + 8) % 12]}`,
});
