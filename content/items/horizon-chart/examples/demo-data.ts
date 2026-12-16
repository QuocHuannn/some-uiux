import type { HorizonDay, HorizonSeries } from "@/components/ui/some-uiux/horizon-chart/horizon-chart";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** 1 August to 28 November 2026: 120 days. 1 August 2026 is a Saturday. */
export const DAYS: HorizonDay[] = Array.from({ length: 120 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 7, 1 + i));
  const m = MONTHS[date.getUTCMonth()]!;
  return { short: `${m.slice(0, 3)} ${date.getUTCDate()}`, long: `${WEEKDAYS[date.getUTCDay()]}, ${m} ${date.getUTCDate()}` };
});

export const TICKS = [
  { index: 0, label: "Aug" },
  { index: 31, label: "Sep" },
  { index: 61, label: "Oct" },
  { index: 92, label: "Nov" },
];

/** A smooth bump centred on a day, for promotions, outages and storms. */
const bump = (i: number, at: number, width: number, height: number) => height * Math.exp(-(((i - at) / width) ** 2));

/**
 * Daily orders against forecast at an invented retailer's fulfilment centres, in percent: a slow drift, a weekly
 * rhythm, a fixed wobble and one or two events per centre.
 */
function centre(id: string, name: string, drift: number, weekly: number, seed: number, events: [number, number, number][]): HorizonSeries {
  const values = DAYS.map((_, i) => {
    const wobble = 3.2 * Math.sin(i * 0.77 + seed) * Math.cos(i * 0.31 + seed * 2);
    const week = weekly * Math.sin(((i + seed) / 7) * Math.PI * 2);
    const ev = events.reduce((s, [at, w, h]) => s + bump(i, at, w, h), 0);
    return Math.round((drift * (i / 119) + week + wobble + ev) * 10) / 10;
  });
  return { id, name, values };
}

export const CENTRES: HorizonSeries[] = [
  centre("osaka", "Osaka", 4, 2, 1, [[96, 4, 26]]),
  centre("lagos", "Lagos", 9, 3, 2, [[40, 6, -14]]),
  centre("monterrey", "Monterrey", -3, 2.5, 3, [[70, 9, 18], [112, 3, -12]]),
  centre("lyon", "Lyon", 2, 4, 4, [[58, 5, -30]]),
  centre("busan", "Busan", 6, 2, 5, [[96, 4, 22]]),
  centre("perth", "Perth", -6, 3, 6, []),
  centre("leeds", "Leeds", 1, 3.5, 7, [[20, 8, 16], [104, 4, 12]]),
  centre("porto", "Porto", 3, 2, 8, [[84, 3, -24]]),
  centre("calgary", "Calgary", -2, 2, 9, [[28, 4, -20], [96, 5, 15]]),
  centre("krakow", "Kraków", 11, 3, 10, []),
  centre("durban", "Durban", 0, 4, 11, [[50, 12, 13]]),
  centre("valencia", "Valencia", -4, 3, 12, [[12, 5, 19]]),
  centre("tampere", "Tampere", 5, 2, 13, [[64, 3, 28]]),
  centre("recife", "Recife", -1, 3, 14, [[76, 7, -17]]),
];
