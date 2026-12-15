export interface Reading {
  id: string;
  sensor: string;
  zone: string;
  value: string;
  note: string;
  ago: string;
}

export const READINGS: Reading[] = [
  { id: "r6", sensor: "Soil moisture", zone: "Bed 2, tomatoes", value: "38%", note: "Within range", ago: "6 min" },
  { id: "r5", sensor: "Air temperature", zone: "Propagation house", value: "21.4 °C", note: "Heater idle", ago: "11 min" },
  { id: "r4", sensor: "Humidity", zone: "Propagation house", value: "74%", note: "Vents half open", ago: "18 min" },
  { id: "r3", sensor: "Light", zone: "Bed 5, herbs", value: "12.8 klx", note: "Shade cloth drawn", ago: "26 min" },
  { id: "r2", sensor: "Soil moisture", zone: "Bed 4, peppers", value: "29%", note: "Drip line scheduled", ago: "34 min" },
  { id: "r1", sensor: "Water tank", zone: "North wall", value: "640 L", note: "Refill in about 3 days", ago: "52 min" },
];

/** Readings that arrive on later refreshes, newest first within each batch. */
export const INCOMING: Reading[][] = [
  [
    { id: "n1", sensor: "Soil moisture", zone: "Bed 4, peppers", value: "47%", note: "Drip line ran for 6 min", ago: "just now" },
    { id: "n2", sensor: "Air temperature", zone: "Bed 2, tomatoes", value: "24.9 °C", note: "Roof vent opening", ago: "1 min" },
  ],
  [{ id: "n3", sensor: "Humidity", zone: "Propagation house", value: "69%", note: "Back under 70%", ago: "just now" }],
];

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
