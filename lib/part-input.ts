import { z } from "zod";

import { category, type Part, protection, type Spec } from "@/db/schema";

import { commonLabels } from "./format";

const line = (max: number) =>
  z
    .string()
    .trim()
    .min(1, "Bitte ausfüllen.")
    .max(max, `Höchstens ${String(max)} Zeichen.`)
    .regex(/^\P{Cc}*$/u, "Steuerzeichen sind nicht erlaubt.");

/** Line breaks are fine here, a NUL character is not: PostgreSQL cannot store it. */
const paragraph = (max: number) =>
  z
    .string()
    .overwrite((value) => value.replaceAll("\r\n", "\n")) // what browsers send for a line break
    .trim()
    .max(max, `Höchstens ${String(max)} Zeichen.`)
    .regex(/^(?:\P{Cc}|\s)*$/u, "Steuerzeichen sind nicht erlaubt.");

const decimal = z
  .string()
  .trim()
  .regex(/^\d{1,5}(?:[.,]\d{1,2})?$/, "Bitte eine Zahl eingeben, zum Beispiel 2,5.")
  .transform((value) => Number(value.replace(",", ".")));

const degrees = z
  .string()
  .trim()
  .regex(/^[-−]?\d{1,3}$/, "Bitte ganze Grad eingeben, zum Beispiel -25.")
  .transform((value) => Number(value.replace("−", "-")));

const specs = paragraph(2000).transform((value, context) => {
  // The labels are the rows of the data sheet and of the comparison, so each can exist only once.
  const taken = new Set(commonLabels);
  const lines = value.split("\n").filter((entry) => entry.trim() !== "");
  return lines.map((entry): Spec => {
    const [label = "", ...rest] = entry.split(":").map((piece) => piece.trim());
    const spec = { label, value: rest.join(": ") };
    if (spec.label === "" || spec.value === "") {
      context.addIssue(`„${entry.trim()}“ passt nicht. Je Zeile bitte „Merkmal: Wert“.`);
    } else if (taken.has(label)) {
      context.addIssue(`„${label}“ gibt es schon.`);
    }
    taken.add(label);
    return spec;
  });
});

/** What an editor may send. The keys are the names of the form fields and of the columns. */
export const partInput = z
  .object({
    number: line(40),
    name: line(120),
    description: paragraph(1000).min(1, "Bitte ausfüllen."),
    category: z.enum(category.enumValues, "Bitte auswählen."),
    manufacturer: line(80),
    voltage: decimal,
    current: decimal,
    minTemp: degrees,
    maxTemp: degrees,
    protection: z.enum(protection.enumValues, "Bitte auswählen."),
    specs,
  })
  // A temperature that could not be read is NaN here. It has its own message already.
  .refine((part) => !(part.minTemp > part.maxTemp), {
    path: ["maxTemp"],
    error: "Muss mindestens so hoch sein wie die Mindesttemperatur.",
  });

export type PartInput = z.output<typeof partInput>;

/** The fields as text, the way an editor types them. */
export type PartValues = Record<keyof PartInput, string>;

/** What was typed, word for word, so that a rejected form keeps it. */
export function typedValues(formData: FormData): PartValues {
  const typed = partInput.keyof().options.map((name) => {
    const value = formData.get(name);
    return [name, typeof value === "string" ? value : ""];
  });
  return Object.fromEntries(typed) as PartValues;
}

export const emptyValues = typedValues(new FormData());

export function toValues(part: PartInput | Part): PartValues {
  return {
    number: part.number,
    name: part.name,
    description: part.description,
    category: part.category,
    manufacturer: part.manufacturer,
    voltage: String(part.voltage).replace(".", ","),
    current: String(part.current).replace(".", ","),
    minTemp: String(part.minTemp),
    maxTemp: String(part.maxTemp),
    protection: part.protection,
    specs: part.specs.map(({ label, value }) => `${label}: ${value}`).join("\n"),
  };
}

/** An id from an address or a hidden field. Larger numbers would not fit into the column. */
export const partId = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.int32());

/** Says which state of a part an editor had in front of them. */
export const partVersion = z.object({
  id: partId,
  // Saving counts it up by one, and that number has to fit into the column as well.
  version: partId.refine((version) => version < 2 ** 31 - 1),
});
