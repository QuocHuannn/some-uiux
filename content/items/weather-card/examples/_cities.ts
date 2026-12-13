import type { WeatherForecastDay } from "@/components/ui/some-uiux/weather-card/weather-card";

/** Three made-up forecasts, one per mood: a bright week, a wet one and a stormy one. Temperatures in Celsius. */
export const CITIES: { id: string; place: string; days: WeatherForecastDay[] }[] = [
  {
    id: "lisbon",
    place: "Lisbon",
    days: [
      { day: "Monday", shortDay: "Mon", icon: "sun", sky: "clear", condition: "Clear skies", temp: 23, high: 25, low: 16 },
      { day: "Tuesday", shortDay: "Tue", icon: "sun", sky: "clear", condition: "Sunny", temp: 25, high: 27, low: 17 },
      { day: "Wednesday", shortDay: "Wed", icon: "cloud", sky: "cloudy", condition: "Partly cloudy", temp: 21, high: 23, low: 15 },
      { day: "Thursday", shortDay: "Thu", icon: "rain", sky: "rain", condition: "Showers", temp: 18, high: 20, low: 14 },
      { day: "Friday", shortDay: "Fri", icon: "sun", sky: "clear", condition: "Sunny", temp: 24, high: 26, low: 16 },
    ],
  },
  {
    id: "seoul",
    place: "Seoul",
    days: [
      { day: "Monday", shortDay: "Mon", icon: "cloud", sky: "cloudy", condition: "Overcast", temp: 12, high: 14, low: 8 },
      { day: "Tuesday", shortDay: "Tue", icon: "rain", sky: "rain", condition: "Steady rain", temp: 10, high: 12, low: 7 },
      { day: "Wednesday", shortDay: "Wed", icon: "rain", sky: "rain", condition: "Drizzle", temp: 11, high: 13, low: 7 },
      { day: "Thursday", shortDay: "Thu", icon: "cloud", sky: "cloudy", condition: "Cloudy", temp: 13, high: 15, low: 8 },
      { day: "Friday", shortDay: "Fri", icon: "sun", sky: "clear", condition: "Bright", temp: 15, high: 17, low: 9 },
    ],
  },
  {
    id: "bergen",
    place: "Bergen",
    days: [
      { day: "Monday", shortDay: "Mon", icon: "bolt", sky: "storm", condition: "Thunderstorms", temp: 5, high: 7, low: 2 },
      { day: "Tuesday", shortDay: "Tue", icon: "rain", sky: "rain", condition: "Heavy rain", temp: 6, high: 8, low: 3 },
      { day: "Wednesday", shortDay: "Wed", icon: "cloud", sky: "cloudy", condition: "Cloudy", temp: 4, high: 6, low: 1 },
      { day: "Thursday", shortDay: "Thu", icon: "bolt", sky: "storm", condition: "Gales and thunder", temp: 3, high: 5, low: 0 },
      { day: "Friday", shortDay: "Fri", icon: "sun", sky: "clear", condition: "Cold and clear", temp: 2, high: 4, low: -3 },
    ],
  },
];
