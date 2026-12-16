/** Sample data for the Revenue Globe: a print shop in Singapore taking orders from 34 cities, with a seeded day of orders in five-minute buckets. */

export interface RevenueCity {
  id: string;
  name: string;
  /** Short country code shown after the name. */
  country: string;
  region: string;
  lat: number;
  lon: number;
  /** Hours from the home city's clock to the city's own clock. Orders follow the local time of day. */
  offset: number;
  /** Relative size of the market. */
  weight: number;
  /** Average order value in the display currency. */
  basket: number;
}

export interface RevenueRegion {
  id: string;
  name: string;
}

export interface RevenueHome {
  id: string;
  name: string;
  lat: number;
  lon: number;
  /** The clock shown in the header, e.g. "SGT". */
  zone: string;
}

/** A day of orders: for every city, orders and sales per bucket. */
export interface RevenueDay {
  /** Bucket length in seconds; 86,400 must divide by it. */
  bucket: number;
  orders: Record<string, number[]>;
  sales: Record<string, number[]>;
}

export const SAMPLE_HOME: RevenueHome = { id: "home", name: "Singapore", lat: 1.35, lon: 103.82, zone: "SGT" };

export const SAMPLE_REGIONS: RevenueRegion[] = [
  { id: "apac", name: "Asia Pacific" },
  { id: "eu", name: "Europe" },
  { id: "mea", name: "Middle East & Africa" },
  { id: "am", name: "Americas" },
];

export const SAMPLE_CITIES: RevenueCity[] = [
  { id: "jkt", name: "Jakarta", country: "ID", region: "apac", lat: -6.2, lon: 106.85, offset: -1, weight: 9, basket: 31 },
  { id: "syd", name: "Sydney", country: "AU", region: "apac", lat: -33.87, lon: 151.21, offset: 3, weight: 7, basket: 58 },
  { id: "sel", name: "Seoul", country: "KR", region: "apac", lat: 37.57, lon: 126.98, offset: 1, weight: 6, basket: 44 },
  { id: "bom", name: "Mumbai", country: "IN", region: "apac", lat: 19.08, lon: 72.88, offset: -2.5, weight: 6, basket: 22 },
  { id: "mnl", name: "Manila", country: "PH", region: "apac", lat: 14.6, lon: 120.98, offset: 0, weight: 5, basket: 27 },
  { id: "bkk", name: "Bangkok", country: "TH", region: "apac", lat: 13.76, lon: 100.5, offset: -1, weight: 5, basket: 29 },
  { id: "kul", name: "Kuala Lumpur", country: "MY", region: "apac", lat: 3.14, lon: 101.69, offset: 0, weight: 4, basket: 33 },
  { id: "mel", name: "Melbourne", country: "AU", region: "apac", lat: -37.81, lon: 144.96, offset: 3, weight: 4, basket: 55 },
  { id: "sgn", name: "Ho Chi Minh City", country: "VN", region: "apac", lat: 10.82, lon: 106.63, offset: -1, weight: 4, basket: 24 },
  { id: "blr", name: "Bengaluru", country: "IN", region: "apac", lat: 12.97, lon: 77.59, offset: -2.5, weight: 4, basket: 25 },
  { id: "osa", name: "Osaka", country: "JP", region: "apac", lat: 34.69, lon: 135.5, offset: 1, weight: 3, basket: 47 },
  { id: "tpe", name: "Taipei", country: "TW", region: "apac", lat: 25.03, lon: 121.56, offset: 0, weight: 3, basket: 39 },
  { id: "akl", name: "Auckland", country: "NZ", region: "apac", lat: -36.85, lon: 174.76, offset: 5, weight: 2, basket: 52 },
  { id: "ams", name: "Amsterdam", country: "NL", region: "eu", lat: 52.37, lon: 4.9, offset: -7, weight: 4, basket: 49 },
  { id: "mad", name: "Madrid", country: "ES", region: "eu", lat: 40.42, lon: -3.7, offset: -7, weight: 3, basket: 41 },
  { id: "mil", name: "Milan", country: "IT", region: "eu", lat: 45.46, lon: 9.19, offset: -7, weight: 3, basket: 46 },
  { id: "waw", name: "Warsaw", country: "PL", region: "eu", lat: 52.23, lon: 21.01, offset: -7, weight: 2, basket: 34 },
  { id: "sto", name: "Stockholm", country: "SE", region: "eu", lat: 59.33, lon: 18.07, offset: -7, weight: 2, basket: 53 },
  { id: "lis", name: "Lisbon", country: "PT", region: "eu", lat: 38.72, lon: -9.14, offset: -8, weight: 2, basket: 37 },
  { id: "vie", name: "Vienna", country: "AT", region: "eu", lat: 48.21, lon: 16.37, offset: -7, weight: 2, basket: 48 },
  { id: "ruh", name: "Riyadh", country: "SA", region: "mea", lat: 24.71, lon: 46.68, offset: -5, weight: 3, basket: 51 },
  { id: "doh", name: "Doha", country: "QA", region: "mea", lat: 25.29, lon: 51.53, offset: -5, weight: 2, basket: 57 },
  { id: "cai", name: "Cairo", country: "EG", region: "mea", lat: 30.04, lon: 31.24, offset: -6, weight: 2, basket: 21 },
  { id: "nbo", name: "Nairobi", country: "KE", region: "mea", lat: -1.29, lon: 36.82, offset: -5, weight: 2, basket: 26 },
  { id: "los", name: "Lagos", country: "NG", region: "mea", lat: 6.52, lon: 3.38, offset: -7, weight: 2, basket: 23 },
  { id: "cpt", name: "Cape Town", country: "ZA", region: "mea", lat: -33.92, lon: 18.42, offset: -6, weight: 1, basket: 36 },
  { id: "tor", name: "Toronto", country: "CA", region: "am", lat: 43.65, lon: -79.38, offset: -13, weight: 3, basket: 50 },
  { id: "mex", name: "Mexico City", country: "MX", region: "am", lat: 19.43, lon: -99.13, offset: -14, weight: 3, basket: 28 },
  { id: "chi", name: "Chicago", country: "US", region: "am", lat: 41.88, lon: -87.63, offset: -14, weight: 3, basket: 56 },
  { id: "bog", name: "Bogotá", country: "CO", region: "am", lat: 4.71, lon: -74.07, offset: -13, weight: 2, basket: 25 },
  { id: "yvr", name: "Vancouver", country: "CA", region: "am", lat: 49.28, lon: -123.12, offset: -16, weight: 2, basket: 54 },
  { id: "scl", name: "Santiago", country: "CL", region: "am", lat: -33.45, lon: -70.67, offset: -11, weight: 2, basket: 30 },
  { id: "lim", name: "Lima", country: "PE", region: "am", lat: -12.05, lon: -77.04, offset: -13, weight: 1, basket: 26 },
  { id: "mvd", name: "Montevideo", country: "UY", region: "am", lat: -34.9, lon: -56.16, offset: -11, weight: 1, basket: 32 },
];

/** Seconds after the home city's midnight that the sample treats as "now": 15:20. */
export const SAMPLE_NOW = 15 * 3600 + 20 * 60;

/** A small seeded generator, so the sample day is the same on the server and in every browser. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How busy a city is at a local hour: a quiet night, a lunch bump and an evening peak. */
function busy(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  return 0.1 + 0.5 * Math.exp(-((h - 12.5) ** 2) / 5) + 0.95 * Math.exp(-((h - 20.5) ** 2) / 6) + 0.25 * Math.exp(-((h - 9) ** 2) / 3);
}

/** Builds a day of orders for the given cities: roughly `perWeight` orders per weight point, shaped by each city's local hour. */
export function buildDay(cities: RevenueCity[], { bucket = 300, perWeight = 640, seed = 7 }: { bucket?: number; perWeight?: number; seed?: number } = {}): RevenueDay {
  const n = Math.round(86400 / bucket);
  const rand = seeded(seed);
  const orders: Record<string, number[]> = {};
  const sales: Record<string, number[]> = {};
  for (const c of cities) {
    const shape = Array.from({ length: n }, (_, b) => busy(((b + 0.5) * bucket) / 3600 + c.offset) * (0.82 + rand() * 0.36));
    const total = shape.reduce((a, x) => a + x, 0);
    orders[c.id] = shape.map((x) => (x / total) * c.weight * perWeight);
    sales[c.id] = orders[c.id].map((o) => o * c.basket * (0.9 + rand() * 0.2));
  }
  return { bucket, orders, sales };
}

export const SAMPLE_DAY: RevenueDay = buildDay(SAMPLE_CITIES);
