import type { Part, Spec } from "@/db/schema";

export const categoryLabels: Record<Part["category"], string> = {
  sensor: "Sensoren",
  connector: "Steckverbinder",
  power_supply: "Netzteile",
  relay: "Relais",
};

export const protectionLabels: Record<Part["protection"], string> = {
  IP20: "IP20, fingersicher",
  IP40: "IP40, Fremdkörper ab 1 mm",
  IP54: "IP54, staubgeschützt, Spritzwasser",
  IP65: "IP65, staubdicht, Strahlwasser",
  IP67: "IP67, staubdicht, zeitweilig unter Wasser",
  IP68: "IP68, staubdicht, dauernd unter Wasser",
};

const numberFormat = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat("de-DE", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Berlin",
});

/** With a real minus sign, and with a space before the unit that does not break. */
const number = (value: number) => numberFormat.format(value).replace("-", "−");
export const volts = (value: number) => `${number(value)}\u00a0V`;
export const amperes = (value: number) => `${number(value)}\u00a0A`;
export const degrees = (value: number) => `${number(value)}\u00a0°C`;
export const temperatureRange = ({ minTemp, maxTemp }: Pick<Part, "minTemp" | "maxTemp">) =>
  `${number(minTemp)} bis ${degrees(maxTemp)}`;
export const moment = (value: Date) => `${dateFormat.format(value)}\u00a0Uhr`;

/** What every part has, in the order in which the part page and the comparison show it. */
const commonRows: { label: string; value: (part: Part) => string }[] = [
  { label: "Kategorie", value: (part) => categoryLabels[part.category] },
  { label: "Hersteller", value: (part) => part.manufacturer },
  { label: "Nennspannung", value: (part) => volts(part.voltage) },
  { label: "Nennstrom", value: (part) => amperes(part.current) },
  { label: "Mindesttemperatur", value: (part) => degrees(part.minTemp) },
  { label: "Höchsttemperatur", value: (part) => degrees(part.maxTemp) },
  { label: "Schutzart", value: (part) => protectionLabels[part.protection] },
];
export const commonLabels = commonRows.map((row) => row.label);

export function dataSheet(part: Part): Spec[] {
  return [...commonRows.map(({ label, value }) => ({ label, value: value(part) })), ...part.specs];
}
